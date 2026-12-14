import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getRequest } from "@tanstack/react-start/server";
import { requireUser } from "@/lib/auth-middleware";
import { loadPaymentSettings } from "@/lib/paytech.server";
import { checkChariowStore } from "@/lib/chariow.server";
import { checkSaspayKeys } from "@/lib/saspay.server";
import {
  createPaymentCheckout,
  envSettingKey,
  ipnUrlFor,
  normalizeProvider,
  paymentConfig,
  resolvePaymentUrls,
} from "@/lib/payments.server";
import { rateLimit } from "@/lib/security.server";

function rows(result) {
  if (Array.isArray(result)) return result;
  return result?.items || [];
}

function requestOrigin() {
  try {
    const request = getRequest();
    if (!request?.url) return "";
    const url = new URL(request.url);
    return `${url.protocol}//${url.host}`;
  } catch {
    return "";
  }
}

async function findOrder(base44, orderNumber) {
  const page = await base44.asServiceRole.entities.Order.filter(
    { order_number: orderNumber },
    { limit: 1 }
  );
  return rows(page)[0] || null;
}

// Le client reconnaît sa commande sans qu'un numéro complet ne soit exposé
// à quiconque saisit une référence.
function maskPhone(value) {
  const digits = String(value || "").replace(/\D/g, "");
  if (digits.length < 6) return "";
  return `${digits.slice(0, 2)}•••${digits.slice(-2)}`;
}

// Coordonnées transmises aux fournisseurs qui les exigent (Chariow).
async function orderCustomer(base44, order) {
  const customer = order.customer_id
    ? await base44.asServiceRole.entities.Customer.get(order.customer_id).catch(() => null)
    : null;
  const settings = await loadPaymentSettings(base44);
  return {
    email: customer?.email || settings?.email || "",
    name: order.customer_name || [customer?.first_name, customer?.last_name].filter(Boolean).join(" "),
    phone: order.customer_phone || customer?.phone || "",
    countryCode: "SN",
  };
}

function timelinePush(order, entry) {
  return [...(order.timeline || []), { ...entry, at: new Date().toISOString() }];
}

// ------------------------------------------------------- Parcours client (PayTech)

// Ouvre (ou réouvre) un lien de paiement pour une commande existante.
// Le montant est toujours recalculé depuis l'offre configurée côté serveur.
export const startPaytechPayment = createServerFn({ method: "POST" })
  .validator(z.object({ orderNumber: z.string().trim().min(4).max(40) }))
  .handler(async ({ data, context }) => {
    rateLimit("pay", { limit: 10, windowMs: 600_000 });
    const base44 = context.getBase44();
    const config = await paymentConfig(base44);

    if (!config.enabled) {
      throw Object.assign(
        new Error("Les paiements en ligne sont temporairement désactivés. Contactez-nous sur WhatsApp."),
        { status: 503 }
      );
    }
    if (!config.configured) {
      throw Object.assign(
        new Error("Le paiement en ligne n'est pas encore activé. Contactez-nous sur WhatsApp pour régler votre commande."),
        { status: 503 }
      );
    }

    const order = await findOrder(base44, data.orderNumber);
    if (!order) throw Object.assign(new Error("Commande introuvable."), { status: 404 });

    if (order.payment_status === "CONFIRMED") {
      return { alreadyPaid: true, orderNumber: order.order_number };
    }

    const offer = order.offer_id
      ? await base44.asServiceRole.entities.Offer.get(order.offer_id).catch(() => null)
      : null;
    const amount = Number(offer?.price ?? order.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw Object.assign(new Error("Le montant de cette offre est invalide."), { status: 400 });
    }

    let current = order;
    if (Number(order.amount) !== amount || (offer?.name && offer.name !== order.offer_name)) {
      current = await base44.asServiceRole.entities.Order.update(order.id, {
        amount,
        offer_name: offer?.name || order.offer_name,
        timeline: timelinePush(order, {
          status: order.status,
          label: "Montant recalculé depuis l'offre",
          note: `${Number(order.amount)} → ${amount} FCFA`,
        }),
      });
    }

    const origin = requestOrigin();
    const payment = await base44.asServiceRole.entities.Payment.create({
      order_id: current.id,
      order_number: current.order_number,
      customer_name: current.customer_name,
      amount,
      provider: config.provider,
      provider_env: config.env,
      method: config.provider,
      status: "PENDING",
      reference: "",
      events: [
        {
          key: `checkout_requested:${Date.now()}`,
          type: "checkout_requested",
          label: "Lien de paiement demandé",
          at: new Date().toISOString(),
          note: `Environnement ${config.env}`,
        },
      ],
    });

    const urls = resolvePaymentUrls(config, origin, current.order_number);

    try {
      const checkout = await createPaymentCheckout(config, {
        amount,
        description: `Saly Boutik · ${current.offer_name || "Commande"} · ${current.order_number}`,
        orderNumber: current.order_number,
        ipnUrl: urls.ipnUrl,
        successUrl: urls.successUrl,
        cancelUrl: urls.cancelUrl,
        websiteUrl: origin,
        customData: { order_id: current.id, order_number: current.order_number },
        chariowProductId: offer?.chariow_product_id || "",
        customer: await orderCustomer(base44, current),
      });

      await base44.asServiceRole.entities.Payment.update(payment.id, {
        provider_reference: checkout.token,
        events: [
          ...(payment.events || []),
          {
            key: `checkout_created:${checkout.token}`,
            type: "checkout_created",
            label: "Lien de paiement généré",
            at: new Date().toISOString(),
            note: checkout.token,
          },
        ],
      });

      await base44.asServiceRole.entities.Order.update(current.id, {
        payment_provider: config.provider,
        payment_status: "PENDING",
        status: current.status === "NEW" ? "PAYMENT_PENDING" : current.status,
        timeline: timelinePush(current, {
          status: "PAYMENT_PENDING",
          label: `Paiement en ligne initié (${config.providerLabel})`,
          note: `Réf. ${checkout.token} · ${config.env}`,
        }),
      });

      return {
        redirectUrl: checkout.redirectUrl,
        orderNumber: current.order_number,
        env: config.env,
      };
    } catch (error) {
      await base44.asServiceRole.entities.Payment.update(payment.id, {
        status: "REJECTED",
        note: String(error?.message || `Demande ${config.providerLabel} refusée`).slice(0, 300),
        events: [
          ...(payment.events || []),
          {
            key: `checkout_failed:${Date.now()}`,
            type: "checkout_failed",
            label: `Demande ${config.providerLabel} refusée`,
            at: new Date().toISOString(),
            note: String(error?.message || "").slice(0, 300),
          },
        ],
      });
      throw error;
    }
  });

// État de paiement consultable par le client (aucune donnée sensible).
export const getOrderPaymentState = createServerFn({ method: "GET" })
  .validator(z.object({ orderNumber: z.string().trim().min(4).max(40) }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const order = await findOrder(base44, data.orderNumber);
    if (!order) return null;

    const [paymentsPage, config] = await Promise.all([
      base44.asServiceRole.entities.Payment.filter(
        { order_id: order.id },
        { sort: "-created_date", limit: 10 }
      ),
      paymentConfig(base44),
    ]);
    const payments = rows(paymentsPage);
    const latest = payments[0] || null;

    return {
      orderNumber: order.order_number,
      offerName: order.offer_name,
      amount: order.amount,
      status: order.status,
      paymentStatus: order.payment_status,
      paymentProvider: order.payment_provider || latest?.provider || "",
      paymentReference: latest?.provider_reference || latest?.reference || "",
      paymentEnv: latest?.provider_env || "",
      paymentMethod: latest?.provider_method || "",
      paymentsReady: config.enabled && config.configured,
      confirmedAt: latest?.confirmed_at || null,
      createdAt: order.created_date,
      customerName: order.customer_name,
      customerPhone: maskPhone(order.customer_phone),
      whatsapp: (await loadPaymentSettings(base44))?.whatsapp || "",
    };
  });

// ------------------------------------------------------- Administration

export const getPaytechStatus = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (context.user.role !== "admin") {
      throw Object.assign(new Error("Accès réservé à l'administrateur"), { status: 403 });
    }
    const base44 = context.getBase44();
    const config = await paymentConfig(base44);
    const origin = requestOrigin();
    return {
      provider: config.provider,
      providerLabel: config.providerLabel,
      enabled: config.enabled,
      env: config.env,
      configured: config.configured,
      ipnUrl: ipnUrlFor(config.provider, origin),
      paytech: {
        configured: config.paytech.configured,
        env: config.paytech.env,
        hasApiKey: Boolean(config.paytech.apiKey),
        hasApiSecret: Boolean(config.paytech.apiSecret),
        ipnUrl: ipnUrlFor("PAYTECH", origin),
      },
      paydunya: {
        configured: config.paydunya.configured,
        env: config.paydunya.env,
        hasMasterKey: Boolean(config.paydunya.masterKey),
        hasPrivateKey: Boolean(config.paydunya.privateKey),
        hasToken: Boolean(config.paydunya.token),
        ipnUrl: ipnUrlFor("PAYDUNYA", origin),
      },
      chariow: {
        configured: config.chariow.configured,
        env: config.chariow.env,
        hasApiKey: Boolean(config.chariow.apiKey),
        hasPulseSecret: Boolean(config.chariow.pulseSecret),
        ipnUrl: ipnUrlFor("CHARIOW", origin),
      },
      saspay: {
        configured: config.saspay.configured,
        env: config.saspay.env,
        hasApiKey: Boolean(config.saspay.apiKey),
        hasWebhookSecret: Boolean(config.saspay.webhookSecret),
        ipnUrl: ipnUrlFor("SASPAY", origin),
      },
    };
  });

export const savePaytechSettings = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      enabled: z.boolean(),
      env: z.enum(["test", "prod"]),
      provider: z.enum(["PAYTECH", "PAYDUNYA", "CHARIOW", "SASPAY"]).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    if (context.user.role !== "admin") {
      throw Object.assign(new Error("Accès réservé à l'administrateur"), { status: 403 });
    }
    const base44 = context.getBase44();
    const settings = await loadPaymentSettings(base44);
    const provider = data.provider || normalizeProvider(settings?.payment_provider);
    const patch = {
      payment_provider: provider,
      payments_enabled: data.enabled,
      ...(envSettingKey(provider) ? { [envSettingKey(provider)]: data.env } : {}),
    };
    if (settings?.id) {
      await base44.asServiceRole.entities.Settings.update(settings.id, patch);
    } else {
      await base44.asServiceRole.entities.Settings.create(patch);
    }
    return { ok: true };
  });

// Vérifie que les clés sont acceptées par le fournisseur. Un lien de test est
// créé, aucun débit n'est déclenché et aucune commande n'est modifiée.
export const testPaytechConnection = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (context.user.role !== "admin") {
      throw Object.assign(new Error("Accès réservé à l'administrateur"), { status: 403 });
    }
    const base44 = context.getBase44();
    const config = await paymentConfig(base44);
    if (!config.configured) {
      throw Object.assign(
        new Error(
          config.provider === "PAYDUNYA"
            ? "Clés PayDunya manquantes : ajoutez PAYDUNYA_MASTER_KEY, PAYDUNYA_PRIVATE_KEY et PAYDUNYA_TOKEN dans les variables d'environnement."
            : config.provider === "SASPAY"
            ? "Clés SasPay manquantes : renseignez la clé API et le secret du webhook dans Paramètres."
            : config.provider === "CHARIOW"
            ? "Clés Chariow manquantes : renseignez la clé API et le secret Pulse dans Paramètres."
            : "Clés PayTech manquantes : ajoutez PAYTECH_API_KEY et PAYTECH_API_SECRET dans les variables d'environnement."
        ),
        { status: 400 }
      );
    }
    if (config.provider === "SASPAY") {
      const session = await checkSaspayKeys(config.saspay, requestOrigin());
      return { ok: true, provider: config.provider, env: config.env, token: session.token };
    }
    if (config.provider === "CHARIOW") {
      const store = await checkChariowStore(config.chariow);
      return { ok: true, provider: config.provider, env: config.env, token: store.name || "chariow" };
    }
    const origin = requestOrigin();
    const checkout = await createPaymentCheckout(config, {
      amount: 100,
      description: `Test de connexion Saly Boutik (${config.providerLabel})`,
      orderNumber: `TEST-${Date.now()}`,
      ipnUrl: ipnUrlFor(config.provider, origin),
      successUrl: `${origin}/admin/parametres`,
      cancelUrl: `${origin}/admin/parametres`,
      websiteUrl: origin,
      customData: { test: true },
    });
    return { ok: true, provider: config.provider, env: config.env, token: checkout.token };
  });

// Résolution d'un paiement par l'administrateur : toujours journalisée, jamais
// un simple changement de statut sans référence ni motif.
export const adminResolvePayment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      orderNumber: z.string().trim().min(4).max(40),
      status: z.enum(["CONFIRMED", "REJECTED", "REFUNDED"]),
      reference: z.string().trim().max(120).optional(),
      note: z.string().trim().max(300).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    if (context.user.role !== "admin") {
      throw Object.assign(new Error("Accès réservé à l'administrateur"), { status: 403 });
    }
    const base44 = context.getBase44();
    const order = await findOrder(base44, data.orderNumber);
    if (!order) throw Object.assign(new Error("Commande introuvable."), { status: 404 });

    const payments = rows(
      await base44.asServiceRole.entities.Payment.filter(
        { order_id: order.id },
        { sort: "-created_date", limit: 20 }
      )
    );
    const latest = payments[0] || null;
    const now = new Date().toISOString();
    const actor = context.user.email || "admin";

    if (data.status === "CONFIRMED") {
      if ((data.reference || "").length < 3 || (data.note || "").length < 3) {
        throw Object.assign(
          new Error("Indiquez la référence vérifiée et un motif de confirmation."),
          { status: 400 }
        );
      }
      const event = {
        key: `manual_confirm:${now}`,
        type: "manual_confirm",
        label: "Paiement confirmé manuellement",
        at: now,
        note: `${data.reference} · ${data.note} · ${actor}`,
      };
      if (latest && latest.status !== "CONFIRMED") {
        await base44.asServiceRole.entities.Payment.update(latest.id, {
          status: "CONFIRMED",
          reference: data.reference,
          note: data.note,
          confirmed_at: now,
          events: [...(latest.events || []), event],
        });
      } else if (!latest) {
        await base44.asServiceRole.entities.Payment.create({
          order_id: order.id,
          order_number: order.order_number,
          customer_name: order.customer_name,
          amount: order.amount,
          provider: "MANUAL",
          method: "OTHER",
          status: "CONFIRMED",
          reference: data.reference,
          note: data.note,
          confirmed_at: now,
          events: [event],
        });
      }
      await base44.asServiceRole.entities.Order.update(order.id, {
        payment_status: "CONFIRMED",
        status: ["NEW", "PAYMENT_PENDING"].includes(order.status) ? "PAID" : order.status,
        timeline: timelinePush(order, {
          status: "PAID",
          label: "Paiement confirmé manuellement",
          note: `${data.reference} · ${data.note} · ${actor}`,
        }),
      });
      return { ok: true };
    }

    if (data.status === "REJECTED") {
      const target = payments.find((p) => p.status === "PENDING") || latest;
      if (target) {
        await base44.asServiceRole.entities.Payment.update(target.id, {
          status: "REJECTED",
          note: data.note || "Rejeté par l'administration",
          events: [
            ...(target.events || []),
            {
              key: `manual_reject:${now}`,
              type: "manual_reject",
              label: "Paiement rejeté",
              at: now,
              note: `${data.note || ""} · ${actor}`.trim(),
            },
          ],
        });
      }
      if (order.payment_status !== "CONFIRMED") {
        await base44.asServiceRole.entities.Order.update(order.id, {
          payment_status: "REJECTED",
          timeline: timelinePush(order, {
            status: order.status,
            label: "Paiement rejeté",
            note: `${data.note || ""} · ${actor}`.trim(),
          }),
        });
      }
      return { ok: true };
    }

    const confirmed = payments.find((p) => p.status === "CONFIRMED") || latest;
    if (confirmed) {
      await base44.asServiceRole.entities.Payment.update(confirmed.id, {
        status: "REFUNDED",
        note: data.note || "Remboursement enregistré",
        events: [
          ...(confirmed.events || []),
          {
            key: `manual_refund:${now}`,
            type: "manual_refund",
            label: "Paiement remboursé",
            at: now,
            note: `${data.note || ""} · ${actor}`.trim(),
          },
        ],
      });
    }
    await base44.asServiceRole.entities.Order.update(order.id, {
      payment_status: "REFUNDED",
      timeline: timelinePush(order, {
        status: order.status,
        label: "Paiement remboursé",
        note: `${data.note || ""} · ${actor}`.trim(),
      }),
    });
    return { ok: true };
  });

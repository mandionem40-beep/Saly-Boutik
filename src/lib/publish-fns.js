import { randomBytes } from "node:crypto";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getRequest } from "@tanstack/react-start/server";
import { requireUser } from "@/lib/auth-middleware";
import { createPaymentCheckout, ipnUrlFor, paymentConfig } from "@/lib/payments.server";
import { FREE_PLAN_DAYS, planLimits } from "@/lib/plan-limits";
import { accessState, billingState, businessOrders, isVip, planForBusiness } from "@/lib/plan-limits.server";
import { PAYMENT_COUNTRY_CODES, targetPaymentFor } from "@/lib/payment-countries";
import { isValidPhone } from "@/lib/format";

const rows = (result) => (Array.isArray(result) ? result : result?.items || []);

function requestOrigin() {
  try {
    const request = getRequest();
    if (!request?.url) return "";
    return new URL(request.url).origin;
  } catch {
    return "";
  }
}

function newOrderNumber() {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(
    d.getDate()
  ).padStart(2, "0")}`;
  return `SQ-${ymd}-${randomBytes(5).toString("hex").slice(0, 8).toUpperCase()}`;
}

// Un commerce par compte : le propriétaire vient toujours de la session.
async function myBusiness(base44, user) {
  if (!user?.email) return null;
  const page = await base44.asServiceRole.entities.Business.filter(
    { owner_email: user.email },
    { sort: "-created_date", limit: 1 }
  );
  return rows(page)[0] || null;
}

// État de publication + forfaits proposés au commerçant connecté.
export const getPublishOptions = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const business = await myBusiness(base44, context.user);

    const [offersPage, config, orderPage] = await Promise.all([
      base44.asServiceRole.entities.Offer.filter({ is_active: true }, { sort: "sort_order", limit: 20 }),
      paymentConfig(base44),
      business
        ? base44.asServiceRole.entities.Order.filter(
            { business_id: business.id },
            { sort: "-created_date", limit: 1 }
          )
        : Promise.resolve([]),
    ]);

    const lastOrder = rows(orderPage)[0] || null;
    const paidOrder = business ? (await businessOrders(base44, business.id)).paid : null;
    const planOfferId = business?.plan_offer_id || paidOrder?.offer_id || "";
    const planOffer = planOfferId
      ? await base44.asServiceRole.entities.Offer.get(planOfferId).catch(() => null)
      : null;
    const billing = business ? billingState(business, paidOrder, planOffer) : null;
    const pending = rows(
      business && lastOrder
        ? await base44.asServiceRole.entities.Payment.filter(
            { order_id: lastOrder.id, status: "PENDING" },
            { limit: 1 }
          )
        : []
    )[0];

    return {
      vip: isVip(business),
      business: business
        ? {
            id: business.id,
            name: business.name,
            slug: business.slug,
            status: business.status || "DRAFT",
            published_at: business.published_at || null,
            plan_name: billing?.plan_name || "",
            plan_paid: Boolean(billing && !billing.expired),
          }
        : null,
      billing,
      offers: rows(offersPage).map((offer) => ({
        id: offer.id,
        slug: offer.slug,
        name: offer.name,
        price: offer.price,
        monthly_price: Number(offer.monthly_price ?? 1500) || 0,
        description: offer.description || "",
        features: offer.features || [],
        is_featured: offer.is_featured === true,
      })),
      paymentsReady: config.enabled && config.configured,
      contactWhatsapp: config.settingsWhatsapp || "",
      pendingPayment: Boolean(pending),
      freePlan: {
        max_products: planLimits(null).max_products,
        max_gallery: planLimits(null).max_gallery,
        days: FREE_PLAN_DAYS,
        // La période offerte n'existe qu'une fois : finie, il faut un forfait.
        available: !business || !["free_ended", "expired"].includes(accessState(business, { billing }).reason),
      },
    };
  });

// Publication gratuite immédiate : la vitrine passe en ligne sans paiement.
// Un seul commerce par compte (déjà garanti par myBusiness), aucune donnée
// n'est supprimée, et la suspension administrative reste prioritaire.
export const publishMyShopFree = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const business = await myBusiness(base44, context.user);
    if (!business) {
      throw Object.assign(new Error("Crée d'abord ta boutique pour la publier."), { status: 400 });
    }
    if (business.status === "SUSPENDED" || business.page_status === "SUSPENDED") {
      throw Object.assign(
        new Error("Cette boutique est suspendue. Contacte Saly Boutik pour la réactiver."),
        { status: 403 }
      );
    }

    if (!isValidPhone(business.whatsapp) && !isValidPhone(business.phone)) {
      throw Object.assign(new Error("Ajoute ton numéro WhatsApp avant de publier ta boutique."), { status: 400 });
    }
    // La période gratuite (30 jours) ne se renouvelle pas en republiant.
    const plan = await planForBusiness(base44, business);
    const access = accessState(business, plan);
    if (access.reason === "free_ended" || access.reason === "expired") {
      throw Object.assign(
        new Error(
          access.reason === "expired"
            ? "Ton abonnement est expiré : paie le renouvellement pour remettre ta boutique en ligne."
            : "Ta période gratuite est terminée : choisis un forfait pour remettre ta boutique en ligne."
        ),
        { status: 402 }
      );
    }

    const patch = {
      status: "PUBLISHED",
      page_status: "PUBLISHED",
      published_at: business.published_at || new Date().toISOString(),
    };
    await base44.asServiceRole.entities.Business.update(business.id, patch);

    // QR code créé une seule fois, sans bloquer la publication s'il échoue.
    const existing = rows(
      await base44.asServiceRole.entities.QrCode.filter(
        { business_id: business.id, status: "ACTIVE" },
        { limit: 1 }
      )
    )[0];
    if (!existing) {
      await base44.asServiceRole.entities.QrCode
        .create({
          business_id: business.id,
          business_name: business.name,
          code: `${business.slug}-${Math.random().toString(36).slice(2, 6)}`,
          label: "QR Code boutique",
          destination_path: `/b/${business.slug}`,
          status: "ACTIVE",
          scans: 0,
        })
        .catch(() => null);
    }

    return { ok: true, slug: business.slug };
  });

// Ouvre le paiement du forfait choisi. La page n'est publiée qu'après la
// confirmation du paiement par le fournisseur (notification serveur).
export const startPublishPayment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      offerId: z.string().trim().min(1).max(60),
      country: z.enum(PAYMENT_COUNTRY_CODES).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const business = await myBusiness(base44, context.user);
    if (!business) {
      throw Object.assign(new Error("Crée d'abord ta vitrine pour choisir un forfait."), { status: 400 });
    }
    if (isVip(business)) {
      throw Object.assign(new Error("Ta boutique bénéficie d'un accès offert : tu n'as rien à payer."), { status: 400 });
    }

    const config = await paymentConfig(base44);
    if (!config.enabled || !config.configured) {
      throw Object.assign(
        new Error("Le paiement en ligne n'est pas encore activé. Contacte-nous sur WhatsApp pour publier ta page."),
        { status: 503 }
      );
    }

    const offer = await base44.asServiceRole.entities.Offer.get(data.offerId).catch(() => null);
    if (!offer || offer.is_active === false) {
      throw Object.assign(new Error("Ce forfait n'est plus disponible."), { status: 400 });
    }
    const amount = Number(offer.price);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw Object.assign(new Error("Le montant de ce forfait est invalide."), { status: 400 });
    }

    const origin = requestOrigin();
    const order = await base44.asServiceRole.entities.Order.create({
      order_number: newOrderNumber(),
      business_id: business.id,
      customer_name: business.name,
      customer_phone: business.phone || business.whatsapp || "",
      offer_id: offer.id,
      offer_name: offer.name,
      kind: "PLAN",
      amount,
      status: "PAYMENT_PENDING",
      payment_status: "PENDING",
      payment_provider: config.provider,
      timeline: [
        {
          status: "PAYMENT_PENDING",
          label: "Publication demandée",
          at: new Date().toISOString(),
          note: `Forfait ${offer.name} · ${amount} FCFA`,
        },
      ],
    });

    const payment = await base44.asServiceRole.entities.Payment.create({
      order_id: order.id,
      order_number: order.order_number,
      customer_name: order.customer_name,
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

    try {
      const checkout = await createPaymentCheckout(config, {
        amount,
        description: `Saly Boutik · ${offer.name}`,
        orderNumber: order.order_number,
        ipnUrl: config.urls?.ipn || ipnUrlFor(config.provider, origin),
        successUrl: config.urls?.success || `${origin}/espace/publier?paiement=ok`,
        cancelUrl: config.urls?.cancel || `${origin}/espace/publier?paiement=annule`,
        websiteUrl: origin,
        targetPayment: targetPaymentFor(data.country),
        customData: { business_id: business.id, order_id: order.id, order_number: order.order_number },
        chariowProductId: offer.chariow_product_id || "",
        customer: {
          email: context.user.email || business.owner_email || business.email || "",
          name: context.user.full_name || business.name,
          phone: business.phone || business.whatsapp || "",
          countryCode: data.country || "SN",
        },
      });

      await base44.asServiceRole.entities.Payment.update(payment.id, {
        provider_reference: checkout.token,
      });

      return { redirectUrl: checkout.redirectUrl };
    } catch (error) {
      await base44.asServiceRole.entities.Payment.update(payment.id, {
        status: "REJECTED",
        note: String(error?.message || `Demande ${config.providerLabel} refusée`).slice(0, 300),
      });
      throw error;
    }
  });

// Mensualité : prolonge de 30 jours le forfait en cours (ou le réactive s'il a
// expiré). Le montant vient toujours de l'offre configurée côté serveur.
export const startRenewalPayment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ country: z.enum(PAYMENT_COUNTRY_CODES).optional() }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const business = await myBusiness(base44, context.user);
    if (!business) throw Object.assign(new Error("Boutique introuvable."), { status: 400 });
    if (isVip(business)) {
      throw Object.assign(new Error("Ta boutique bénéficie d'un accès offert : tu n'as rien à payer."), { status: 400 });
    }

    const { paid } = await businessOrders(base44, business.id);
    const offerId = business.plan_offer_id || paid?.offer_id;
    if (!offerId) {
      throw Object.assign(new Error("Choisis d'abord un forfait : la mensualité s'applique ensuite."), { status: 400 });
    }
    const offer = await base44.asServiceRole.entities.Offer.get(offerId).catch(() => null);
    if (!offer || offer.is_active === false) {
      throw Object.assign(new Error("Ce forfait n'est plus proposé : choisis-en un autre."), { status: 400 });
    }
    const amount = Number(offer.monthly_price ?? 1500);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw Object.assign(new Error("La mensualité de ce forfait n'est pas configurée."), { status: 400 });
    }

    const config = await paymentConfig(base44);
    if (!config.enabled || !config.configured) {
      throw Object.assign(
        new Error("Le paiement en ligne n'est pas encore activé. Contacte-nous sur WhatsApp pour renouveler."),
        { status: 503 }
      );
    }

    const origin = requestOrigin();
    const order = await base44.asServiceRole.entities.Order.create({
      order_number: newOrderNumber(),
      business_id: business.id,
      customer_name: business.name,
      customer_phone: business.phone || business.whatsapp || "",
      offer_id: offer.id,
      offer_name: offer.name,
      kind: "RENEWAL",
      amount,
      status: "PAYMENT_PENDING",
      payment_status: "PENDING",
      payment_provider: config.provider,
      timeline: [
        {
          status: "PAYMENT_PENDING",
          label: "Mensualité demandée",
          at: new Date().toISOString(),
          note: `Forfait ${offer.name} · ${amount} FCFA / mois`,
        },
      ],
    });

    const payment = await base44.asServiceRole.entities.Payment.create({
      order_id: order.id,
      order_number: order.order_number,
      customer_name: order.customer_name,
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
          label: "Lien de paiement demandé (mensualité)",
          at: new Date().toISOString(),
          note: `Environnement ${config.env}`,
        },
      ],
    });

    try {
      const checkout = await createPaymentCheckout(config, {
        amount,
        description: `Saly Boutik · ${offer.name} · mensualité`,
        orderNumber: order.order_number,
        ipnUrl: config.urls?.ipn || ipnUrlFor(config.provider, origin),
        successUrl: config.urls?.success || `${origin}/espace/publier?paiement=ok`,
        cancelUrl: config.urls?.cancel || `${origin}/espace/publier?paiement=annule`,
        websiteUrl: origin,
        targetPayment: targetPaymentFor(data.country),
        customData: { business_id: business.id, order_id: order.id, order_number: order.order_number },
        chariowProductId: offer.chariow_monthly_product_id || "",
        customer: {
          email: context.user.email || business.owner_email || business.email || "",
          name: context.user.full_name || business.name,
          phone: business.phone || business.whatsapp || "",
          countryCode: data.country || "SN",
        },
      });
      await base44.asServiceRole.entities.Payment.update(payment.id, { provider_reference: checkout.token });
      return { redirectUrl: checkout.redirectUrl };
    } catch (error) {
      await base44.asServiceRole.entities.Payment.update(payment.id, {
        status: "REJECTED",
        note: String(error?.message || `Demande ${config.providerLabel} refusée`).slice(0, 300),
      });
      throw error;
    }
  });

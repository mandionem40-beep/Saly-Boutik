import { fulfillOrder, publishBusiness } from "@/lib/order-fulfillment.server";
import { PROVIDER_LABELS } from "@/lib/payments.server";

const PERIOD_MS = 31 * 86400000;

// Chaque paiement confirmé ouvre (ou prolonge) 31 jours de forfait : les frais
// d'intégration repartent d'aujourd'hui, une mensualité s'ajoute à la période
// en cours si elle n'est pas encore terminée.
async function extendPaidPeriod(base44, business, order) {
  const now = Date.now();
  const current = business.plan_paid_until ? new Date(business.plan_paid_until).getTime() : 0;
  const sameOffer = !business.plan_offer_id || business.plan_offer_id === order.offer_id;
  const base = order.kind === "RENEWAL" && sameOffer && current > now ? current : now;
  await base44.asServiceRole.entities.Business.update(business.id, {
    plan_paid_until: new Date(base + PERIOD_MS).toISOString(),
    plan_offer_id: order.offer_id || business.plan_offer_id || null,
  });
}

function timelinePush(order, entry) {
  return [...(order.timeline || []), { ...entry, at: new Date().toISOString() }];
}

/**
 * Seule porte de sortie d'un paiement confirmé. Appelée uniquement par les
 * notifications serveur vérifiées du fournisseur (PayTech, PayDunya), jamais
 * par une page de retour du navigateur. Idempotente.
 */
export async function confirmOrderPayment(base44, options) {
  const {
    order,
    payment = null,
    provider,
    token = "",
    amount = 0,
    methodLabel = "",
    env = "test",
    eventKey = "",
    payerPhone = "",
    adminEmail = "",
  } = options || {};

  if (!order?.id) return { ok: false };
  if (order.payment_status === "CONFIRMED") return { ok: true, already: true };

  const label = PROVIDER_LABELS[provider] || provider;
  const now = new Date().toISOString();
  const events = payment?.events || [];
  const key = eventKey || `sale_complete:${token || order.order_number}`;
  const baseEvent = {
    key,
    type: "sale_complete",
    at: now,
    note: [token, methodLabel, `vérifié par ${label}`].filter(Boolean).join(" · "),
  };

  if (events.some((entry) => entry.key === key)) return { ok: true, already: true };

  // Un montant incohérent n'est jamais considéré comme payé.
  if (amount && Math.abs(Number(amount) - Number(order.amount)) >= 1) {
    if (payment) {
      await base44.asServiceRole.entities.Payment.update(payment.id, {
        note: `Montant reçu ${amount} FCFA ≠ commande ${order.amount} FCFA — vérification requise`,
        events: [...events, { ...baseEvent, type: "amount_mismatch", label: "Montant incohérent" }],
      });
    }
    return { ok: true, mismatch: true };
  }

  const providerEnv = String(env) === "prod" ? "prod" : "test";
  const paymentPatch = {
    status: "CONFIRMED",
    provider,
    provider_reference: token || payment?.provider_reference || "",
    provider_env: providerEnv,
    provider_method: methodLabel || payment?.provider_method || "",
    reference: token || payment?.reference || "",
    payer_phone: String(payerPhone || payment?.payer_phone || ""),
    confirmed_at: now,
    events: [...events, { ...baseEvent, label: `Paiement confirmé par ${label}` }],
  };

  if (payment) {
    await base44.asServiceRole.entities.Payment.update(payment.id, paymentPatch);
  } else {
    await base44.asServiceRole.entities.Payment.create({
      order_id: order.id,
      order_number: order.order_number,
      customer_name: order.customer_name,
      amount: Number(order.amount),
      method: provider,
      ...paymentPatch,
    });
  }

  await base44.asServiceRole.entities.Order.update(order.id, {
    payment_provider: provider,
    payment_status: "CONFIRMED",
    status: ["NEW", "PAYMENT_PENDING"].includes(order.status) ? "PAID" : order.status,
    timeline: timelinePush(order, {
      status: "PAID",
      label: `Paiement confirmé (${label})`,
      note: [token, methodLabel, `${amount || order.amount} FCFA`].filter(Boolean).join(" · "),
    }),
  });

  // Paiement vérifié : la vitrine existante est publiée, sinon elle est créée
  // (commandes historiques). Idempotent.
  let fulfilled = null;
  try {
    const paidOrder = await base44.asServiceRole.entities.Order.get(order.id);
    if (paidOrder.business_id) {
      const business = await base44.asServiceRole.entities.Business.get(paidOrder.business_id).catch(() => null);
      if (business) {
        await extendPaidPeriod(base44, business, paidOrder);
        await publishBusiness(base44, business);
      }
    } else {
      fulfilled = await fulfillOrder(base44, paidOrder);
    }
  } catch {
    /* la publication peut être relancée depuis l'administration */
  }

  if (adminEmail) {
    try {
      await base44.asServiceRole.integrations.Core.SendEmail({
        to: adminEmail,
        subject: `Paiement confirmé · ${order.order_number}`,
        body: `La commande ${order.order_number} (${order.customer_name}, ${order.customer_phone}) vient d'être payée.\n\nOffre : ${order.offer_name}\nMontant : ${order.amount} FCFA\nFournisseur : ${label}\nTransaction : ${token}\nMoyen : ${methodLabel || "—"}\nEnvironnement : ${providerEnv}\n\n${
          fulfilled?.created
            ? `Vitrine créée automatiquement : /b/${fulfilled.business.slug}\nLien d'accès commerçant : ${fulfilled.accessLink}`
            : "La vitrine était déjà créée."
        }`,
      });
    } catch {
      /* l'email est un plus : la confirmation reste valide */
    }
  }

  return { ok: true, fulfilled };
}

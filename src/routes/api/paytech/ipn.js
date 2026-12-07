import { createFileRoute } from "@tanstack/react-router";
import { paytechConfig, verifyPaytechIpn } from "@/lib/paytech.server";
import { confirmOrderPayment } from "@/lib/payment-confirm.server";

function rows(result) {
  if (Array.isArray(result)) return result;
  return result?.items || [];
}

async function readPayload(request) {
  const type = String(request.headers.get("content-type") || "").toLowerCase();
  try {
    if (type.includes("application/json")) return await request.json();
    const text = await request.text();
    if (!text) return {};
    if (type.includes("form-urlencoded") || text.includes("=")) {
      return Object.fromEntries(new URLSearchParams(text));
    }
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function timelinePush(order, entry) {
  return [...(order.timeline || []), { ...entry, at: new Date().toISOString() }];
}

// Notification serveur PayTech : seule source de vérité pour un paiement confirmé.
export const Route = createFileRoute("/api/paytech/ipn")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        const base44 = context.getBase44();
        const config = await paytechConfig(base44);
        if (!config.configured) {
          return new Response("Not configured", { status: 503 });
        }

        const payload = await readPayload(request);
        if (!payload || typeof payload !== "object") {
          return new Response("Bad request", { status: 400 });
        }

        const { verified, method } = verifyPaytechIpn(payload, config);
        if (!verified) {
          return new Response("Forbidden", { status: 403 });
        }

        const type = String(payload.type_event || "").trim();
        const ref = String(payload.ref_command || "").trim();
        const token = String(payload.token || "").trim();

        // Les mouvements de transfert ne concernent pas les commandes Saly Boutik.
        if (!ref || type.startsWith("transfer")) {
          return new Response("OK", { status: 200 });
        }

        const order = rows(await base44.asServiceRole.entities.Order.filter({ order_number: ref }, { limit: 1 }))[0];
        if (!order) {
          return new Response("OK", { status: 200 });
        }

        let payment = null;
        if (token) {
          payment = rows(await base44.asServiceRole.entities.Payment.filter({ provider_reference: token }, { limit: 1 }))[0] || null;
        }
        if (!payment) {
          payment =
            rows(
              await base44.asServiceRole.entities.Payment.filter(
                { order_id: order.id, provider: "PAYTECH" },
                { sort: "-created_date", limit: 1 }
              )
            )[0] || null;
        }

        const now = new Date().toISOString();
        const eventKey = `${type}:${token || ref}`;
        const events = payment?.events || [];
        // Idempotence : une même notification rejouée n'a aucun effet de bord.
        if (events.some((entry) => entry.key === eventKey)) {
          return new Response("OK", { status: 200 });
        }

        const price = Number(payload.final_item_price ?? payload.item_price ?? 0);
        const methodLabel = String(payload.payment_method || "").trim();
        const baseEvent = {
          key: eventKey,
          type,
          at: now,
          note: [token, methodLabel, `vérifié par ${method}`].filter(Boolean).join(" · "),
        };

        if (type === "sale_complete") {
          await confirmOrderPayment(base44, {
            order,
            payment,
            provider: "PAYTECH",
            token,
            amount: price,
            methodLabel,
            env: String(payload.env || config.env),
            eventKey,
            payerPhone: String(payload.client_phone || ""),
            adminEmail: config.settingsEmail,
          });
          return new Response("OK", { status: 200 });
        }

        if (type === "sale_canceled" || type === "sale_cancelled") {
          if (payment && payment.status !== "CONFIRMED") {
            await base44.asServiceRole.entities.Payment.update(payment.id, {
              status: "CANCELLED",
              events: [...events, { ...baseEvent, label: "Paiement annulé par PayTech" }],
            });
          }
          if (order.payment_status !== "CONFIRMED") {
            await base44.asServiceRole.entities.Order.update(order.id, {
              payment_status: "UNPAID",
              timeline: timelinePush(order, { status: order.status, label: "Paiement annulé (PayTech)", note: token || "" }),
            });
          }
          return new Response("OK", { status: 200 });
        }

        if (type === "refund_complete") {
          if (payment) {
            await base44.asServiceRole.entities.Payment.update(payment.id, {
              status: "REFUNDED",
              events: [...events, { ...baseEvent, label: "Paiement remboursé par PayTech" }],
            });
          }
          await base44.asServiceRole.entities.Order.update(order.id, {
            payment_status: "REFUNDED",
            timeline: timelinePush(order, { status: order.status, label: "Paiement remboursé (PayTech)", note: token || "" }),
          });
          return new Response("OK", { status: 200 });
        }

        return new Response("OK", { status: 200 });
      },
    },
  },
});

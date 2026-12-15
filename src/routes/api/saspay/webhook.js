import { createFileRoute } from "@tanstack/react-router";
import { getSaspaySession, saspayConfig, verifySaspayPayment, verifySaspaySignature } from "@/lib/saspay.server";
import { loadPaymentSettings } from "@/lib/paytech.server";
import { confirmOrderPayment } from "@/lib/payment-confirm.server";
import { handleSaspayWaOrder } from "@/lib/wa-agent/agent.server";

const rows = (result) => (Array.isArray(result) ? result : result?.items || []);

// Code réseau SasPay (ex. « wave_sn », « orange_sn ») → libellé lisible.
function networkLabel(code) {
  const value = String(code || "").toLowerCase();
  if (!value) return "";
  if (value.startsWith("wave")) return "Wave";
  if (value.startsWith("orange")) return "Orange Money";
  if (value.startsWith("free")) return "Free Money";
  if (value.startsWith("mtn")) return "MTN Mobile Money";
  if (value.startsWith("moov")) return "Moov Money";
  if (/card|visa|master/.test(value)) return "Carte bancaire";
  return value.replace(/_/g, " ");
}

const FAILED = {
  "transaction.failed": { status: "REJECTED", type: "sale_failed", label: "Paiement échoué (SasPay)" },
  "transaction.cancelled": { status: "CANCELLED", type: "sale_cancelled", label: "Paiement annulé (SasPay)" },
};

// Webhook SasPay. Signature HMAC-SHA256 de « horodatage.corps brut » obligatoire
// (refusée après 5 minutes), puis la session est relue auprès de SasPay avant
// tout effet. Traitement idempotent : SasPay peut renvoyer le même événement.
export const Route = createFileRoute("/api/saspay/webhook")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        const base44 = context.getBase44();
        const settings = await loadPaymentSettings(base44);
        const config = await saspayConfig(base44, settings);
        if (!config.configured) return new Response("Not configured", { status: 503 });

        const raw = await request.text();
        const valid = verifySaspaySignature(
          raw,
          request.headers.get("x-webhook-signature"),
          request.headers.get("x-webhook-timestamp"),
          config.webhookSecret
        );
        if (!valid) return new Response("Invalid signature", { status: 401 });

        let payload;
        try {
          payload = JSON.parse(raw);
        } catch {
          return new Response("Bad request", { status: 400 });
        }

        const event = String(payload?.event || "");
        const data = payload?.data && typeof payload.data === "object" ? payload.data : {};
        const transactionId = String(data.id || "").trim();
        const meta = data.metadata && typeof data.metadata === "object" ? data.metadata : {};
        // Commande prise par l'agent WhatsApp (Bio Nora…) : traitée à part.
        const kind = String(meta.kind || meta.KIND || "").toLowerCase();
        if (kind === "wa_order" && transactionId) {
          await handleSaspayWaOrder(config, {
            event,
            transactionId,
            meta: { wa_order_id: meta.wa_order_id || meta.WA_ORDER_ID },
            verify: verifySaspayPayment,
            getSession: getSaspaySession,
            dataAmount: data.amount,
          });
          return new Response("OK", { status: 200 });
        }

        const orderNumber = String(meta.order_number || "").trim();
        const orderId = String(meta.order_id || "").trim();
        if (!transactionId || (!orderNumber && !orderId)) return new Response("OK", { status: 200 });

        let order = null;
        if (orderNumber) {
          order = rows(await base44.asServiceRole.entities.Order.filter({ order_number: orderNumber }, { limit: 1 }))[0] || null;
        }
        if (!order && orderId) order = await base44.asServiceRole.entities.Order.get(orderId).catch(() => null);
        if (!order) return new Response("OK", { status: 200 });

        const payment =
          rows(
            await base44.asServiceRole.entities.Payment.filter(
              { order_id: order.id, provider: "SASPAY" },
              { sort: "-created_date", limit: 1 }
            )
          )[0] || null;

        if (event === "transaction.success") {
          const sessionId = String(payment?.provider_reference || "").trim();
          if (!sessionId) return new Response("OK", { status: 200 });
          // 1) Le paiement lui-même doit être SUCCESS chez SasPay.
          const verified = await verifySaspayPayment(config, transactionId).catch(() => null);
          if (verified && verified.status !== "SUCCESS") return new Response("OK", { status: 200 });
          // 2) Et il doit appartenir à la session créée pour cette commande.
          const session = await getSaspaySession(config, sessionId).catch(() => null);
          if (!session) return new Response("Unverifiable", { status: 502 });
          if (session.status !== "PAID" || session.transactionStatus !== "SUCCESS") {
            return new Response("OK", { status: 200 });
          }
          if (session.transactionId && session.transactionId !== transactionId) {
            return new Response("OK", { status: 200 });
          }

          const currency = String(verified?.currency || data.currency || "XOF").toUpperCase();
          await confirmOrderPayment(base44, {
            order,
            payment,
            provider: "SASPAY",
            token: sessionId,
            // Autre devise que le FCFA : jamais validé automatiquement.
            amount: currency !== "XOF" ? -1 : (Number.isFinite(verified?.amount) && verified.amount > 0 ? verified.amount : Number(data.amount)) || -1,
            methodLabel: networkLabel(data.network),
            env: config.env,
            payerPhone: String(data.msisdn || ""),
            eventKey: `sale_complete:${transactionId}`,
            adminEmail: settings?.email || "",
          });
          return new Response("OK", { status: 200 });
        }

        const failure = FAILED[event];
        if (failure && payment && payment.status !== "CONFIRMED") {
          const key = `${event}:${transactionId}`;
          if (!(payment.events || []).some((entry) => entry.key === key)) {
            await base44.asServiceRole.entities.Payment.update(payment.id, {
              status: failure.status,
              events: [
                ...(payment.events || []),
                { key, type: failure.type, label: failure.label, at: new Date().toISOString(), note: transactionId },
              ],
            });
          }
        }

        return new Response("OK", { status: 200 });
      },
    },
  },
});

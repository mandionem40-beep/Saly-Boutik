import { createFileRoute } from "@tanstack/react-router";
import { chariowConfig, getChariowSale, verifyPulseSignature } from "@/lib/chariow.server";
import { loadPaymentSettings } from "@/lib/paytech.server";
import { confirmOrderPayment } from "@/lib/payment-confirm.server";

const rows = (result) => (Array.isArray(result) ? result : result?.items || []);

// Pulse Chariow (webhook). Signature HMAC-SHA256 du corps brut obligatoire,
// puis la vente est relue auprès de l'API Chariow avant tout effet.
export const Route = createFileRoute("/api/chariow/pulse")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        const base44 = context.getBase44();
        const settings = await loadPaymentSettings(base44);
        const config = await chariowConfig(base44, settings);
        if (!config.configured) return new Response("Not configured", { status: 503 });

        const raw = await request.text();
        if (!verifyPulseSignature(raw, request.headers.get("x-chariow-signature"), config.pulseSecret)) {
          return new Response("Invalid signature", { status: 401 });
        }

        let payload;
        try {
          payload = JSON.parse(raw);
        } catch {
          return new Response("Bad request", { status: 400 });
        }

        const event = String(payload?.event || "");
        const sale = payload?.sale || {};
        const saleId = String(sale.id || "").trim();
        const meta = sale.custom_metadata && typeof sale.custom_metadata === "object" ? sale.custom_metadata : {};
        const orderNumber = String(meta.order_number || "").trim();
        const orderId = String(meta.order_id || "").trim();
        if (!saleId || (!orderNumber && !orderId)) return new Response("OK", { status: 200 });

        let order = null;
        if (orderNumber) {
          order = rows(await base44.asServiceRole.entities.Order.filter({ order_number: orderNumber }, { limit: 1 }))[0] || null;
        }
        if (!order && orderId) order = await base44.asServiceRole.entities.Order.get(orderId).catch(() => null);
        if (!order) return new Response("OK", { status: 200 });

        const payment =
          rows(
            await base44.asServiceRole.entities.Payment.filter(
              { order_id: order.id, provider: "CHARIOW" },
              { sort: "-created_date", limit: 1 }
            )
          )[0] || null;

        if (event === "successful.sale") {
          const verified = await getChariowSale(config, saleId).catch(() => null);
          if (!verified) return new Response("Unverifiable", { status: 502 });
          if (verified.status !== "completed") return new Response("OK", { status: 200 });

          await confirmOrderPayment(base44, {
            order,
            payment,
            provider: "CHARIOW",
            token: saleId,
            // Autre devise que le FCFA : jamais validé automatiquement.
            amount: verified.currency && verified.currency !== "XOF" ? -1 : verified.amount || -1,
            methodLabel: "",
            env: config.env,
            payerPhone: String(payload?.customer?.phone || ""),
            eventKey: `sale_complete:${saleId}`,
            adminEmail: settings?.email || "",
          });
          return new Response("OK", { status: 200 });
        }

        if ((event === "failed.sale" || event === "abandoned.sale") && payment && payment.status !== "CONFIRMED") {
          const key = `${event}:${saleId}`;
          if (!(payment.events || []).some((entry) => entry.key === key)) {
            await base44.asServiceRole.entities.Payment.update(payment.id, {
              status: event === "failed.sale" ? "REJECTED" : "CANCELLED",
              events: [
                ...(payment.events || []),
                {
                  key,
                  type: event === "failed.sale" ? "sale_failed" : "sale_cancelled",
                  label: event === "failed.sale" ? "Paiement échoué (Chariow)" : "Paiement abandonné (Chariow)",
                  at: new Date().toISOString(),
                  note: saleId,
                },
              ],
            });
          }
        }

        return new Response("OK", { status: 200 });
      },
    },
  },
});

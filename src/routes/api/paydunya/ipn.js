import { createFileRoute } from "@tanstack/react-router";
import { confirmPaydunyaInvoice, paydunyaConfig } from "@/lib/paydunya.server";
import { loadPaymentSettings } from "@/lib/paytech.server";
import { confirmOrderPayment } from "@/lib/payment-confirm.server";

const rows = (result) => (Array.isArray(result) ? result : result?.items || []);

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

function parseCustom(value) {
  if (!value) return {};
  if (typeof value === "object") return value;
  try {
    return JSON.parse(value);
  } catch {
    return {};
  }
}

// Notification serveur PayDunya. PayDunya ne signe pas ses notifications :
// chaque appel est donc re-confirmé auprès de PayDunya avant tout effet.
export const Route = createFileRoute("/api/paydunya/ipn")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        const base44 = context.getBase44();
        const settings = await loadPaymentSettings(base44);
        const config = await paydunyaConfig(base44, settings);
        if (!config.configured) return new Response("Not configured", { status: 503 });

        const payload = await readPayload(request);
        if (!payload || typeof payload !== "object") {
          return new Response("Bad request", { status: 400 });
        }

        const data = payload.data && typeof payload.data === "object" ? payload.data : payload;
        const invoice = data.invoice && typeof data.invoice === "object" ? data.invoice : {};
        const token = String(invoice.token || data.token || payload.token || "").trim();
        if (!token) return new Response("Bad request", { status: 400 });

        const confirmation = await confirmPaydunyaInvoice(config, token);
        if (!confirmation.ok) return new Response("Unverifiable", { status: 502 });

        const custom = { ...parseCustom(confirmation.customData), ...parseCustom(data.custom_data) };
        const orderNumber = String(custom.order_number || custom.orderNumber || "").trim();
        const orderId = String(custom.order_id || custom.orderId || "").trim();

        let order = null;
        if (orderNumber) {
          order = rows(await base44.asServiceRole.entities.Order.filter({ order_number: orderNumber }, { limit: 1 }))[0] || null;
        }
        if (!order && orderId) {
          order = await base44.asServiceRole.entities.Order.get(orderId).catch(() => null);
        }
        if (!order) return new Response("OK", { status: 200 });

        const payment =
          rows(
            await base44.asServiceRole.entities.Payment.filter(
              { order_id: order.id, provider: "PAYDUNYA" },
              { sort: "-created_date", limit: 1 }
            )
          )[0] || null;

        if (confirmation.status === "completed") {
          await confirmOrderPayment(base44, {
            order,
            payment,
            provider: "PAYDUNYA",
            token,
            amount: confirmation.amount,
            methodLabel: "",
            env: config.env,
            payerPhone: confirmation.customer?.phone || "",
            eventKey: `sale_complete:${token}`,
            adminEmail: settings?.email || "",
          });
          return new Response("OK", { status: 200 });
        }

        if (confirmation.status === "cancelled" && payment && payment.status !== "CONFIRMED") {
          await base44.asServiceRole.entities.Payment.update(payment.id, {
            status: "CANCELLED",
            events: [
              ...(payment.events || []),
              {
                key: `sale_cancelled:${token}`,
                type: "sale_cancelled",
                label: "Facture annulée par PayDunya",
                at: new Date().toISOString(),
                note: token,
              },
            ],
          });
        }

        return new Response("OK", { status: 200 });
      },
    },
  },
});

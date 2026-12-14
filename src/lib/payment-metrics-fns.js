import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const rows = (result) => (Array.isArray(result) ? result : result?.items || []);

const METHOD_LABELS = {
  WAVE: "Wave",
  ORANGE_MONEY: "Orange Money",
  FREE_MONEY: "Free Money",
  CASH: "Espèces",
  OTHER: "Autre",
  MANUAL: "Manuel",
};

// Moyen de paiement réel : le fournisseur le renseigne à la confirmation
// (Wave, Orange Money, Free Money, carte…). Avant confirmation, le champ
// contient seulement le nom du fournisseur : le moyen reste inconnu.
function methodLabel(payment) {
  const fromProvider = String(payment.provider_method || "").trim();
  if (fromProvider) return fromProvider;
  const code = String(payment.method || "").toUpperCase();
  if (!code || ["PAYTECH", "PAYDUNYA", "CHARIOW", "SASPAY"].includes(code)) return "";
  return METHOD_LABELS[code] || code;
}

function dayKey(value) {
  return String(value || "").slice(0, 10);
}

function shortDay(key) {
  const [, month, day] = String(key).split("-");
  return `${day}/${month}`;
}

// Métriques du panel paiements : uniquement des paiements réellement enregistrés,
// aucune donnée simulée. Réservé à l'administrateur.
export const getPaymentMetrics = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ from: z.string().trim().min(4).max(40), to: z.string().trim().min(4).max(40) }))
  .handler(async ({ data, context }) => {
    if (context.user.role !== "admin") {
      throw Object.assign(new Error("Accès réservé à l'administrateur"), { status: 403 });
    }

    const base44 = context.getBase44();
    const fromMs = new Date(data.from).getTime();
    const toMs = new Date(data.to).getTime();

    const all = rows(
      await base44.asServiceRole.entities.Payment.list({ sort: "-created_date", limit: 2000 })
    );
    const payments = all.filter((payment) => {
      const at = new Date(payment.created_date).getTime();
      return at >= fromMs && at <= toMs;
    });

    const statusOf = (payment) => String(payment.status || "").toUpperCase();
    const confirmed = payments.filter((payment) => statusOf(payment) === "CONFIRMED");
    const rejected = payments.filter((payment) => statusOf(payment) === "REJECTED");
    const cancelled = payments.filter((payment) => statusOf(payment) === "CANCELLED");
    const pending = payments.filter((payment) => statusOf(payment) === "PENDING");
    const failed = [...rejected, ...cancelled];
    const amountOf = (payment) => Number(payment.amount) || 0;

    // Un clic sur « Payer » crée une tentative : c'est le point de départ mesuré.
    const clicks = payments.length;
    const clients = new Set(
      payments.map((payment) => payment.payer_phone || payment.order_id || payment.id)
    ).size;
    const revenue = confirmed.reduce((total, payment) => total + amountOf(payment), 0);

    // Répartition des paiements confirmés par moyen (mobile money).
    const methodMap = new Map();
    confirmed.forEach((payment) => {
      const label = methodLabel(payment) || "Non renseigné";
      const row = methodMap.get(label) || { label, count: 0, amount: 0 };
      row.count += 1;
      row.amount += amountOf(payment);
      methodMap.set(label, row);
    });
    const byMethod = [...methodMap.values()]
      .map((row) => ({
        ...row,
        share: confirmed.length ? Math.round((row.count / confirmed.length) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    // Répartition par fournisseur et environnement (test / production).
    const providerMap = new Map();
    payments.forEach((payment) => {
      const provider = String(payment.provider || "MANUAL").toUpperCase();
      const env = String(payment.provider_env || "").trim();
      const key = `${provider}${env ? ` · ${env}` : ""}`;
      const row = providerMap.get(key) || { key, label: key, attempts: 0, confirmed: 0 };
      row.attempts += 1;
      if (statusOf(payment) === "CONFIRMED") row.confirmed += 1;
      providerMap.set(key, row);
    });
    const byProvider = [...providerMap.values()].sort((a, b) => b.attempts - a.attempts);

    // Motifs d'échec : message renvoyé par le fournisseur.
    const reasonMap = new Map();
    failed.forEach((payment) => {
      const label = String(payment.note || "Motif non renseigné").trim().slice(0, 90);
      reasonMap.set(label, (reasonMap.get(label) || 0) + 1);
    });
    const failures = [...reasonMap.entries()]
      .map(([label, value]) => ({ key: label, label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    // Tendance jour par jour.
    const counts = new Map();
    payments.forEach((payment) => {
      const key = dayKey(payment.created_date);
      const row = counts.get(key) || { attempts: 0, confirmed: 0 };
      row.attempts += 1;
      if (statusOf(payment) === "CONFIRMED") row.confirmed += 1;
      counts.set(key, row);
    });

    const byDay = [];
    const cursor = new Date(data.from);
    cursor.setHours(0, 0, 0, 0);
    const end = new Date(data.to);
    for (let index = 0; index < 120 && cursor <= end; index += 1) {
      const key = cursor.toISOString().slice(0, 10);
      const row = counts.get(key) || { attempts: 0, confirmed: 0 };
      byDay.push({ key, label: shortDay(key), attempts: row.attempts, confirmed: row.confirmed });
      cursor.setDate(cursor.getDate() + 1);
    }

    return {
      totals: {
        clicks,
        clients,
        confirmed: confirmed.length,
        failed: failed.length,
        pending: pending.length,
        revenue,
        conversionRate: clicks ? Math.round((confirmed.length / clicks) * 100) : 0,
        failureRate: clicks ? Math.round((failed.length / clicks) * 100) : 0,
        averageBasket: confirmed.length ? Math.round(revenue / confirmed.length) : 0,
      },
      byMethod,
      bestMethod: byMethod[0] || null,
      byProvider,
      failures,
      byDay,
    };
  });

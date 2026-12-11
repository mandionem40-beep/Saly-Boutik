import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Clock, Sparkles } from "lucide-react";
import { formatDate, formatFcfa } from "@/lib/format";
import { cn } from "@/lib/utils";

const STATUS = {
  vip: { label: "Accès offert · illimité", tone: "bg-[#1A1408] text-[#F7D774]" },
  free: { label: "Forfait gratuit", tone: "bg-[#F1F2F4] text-[#111]" },
  paid: { label: "Forfait payant actif", tone: "bg-[#DCFCE7] text-[#166534]" },
  pending: { label: "Paiement en attente", tone: "bg-[#FEF3C7] text-[#92400E]" },
  suspended: { label: "Boutique suspendue", tone: "bg-[#FEE2E2] text-[#991B1B]" },
};

const PAYMENT_LABEL = {
  CONFIRMED: "paiement confirmé",
  PENDING: "paiement en attente",
  REJECTED: "paiement refusé",
};

/** « Mon forfait et mon abonnement » : état réel, limites et accès aux forfaits. */
export default function PlanOverview({ plan, validity, subscription, order, productsUsed = 0 }) {
  const paid = plan?.tier && plan.tier !== "free";
  const pending = !paid && order?.payment_status === "PENDING";
  const suspended = subscription?.blocked === true;
  const vip = plan?.vip === true || validity?.kind === "vip";
  const status = STATUS[suspended ? "suspended" : vip ? "vip" : paid ? "paid" : pending ? "pending" : "free"];

  const features = [
    `${plan?.max_products ?? 0} produits`,
    `${plan?.max_gallery ?? 0} photos par produit`,
    Number(plan?.max_categories) > 0 ? `${plan.max_categories} catégories` : "Catégories non incluses",
    Number(plan?.max_promotions) > 0 ? `${plan.max_promotions} promotions` : "Promotions non incluses",
    Number(plan?.max_stories) > 0 ? `${plan.max_stories} stories` : "Stories non incluses",
    plan?.catalog_enabled ? "Catalogue complet" : "Catalogue simplifié",
    plan?.custom_theme ? "Couleurs personnalisées" : "Thème standard",
    plan?.stats_enabled ? "Statistiques complètes" : "Statistiques : forfait Premium",
  ];

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-display text-[14px] font-extrabold text-[#111]">Mon forfait et mon abonnement</p>
          <p className="mt-0.5 text-[12px] text-muted-foreground">{plan?.name}</p>
        </div>
        <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-bold", status.tone)}>{status.label}</span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-[11.5px]">
        <div className="rounded-lg bg-[#F7F8FA] px-2.5 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Produits utilisés</p>
          <p className="font-bold text-[#111]">
            {productsUsed} / {plan?.max_products ?? 0}
          </p>
        </div>
        <div className="rounded-lg bg-[#F7F8FA] px-2.5 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Début</p>
          <p className="font-bold text-[#111]">
            {vip ? "Sans échéance" : order?.created_date || validity?.start ? formatDate(order?.created_date || validity?.start) : "—"}
          </p>
        </div>
      </div>

      {validity && validity.kind === "free" ? (
        <p className="mt-2 flex items-center gap-1.5 text-[11.5px] text-[#92400E]">
          <Clock className="h-3.5 w-3.5" />
          {validity.expired
            ? "Période gratuite terminée : ta boutique est hors ligne jusqu'au choix d'un forfait."
            : `Fin de la période gratuite : ${formatDate(validity.expires_at)} (${validity.days_left} jours)`}
        </p>
      ) : null}

      {plan?.billing ? (
        <p
          className={`mt-2 flex items-center gap-1.5 text-[11.5px] ${
            plan.billing.expired || plan.billing.days_left <= 5 ? "text-[#991B1B]" : "text-[#166534]"
          }`}
        >
          <Clock className="h-3.5 w-3.5" />
          {plan.billing.expired
            ? `Forfait ${plan.billing.plan_name} expiré depuis le ${formatDate(plan.billing.paid_until)} : renouvelez pour ${formatFcfa(plan.billing.monthly_price)}.`
            : `Forfait ${plan.billing.plan_name} payé jusqu'au ${formatDate(plan.billing.paid_until)} (${plan.billing.days_left} jours) · ensuite ${formatFcfa(plan.billing.monthly_price)} / mois`}
        </p>
      ) : null}

      {order ? (
        <p className="mt-1.5 text-[11px] text-muted-foreground">
          Commande {order.number} · {PAYMENT_LABEL[order.payment_status] || "non payée"}
        </p>
      ) : null}

      <ul className="mt-3 grid grid-cols-1 gap-1 sm:grid-cols-2">
        {features.map((feature) => (
          <li key={feature} className="flex items-start gap-1.5 text-[11.5px] text-[#333]">
            <Check className="mt-0.5 h-3 w-3 shrink-0 text-[#16A34A]" />
            <span>{feature}</span>
          </li>
        ))}
      </ul>

      <Link
        to="/espace/forfaits"
        className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#E5242A] text-[13px] font-bold text-white"
      >
        <Sparkles className="h-4 w-4" /> Voir les forfaits <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

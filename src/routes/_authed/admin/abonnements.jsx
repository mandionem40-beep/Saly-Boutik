import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CreditCard, Loader2, RefreshCw, Settings2, Wallet } from "lucide-react";
import PageHeader from "@/components/admin/PageHeader";
import PeriodFilter from "@/components/admin/PeriodFilter";
import KpiSection from "@/components/admin/KpiSection";
import ChartCard from "@/components/admin/ChartCard";
import BarList from "@/components/admin/BarList";
import EmptyState from "@/components/admin/EmptyState";
import { getAdminOverview } from "@/lib/admin-fns";
import { useAdminPeriod } from "@/lib/admin-range";
import { useAsync } from "@/lib/use-async";
import { formatFcfa } from "@/lib/format";

export const Route = createFileRoute("/_authed/admin/abonnements")({
  head: () => ({ meta: [{ title: "Abonnements et forfaits — Saly Boutik" }] }),
  component: SubscriptionsPage,
});

const num = (value) => Number(value || 0).toLocaleString("fr-FR");

function SubscriptionsPage() {
  const period = useAdminPeriod("30d");
  const fetchOverview = useServerFn(getAdminOverview);
  const { data, loading } = useAsync(
    () => fetchOverview({ data: { ...period.params, abandonHours: 48 } }),
    [period.params.from, period.params.to]
  );

  return (
    <>
      <PageHeader
        title="Abonnements et forfaits"
        description="Revenus réellement encaissés par Saly Boutik, forfaits souscrits et état des abonnements des boutiques."
        actions={
          <Link
            to="/admin/offres"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 text-[12px] font-semibold text-[#111] hover:bg-[#F8F9FA]"
          >
            <Settings2 className="h-3.5 w-3.5" /> Gérer les forfaits
          </Link>
        }
      />

      <PeriodFilter period={period} />

      {loading && !data ? (
        <div className="flex justify-center py-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : !data ? (
        <div className="mt-6">
          <EmptyState title="Aucune donnée disponible" description="Les revenus apparaîtront dès le premier paiement confirmé." />
        </div>
      ) : (
        <>
          <KpiSection
            title="Chiffre d'affaires de la plateforme"
            hint="Uniquement les paiements confirmés par le fournisseur, jamais depuis une page de retour."
            columns={4}
            items={[
              { label: "CA encaissé (période)", value: formatFcfa(data.payments.revenue), icon: Wallet, tone: "primary", delta: data.payments.delta },
              { label: "CA aujourd'hui", value: formatFcfa(data.payments.revenueToday) },
              { label: "CA 7 derniers jours", value: formatFcfa(data.payments.revenueWeek) },
              { label: "CA 30 derniers jours", value: formatFcfa(data.payments.revenueMonth) },
              { label: "Paiements réussis", value: num(data.payments.succeeded), icon: CreditCard, hint: "Confirmés sur la période." },
              { label: "Paiements échoués", value: num(data.payments.failed) },
              { label: "Paiements en attente", value: num(data.payments.pending) },
              { label: "Paiements abandonnés", value: num(data.payments.abandoned), hint: `En attente depuis plus de ${data.abandonHours} h.` },
            ]}
          />

          <section className="mt-8 grid gap-4 lg:grid-cols-2">
            <ChartCard title="Répartition des revenus par forfait" hint="Montants confirmés sur la période.">
              <BarList
                items={(data.payments.byOffer || []).map((row) => ({ ...row, value: row.value }))}
                format={(value) => formatFcfa(value)}
                empty="Aucun revenu confirmé sur cette période."
              />
            </ChartCard>
            <ChartCard title="Forfaits les plus souscrits" hint="Paiements confirmés, toutes périodes.">
              <BarList items={data.subscriptions.topOffers} empty="Aucun forfait souscrit pour le moment." />
            </ChartCard>
          </section>

          <KpiSection
            title="État des abonnements"
            hint="Un abonnement est actif pendant 30 jours après son dernier paiement confirmé."
            columns={3}
            items={[
              { label: "Boutiques payantes", value: num(data.subscriptions.paying), icon: CreditCard, tone: "primary" },
              { label: "Abonnements actifs", value: num(data.subscriptions.active), hint: "Dernier paiement de moins de 30 jours." },
              { label: "Abonnements expirés", value: num(data.subscriptions.expired), hint: "Boutique publiée sans renouvellement." },
              { label: "Expirent sous 7 jours", value: num(data.subscriptions.expiringSoon) },
              { label: "Renouvellements", value: num(data.subscriptions.renewals), icon: RefreshCw, hint: "Boutiques ayant payé au moins deux fois." },
              { label: "Taux de renouvellement", value: `${data.subscriptions.renewalRate}%` },
              { label: "Changements de forfait", value: num(data.subscriptions.planChanges), hint: "Boutiques ayant souscrit plusieurs forfaits différents." },
            ]}
          />

          <p className="mt-4 rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 text-[11.5px] leading-relaxed text-muted-foreground">
            Le chiffre d'affaires affiché est celui de Saly Boutik (forfaits payés par les commerçants). Les ventes réalisées
            par les commerçants sur leurs propres boutiques ne sont pas comptabilisées ici.
          </p>
        </>
      )}
    </>
  );
}

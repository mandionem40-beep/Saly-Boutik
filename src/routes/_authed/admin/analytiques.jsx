import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Eye, Loader2, MousePointerClick, QrCode, Users } from "lucide-react";
import PageHeader from "@/components/admin/PageHeader";
import PeriodFilter from "@/components/admin/PeriodFilter";
import KpiSection from "@/components/admin/KpiSection";
import ChartCard from "@/components/admin/ChartCard";
import TrendChart from "@/components/admin/TrendChart";
import FunnelChart from "@/components/admin/FunnelChart";
import BarList from "@/components/admin/BarList";
import ExportButton from "@/components/admin/ExportButton";
import EmptyState from "@/components/admin/EmptyState";
import CampaignLinksPanel from "@/components/admin/CampaignLinksPanel";
import { getAdminOverview } from "@/lib/admin-fns";
import { useAdminPeriod } from "@/lib/admin-range";
import { useAsync } from "@/lib/use-async";

export const Route = createFileRoute("/_authed/admin/analytiques")({
  head: () => ({ meta: [{ title: "Analytiques — Saly Boutik" }] }),
  component: AnalyticsPage,
});

const num = (value) => Number(value || 0).toLocaleString("fr-FR");

function AnalyticsPage() {
  const period = useAdminPeriod("30d");
  const fetchOverview = useServerFn(getAdminOverview);
  const { data, loading } = useAsync(
    () => fetchOverview({ data: { ...period.params, abandonHours: 48 } }),
    [period.params.from, period.params.to]
  );

  const csvRows = (data?.series || []).map((row) => ({
    Date: row.key,
    "Visiteurs uniques": row.visitors,
    Clics: row.clicks,
    "Scans QR": row.scans,
    Inscriptions: row.signups,
    Commandes: row.orders,
  }));

  return (
    <>
      <PageHeader
        title="Analytiques"
        description="Trafic, interactions, conversions et entonnoirs du parcours. Aucune donnée personnelle n'est collectée."
        actions={<ExportButton filename="saly-boutik-analytiques.csv" rows={csvRows} />}
      />

      <PeriodFilter period={period} />

      {loading && !data ? (
        <div className="flex justify-center py-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : !data ? (
        <div className="mt-6">
          <EmptyState title="Aucune donnée disponible" description="Les statistiques apparaîtront dès les premières visites." />
        </div>
      ) : (
        <>
          <KpiSection
            title="Trafic"
            hint="Visiteurs uniques = sessions distinctes. Une actualisation ne crée pas un nouveau visiteur."
            columns={3}
            items={[
              { label: "Visiteurs uniques", value: num(data.traffic.uniqueVisitors), icon: Users, tone: "primary", delta: data.traffic.delta },
              { label: "Visites du site", value: num(data.traffic.siteVisits), hint: "Sessions ouvertes sur Saly Boutik." },
              { label: "Pages de boutique vues", value: num(data.traffic.pageViews), icon: Eye },
              { label: "Visiteurs aujourd'hui", value: num(data.traffic.today) },
              { label: "Visiteurs 7 jours", value: num(data.traffic.last7) },
              { label: "Visiteurs 30 jours", value: num(data.traffic.last30) },
            ]}
          />

          <KpiSection
            title="Interactions"
            hint={`Taux d'interaction : ${data.interactions.rate}% des visiteurs de la période.`}
            columns={4}
            items={[
              { label: "Clics WhatsApp", value: num(data.interactions.whatsapp), icon: MousePointerClick, tone: "primary" },
              { label: "Clics appel", value: num(data.interactions.phone) },
              { label: "Clics réseaux sociaux", value: num(data.interactions.social) },
              { label: "Produits consultés", value: num(data.interactions.productViews), icon: Eye },
              { label: "Détails produit ouverts", value: num(data.interactions.detailsOpened) },
              { label: "Commandes WhatsApp produit", value: num(data.interactions.productWhatsapp) },
              { label: "Scans QR Code", value: num(data.interactions.scans), icon: QrCode },
              { label: "Sessions ayant interagi", value: num(data.interactions.sessions) },
            ]}
          />

          <section className="mt-8">
            <h2 className="mb-3 font-display text-sm font-extrabold text-[#111]">Évolution</h2>
            <div className="grid gap-4 lg:grid-cols-2">
              <ChartCard title="Visiteurs uniques" hint="Sessions distinctes par jour.">
                <TrendChart data={data.series} dataKey="visitors" height={160} />
              </ChartCard>
              <ChartCard title="Clics" hint="Toutes destinations confondues.">
                <TrendChart data={data.series} dataKey="clicks" height={160} color="#111111" />
              </ChartCard>
              <ChartCard title="Scans QR Code" hint="Scans tracés sur la période." className="lg:col-span-2">
                <TrendChart data={data.series} dataKey="scans" height={160} />
              </ChartCard>
            </div>
          </section>

          <section className="mt-8 grid gap-4 lg:grid-cols-2">
            <ChartCard title="Entonnoir d'inscription" hint="Visiteur → inscription → boutique publiée.">
              <FunnelChart steps={data.funnels.signup} />
            </ChartCard>
            <ChartCard title="Entonnoir de paiement" hint="Forfaits consultés → boutique publiée.">
              <FunnelChart steps={data.funnels.payment} />
            </ChartCard>
          </section>

          <section className="mt-8 grid gap-4 lg:grid-cols-2">
            <ChartCard title="Boutiques les plus visitées" hint="Vues de vitrine sur la période.">
              <BarList items={data.traffic.topBusinesses} empty="Aucune visite de boutique sur cette période." />
            </ChartCard>
            <ChartCard title="Pages les plus visitées" hint="Chemins de boutique consultés.">
              <BarList items={data.traffic.topPages} empty="Aucune page de boutique vue sur cette période." />
            </ChartCard>
            <ChartCard title="Sources de trafic" hint="Provenance des visites du site.">
              <BarList items={data.traffic.sources} empty="Aucune visite enregistrée sur cette période." />
            </ChartCard>
            <ChartCard title="Appareils" hint="Mobile et ordinateur mesurés à l'arrivée.">
              <BarList items={data.traffic.devices} empty="Aucun appareil mesuré sur cette période." />
            </ChartCard>
            <ChartCard title="Clics par destination" hint="Ce que les visiteurs ouvrent." className="lg:col-span-2">
              <BarList items={data.interactions.byTarget} empty="Aucun clic enregistré sur cette période." />
            </ChartCard>
          </section>

          <div className="mt-8">
            <CampaignLinksPanel />
          </div>
        </>
      )}
    </>
  );
}

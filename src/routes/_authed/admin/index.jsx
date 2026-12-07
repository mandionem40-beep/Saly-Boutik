import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Eye, Loader2, MapPin, Megaphone, MousePointerClick, QrCode, ShoppingBag, Store, UserPlus, Users, Wallet } from "lucide-react";
import PageHeader from "@/components/admin/PageHeader";
import PeriodFilter from "@/components/admin/PeriodFilter";
import KpiSection from "@/components/admin/KpiSection";
import ChartCard from "@/components/admin/ChartCard";
import TrendChart from "@/components/admin/TrendChart";
import FunnelChart from "@/components/admin/FunnelChart";
import BarList from "@/components/admin/BarList";
import AlertsPanel from "@/components/admin/AlertsPanel";
import EmptyState from "@/components/admin/EmptyState";
import InstallStats from "@/components/admin/InstallStats";
import { getAdminOverview } from "@/lib/admin-fns";
import { useAdminPeriod } from "@/lib/admin-range";
import { useAsync } from "@/lib/use-async";
import { formatFcfa } from "@/lib/format";

export const Route = createFileRoute("/_authed/admin/")({
  head: () => ({ meta: [{ title: "Vue d'ensemble — Saly Boutik" }] }),
  component: DashboardPage,
});

const num = (value) => Number(value || 0).toLocaleString("fr-FR");

function ShortcutCard({ to, icon: Icon, title, hint }) {
  return (
    <Link to={to} className="flex items-center gap-3 rounded-xl border border-[#E5E7EB] bg-white p-3.5 transition-colors hover:border-[#E5242A]">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FDECEC] text-[#E5242A]">
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0">
        <span className="block text-[12.5px] font-bold text-[#111]">{title}</span>
        <span className="block text-[11px] text-muted-foreground">{hint}</span>
      </span>
    </Link>
  );
}

function DashboardPage() {
  const period = useAdminPeriod("30d");
  const [abandonHours, setAbandonHours] = useState(48);
  const fetchOverview = useServerFn(getAdminOverview);

  const { data, loading, error } = useAsync(
    () => fetchOverview({ data: { ...period.params, abandonHours } }),
    [period.params.from, period.params.to, abandonHours]
  );

  return (
    <>
      <PageHeader
        title="Vue d'ensemble"
        description="Toute l'activité de Saly Boutik : inscriptions, boutiques, trafic, interactions, commandes et paiements."
      />

      <div className="grid gap-2.5 sm:grid-cols-2">
        <ShortcutCard to="/admin/carte" icon={MapPin} title="Zones des boutiques" hint="Quartiers les plus présents à Dakar" />
        <ShortcutCard to="/admin/marketing" icon={Megaphone} title="Marketing" hint="Liens de campagne, kit de partage" />
      </div>

      <InstallStats />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <PeriodFilter period={period} />
        <label className="flex items-center gap-2 text-[11px] font-semibold text-muted-foreground">
          Abandon après
          <select
            value={abandonHours}
            onChange={(e) => setAbandonHours(Number(e.target.value))}
            className="min-h-9 rounded-lg border border-[#E5E7EB] bg-white px-2 text-[12px] font-medium text-[#111]"
          >
            <option value={24}>24 heures</option>
            <option value={48}>48 heures</option>
            <option value={72}>72 heures</option>
            <option value={168}>7 jours</option>
          </select>
        </label>
      </div>

      {loading && !data ? (
        <div className="flex items-center justify-center py-24 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : !data ? (
        <div className="mt-6">
          <EmptyState
            title={error ? "Les données n'ont pas pu être chargées" : "Aucune donnée disponible"}
            description={
              error
                ? error.message || "Réessayez dans un instant : la connexion à la base a échoué."
                : "Les indicateurs apparaîtront dès la première activité."
            }
          />
        </div>
      ) : (
        <>
          <AlertsPanel alerts={data.alerts} />

          <KpiSection
            title="Utilisateurs"
            hint="Actifs = comptes possédant une boutique publiée."
            columns={3}
            items={[
              { label: "Total inscrits", value: num(data.users.total), icon: Users, tone: "primary", hint: "Comptes créés depuis le lancement." },
              { label: "Aujourd'hui", value: num(data.users.today), icon: UserPlus, hint: "Nouvelles inscriptions du jour." },
              { label: "7 derniers jours", value: num(data.users.last7), icon: UserPlus },
              { label: "30 derniers jours", value: num(data.users.last30), icon: UserPlus },
              { label: "Actifs", value: num(data.users.active), icon: Store, hint: "Possèdent au moins une boutique publiée." },
              { label: "Inactifs", value: num(data.users.inactive), hint: "Aucune boutique publiée." },
              { label: "Inscriptions commencées", value: num(data.users.started), hint: "Formulaire d'inscription ouvert." },
              { label: "Inscriptions terminées", value: num(data.users.completed), delta: data.users.delta },
              { label: "Inscriptions abandonnées", value: num(data.users.abandoned), hint: "Commencées mais jamais terminées." },
            ]}
          />

          <KpiSection
            title="Boutiques"
            hint="Brouillon = créée sans publication. Suspendue ou expirée = accès retiré."
            columns={4}
            items={[
              { label: "Total créées", value: num(data.businesses.total), icon: Store, tone: "primary" },
              { label: "Publiées", value: num(data.businesses.published), hint: "Visibles par les clients." },
              { label: "En brouillon", value: num(data.businesses.draft) },
              { label: "Suspendues / expirées", value: num(data.businesses.suspended) },
              { label: "Ayant reçu une visite", value: num(data.businesses.withVisits) },
              { label: "Actives 7 jours", value: num(data.businesses.active7), hint: "Au moins une visite sur 7 jours." },
              { label: "Actives 30 jours", value: num(data.businesses.active30) },
              { label: "Créées sur la période", value: num(data.businesses.created), delta: data.businesses.delta },
            ]}
          />

          <KpiSection
            title="Trafic"
            hint="Visiteurs uniques = sessions distinctes, sans compter chaque actualisation."
            columns={3}
            items={[
              { label: "Visiteurs uniques", value: num(data.traffic.uniqueVisitors), icon: Users, tone: "primary", delta: data.traffic.delta, hint: "Sessions distinctes sur la période." },
              { label: "Visites du site", value: num(data.traffic.siteVisits), hint: "Sessions ouvertes sur Saly Boutik." },
              { label: "Pages de boutique vues", value: num(data.traffic.pageViews), icon: Eye, hint: "Vues des vitrines publiées." },
              { label: "Visiteurs aujourd'hui", value: num(data.traffic.today) },
              { label: "Visiteurs 7 jours", value: num(data.traffic.last7) },
              { label: "Visiteurs 30 jours", value: num(data.traffic.last30) },
            ]}
          />

          <KpiSection
            title="Interactions"
            hint={`Taux d'interaction : ${data.interactions.rate}% des visiteurs ont cliqué au moins une fois.`}
            columns={4}
            items={[
              { label: "Clics WhatsApp", value: num(data.interactions.whatsapp), icon: MousePointerClick, tone: "primary" },
              { label: "Clics appel", value: num(data.interactions.phone) },
              { label: "Clics réseaux sociaux", value: num(data.interactions.social) },
              { label: "Produits consultés", value: num(data.interactions.productViews), icon: Eye },
              { label: "Commandes WhatsApp produit", value: num(data.interactions.productWhatsapp), icon: ShoppingBag },
              { label: "Scans QR Code", value: num(data.interactions.scans), icon: QrCode },
              { label: "Commandes initiées", value: num(data.interactions.orderClicks), hint: "Formulaire de commande ouvert." },
              { label: "Sessions ayant interagi", value: num(data.interactions.sessions) },
            ]}
          />

          <KpiSection
            title="Commandes et revenus"
            hint="Le chiffre d'affaires correspond uniquement aux paiements confirmés côté serveur."
            columns={4}
            items={[
              { label: "Commandes sur la période", value: num(data.orders.total), icon: ShoppingBag, tone: "primary", delta: data.orders.delta },
              { label: "Commandes confirmées", value: num(data.orders.confirmed), hint: "Paiement vérifié." },
              { label: "En attente de paiement", value: num(data.orders.pending) },
              { label: "Abandonnées", value: num(data.orders.abandoned), hint: `Sans paiement depuis plus de ${data.abandonHours} h.` },
              { label: "Valeur des commandes", value: formatFcfa(data.orders.value) },
              { label: "Commandes annulées", value: num(data.orders.cancelled) },
              { label: "CA encaissé", value: formatFcfa(data.payments.revenue), icon: Wallet, tone: "primary", delta: data.payments.delta },
              { label: "CA aujourd'hui", value: formatFcfa(data.payments.revenueToday) },
            ]}
          />

          <section className="mt-8">
            <h2 className="mb-3 font-display text-sm font-extrabold text-[#111]">Évolution sur la période</h2>
            <div className="grid gap-4 lg:grid-cols-2">
              <ChartCard title="Inscriptions" hint="Comptes créés chaque jour.">
                <TrendChart data={data.series} dataKey="signups" height={160} />
              </ChartCard>
              <ChartCard title="Visiteurs uniques" hint="Sessions distinctes par jour.">
                <TrendChart data={data.series} dataKey="visitors" height={160} color="#111111" />
              </ChartCard>
              <ChartCard title="Boutiques publiées" hint="Publications confirmées par jour.">
                <TrendChart data={data.series} dataKey="published" height={160} />
              </ChartCard>
              <ChartCard title="Commandes" hint="Commandes créées chaque jour.">
                <TrendChart data={data.series} dataKey="orders" height={160} color="#111111" />
              </ChartCard>
              <ChartCard title="Revenus encaissés" hint="Paiements confirmés, en FCFA." className="lg:col-span-2">
                <TrendChart data={data.series} dataKey="revenue" height={170} format={(value) => formatFcfa(value)} />
              </ChartCard>
            </div>
          </section>

          <section className="mt-8 grid gap-4 lg:grid-cols-2">
            <ChartCard title="Entonnoir d'inscription" hint="Du visiteur à la boutique publiée, avec les abandons à chaque étape.">
              <FunnelChart steps={data.funnels.signup} />
            </ChartCard>
            <ChartCard title="Entonnoir de paiement" hint="De la consultation des forfaits à la boutique publiée.">
              <FunnelChart steps={data.funnels.payment} />
            </ChartCard>
          </section>

          <section className="mt-8 grid gap-4 lg:grid-cols-2">
            <ChartCard title="Boutiques les plus visitées" hint="Vues de vitrine sur la période.">
              <BarList items={data.traffic.topBusinesses} empty="Aucune visite de boutique sur cette période." />
            </ChartCard>
            <ChartCard title="Sources de trafic" hint="Provenance des visites du site.">
              <BarList items={data.traffic.sources} empty="Aucune visite enregistrée sur cette période." />
            </ChartCard>
            <ChartCard title="Appareils" hint="Répartition mobile et ordinateur.">
              <BarList items={data.traffic.devices} empty="Aucun appareil mesuré sur cette période." />
            </ChartCard>
            <ChartCard title="Clics par destination" hint="Ce que les visiteurs ouvrent depuis les boutiques.">
              <BarList items={data.interactions.byTarget} empty="Aucun clic enregistré sur cette période." />
            </ChartCard>
          </section>
        </>
      )}
    </>
  );
}

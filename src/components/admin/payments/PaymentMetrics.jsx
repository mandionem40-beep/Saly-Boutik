import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, MousePointerClick } from "lucide-react";
import KpiSection from "@/components/admin/KpiSection";
import ChartCard from "@/components/admin/ChartCard";
import BarList from "@/components/admin/BarList";
import PeriodFilter from "@/components/admin/PeriodFilter";
import TrendChart from "@/components/admin/TrendChart";
import { useAdminPeriod } from "@/lib/admin-range";
import { getPaymentMetrics } from "@/lib/payment-metrics-fns";
import { formatFcfa } from "@/lib/format";

const number = (value) => Number(value || 0).toLocaleString("fr-FR");

export default function PaymentMetrics() {
  const period = useAdminPeriod("30d");
  const fetchMetrics = useServerFn(getPaymentMetrics);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchMetrics({ data: { from: period.params.from, to: period.params.to } })
      .then((result) => active && setData(result))
      .catch(() => active && setData(null))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [period.params.from, period.params.to]);

  const totals = data?.totals;
  const kpis = totals
    ? [
        { label: "Clics « Payer »", value: number(totals.clicks), hint: "Tentatives de paiement enregistrées", icon: MousePointerClick, tone: "primary" },
        { label: "Clients ayant entamé", value: number(totals.clients), hint: "Personnes distinctes sur la période" },
        { label: "Paiements confirmés", value: number(totals.confirmed), hint: `Taux de conversion ${totals.conversionRate}%` },
        { label: "Paiements échoués", value: number(totals.failed), hint: `Taux d'échec ${totals.failureRate}%` },
        { label: "En attente", value: number(totals.pending), hint: "Lien ouvert, paiement non terminé" },
        { label: "Montant encaissé", value: formatFcfa(totals.revenue), hint: `Panier moyen ${formatFcfa(totals.averageBasket)}` },
      ]
    : [];

  return (
    <section className="mt-6">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-sm font-extrabold text-[#111]">Performance des paiements</h2>
          <p className="mt-0.5 text-[11.5px] text-muted-foreground">
            Du clic sur « Payer » à l'encaissement : clics, clients, échecs et moyens qui convertissent.
          </p>
        </div>
      </div>

      <PeriodFilter period={period} className="mb-4" />

      {loading ? (
        <div className="flex justify-center rounded-xl border border-[#E5E7EB] bg-white py-14 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : !totals || totals.clicks === 0 ? (
        <div className="rounded-xl border border-dashed border-[#E5E7EB] bg-white px-4 py-10 text-center">
          <p className="text-[13px] font-semibold text-[#111]">Aucun paiement sur cette période</p>
          <p className="mt-1 text-[11.5px] text-muted-foreground">Chaque clic sur « Payer » apparaîtra ici avec son résultat.</p>
        </div>
      ) : (
        <>
          <KpiSection columns={3} items={kpis} />

          <div className="mt-4 grid gap-3 lg:grid-cols-2">
            <ChartCard title="Moyen de paiement qui convertit le plus" hint="Montant encaissé par moyen renseigné par le fournisseur à la confirmation.">
              {data.bestMethod && (
                <p className="mb-2 inline-flex rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-bold text-[#166534]">
                  Meilleur moyen : {data.bestMethod.label} · {data.bestMethod.share}%
                </p>
              )}
              <BarList
                items={data.byMethod.map((row) => ({
                  key: row.label,
                  label: `${row.label} · ${row.count} confirmé${row.count > 1 ? "s" : ""} · ${row.share}%`,
                  value: row.amount,
                }))}
                format={formatFcfa}
                empty="Aucun paiement confirmé sur cette période."
              />
            </ChartCard>

            <ChartCard title="Échecs les plus fréquents" hint="Message renvoyé par le fournisseur, du plus courant au plus rare.">
              <BarList items={data.failures} empty="Aucun échec sur cette période." />
            </ChartCard>

            <ChartCard title="Tentatives de paiement par jour" hint="Chaque clic sur « Payer » compte une tentative.">
              <TrendChart data={data.byDay} dataKey="attempts" height={160} />
            </ChartCard>

            <ChartCard title="Par fournisseur et environnement" hint="Tentatives et paiements confirmés, test comme production.">
              <BarList
                items={data.byProvider.map((row) => ({
                  key: row.key,
                  label: `${row.label} · ${row.confirmed}/${row.attempts} confirmés`,
                  value: row.attempts,
                }))}
                empty="Aucune tentative sur cette période."
              />
            </ChartCard>
          </div>
        </>
      )}
    </section>
  );
}

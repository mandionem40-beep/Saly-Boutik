import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Eye, MousePointerClick, ShoppingBag, TrendingDown, Wallet } from "lucide-react";
import StatCard from "@/components/admin/StatCard";
import { formatDate, formatFcfa } from "@/lib/format";

function Rows({ rows, empty }) {
  if (!rows.length) {
    return <p className="mt-3 text-[13px] text-muted-foreground">{empty}</p>;
  }
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full min-w-[420px] text-left text-[12.5px]">
        <thead>
          <tr className="text-[10.5px] uppercase tracking-wide text-muted-foreground">
            <th className="pb-2 font-semibold">Source</th>
            <th className="pb-2 text-right font-semibold">Visites</th>
            <th className="pb-2 text-right font-semibold">Commandes</th>
            <th className="pb-2 text-right font-semibold">Abandons</th>
            <th className="pb-2 text-right font-semibold">CA</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F5F5F5]">
          {rows.map((row) => (
            <tr key={row.key}>
              <td className="py-2 font-semibold text-[#111]">{row.label}</td>
              <td className="py-2 text-right">{row.visits}</td>
              <td className="py-2 text-right text-[#166534]">{row.converted}</td>
              <td className="py-2 text-right text-[#92400E]">{row.abandoned}</td>
              <td className="py-2 text-right">{row.revenue ? formatFcfa(row.revenue) : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function SiteTraffic({ stats }) {
  const t = stats.totals;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Visites" value={t.visits} icon={Eye} tone="primary" hint="Sessions sur le site" />
        <StatCard label="Commandes commencées" value={t.reached} icon={MousePointerClick} hint="Ont ouvert le formulaire" />
        <StatCard label="Commandes" value={t.converted} icon={ShoppingBag} hint={`${t.conversionRate} % des visites`} />
        <StatCard label="Abandons" value={t.abandoned} icon={TrendingDown} hint={`${t.abandonmentRate} % des commandes commencées`} />
        <StatCard label="Chiffre d'affaires" value={formatFcfa(t.revenue)} icon={Wallet} />
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
        <p className="font-display text-sm font-bold text-[#111]">Visites et commandes par jour</p>
        <div className="mt-3 h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats.byDay} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F2F4" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="visits" name="Visites" fill="#111111" radius={[3, 3, 0, 0]} />
              <Bar dataKey="converted" name="Commandes" fill="#E5242A" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
          <p className="font-display text-sm font-bold text-[#111]">Par provenance</p>
          <Rows rows={stats.bySource} empty="Aucune visite sur cette période." />
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
          <p className="font-display text-sm font-bold text-[#111]">Par lien de campagne</p>
          <Rows rows={stats.byCampaign} empty="Aucune visite via un lien de campagne." />
        </div>
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
        <p className="font-display text-sm font-bold text-[#111]">Dernières visites</p>
        {stats.recent.length === 0 ? (
          <p className="mt-3 text-[13px] text-muted-foreground">Aucune visite enregistrée.</p>
        ) : (
          <ul className="mt-3 divide-y divide-[#F5F5F5]">
            {stats.recent.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-[12.5px]">
                <span className="min-w-0">
                  <span className="font-semibold text-[#111]">{v.source}</span>
                  {v.campaign && <span className="text-muted-foreground"> · {v.campaign}</span>}
                  <span className="block truncate text-[11px] text-muted-foreground">
                    {v.path} · {formatDate(v.at, true)}
                  </span>
                </span>
                <span
                  className={
                    v.converted
                      ? "rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[10.5px] font-bold text-[#166534]"
                      : v.reached
                        ? "rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[10.5px] font-bold text-[#92400E]"
                        : "rounded-full bg-[#F1F2F4] px-2 py-0.5 text-[10.5px] font-bold text-[#4A4A4A]"
                  }
                >
                  {v.converted ? "Commande" : v.reached ? "Abandon" : "Visite"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

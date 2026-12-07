import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Eye, Loader2, MousePointerClick, Package, QrCode, Users } from "lucide-react";
import { WhatsAppIcon } from "@/components/public/PlatformIcon";
import { useServerFn } from "@tanstack/react-start";
import StatCard from "@/components/admin/StatCard";
import EmptyState from "@/components/admin/EmptyState";
import { useAsync } from "@/lib/use-async";
import { RANGE_OPTIONS, rangeBounds } from "@/lib/analytics-stats";
import { getBusinessStats, getMerchantStats, getMyStats } from "@/lib/server-fns";
import StatsLock from "@/components/merchant/StatsLock";
import { cn } from "@/lib/utils";

const inputClass = "min-h-9 rounded-lg border border-[#E5E7EB] bg-white px-2 text-[12px] font-medium text-[#111] outline-none";

export default function BusinessStats({ businessId, token, mode = "admin" }) {
  const [range, setRange] = useState("30d");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const adminStats = useServerFn(getBusinessStats);
  const merchantStats = useServerFn(getMerchantStats);
  const spaceStats = useServerFn(getMyStats);

  const { data, loading } = useAsync(async () => {
    const { from, to } = rangeBounds(range, customFrom, customTo);
    const payload = { businessId, from: from.toISOString(), to: to.toISOString() };
    if (mode === "space") return spaceStats({ data: { from: payload.from, to: payload.to } });
    return mode === "merchant"
      ? merchantStats({ data: token ? { ...payload, token } : payload })
      : adminStats({ data: payload });
  }, [businessId, range, customFrom, customTo, mode, token]);

  const stats = data?.stats;
  const locked = data?.locked === true;
  const chartData = useMemo(() => (stats?.byDay || []).slice(-31), [stats]);
  const maxTarget = stats?.byTarget?.[0]?.count || 1;

  if (locked) return <StatsLock linkable={mode === "space"} />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1 rounded-lg border border-[#E5E7EB] bg-white p-1">
          {RANGE_OPTIONS.map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => setRange(option.key)}
              className={cn(
                "min-h-8 rounded-md px-2.5 text-[12px] font-semibold transition-colors",
                range === option.key ? "bg-[#111] text-white" : "text-[#4A4A4A] hover:text-[#111]"
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
        {range === "custom" && (
          <div className="flex items-center gap-1.5">
            <input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} className={inputClass} />
            <span className="text-[12px] text-muted-foreground">→</span>
            <input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} className={inputClass} />
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : !stats ? (
        <EmptyState title="Statistiques indisponibles" description="Vérifiez que ce commerce existe et que le lien d'accès est valide." />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Visites" value={stats.views} icon={Eye} tone="primary" />
            <StatCard label="Scans QR" value={stats.scans} icon={QrCode} />
            <StatCard
              label="Visiteurs uniques"
              value={stats.uniqueSessions || "—"}
              hint={stats.uniqueSessions ? "Sessions anonymes" : "Mesure indisponible"}
              icon={Users}
            />
            <StatCard label="Clics totaux" value={stats.clicks} icon={MousePointerClick} />
            <StatCard label="Clics WhatsApp" value={stats.whatsapp} icon={WhatsAppIcon} />
            <StatCard label="Clics téléphone" value={stats.phone} icon={MousePointerClick} />
            <StatCard label="Produits consultés" value={stats.productViews} icon={Package} />
            <StatCard label="Commandes WhatsApp" value={stats.productWhatsapp} icon={WhatsAppIcon} />
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
            <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
              <p className="font-display text-[13px] font-bold text-[#111]">Visites et clics par jour</p>
              <div className="mt-3 h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 4, right: 4, left: -22, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F2F4" />
                    <XAxis dataKey="label" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                    <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{ borderRadius: 10, border: "1px solid #E5E7EB", fontSize: 12 }}
                      formatter={(value, name) => [value, name === "views" ? "Visites" : "Clics"]}
                    />
                    <Bar dataKey="views" fill="#E5242A" radius={[4, 4, 0, 0]} maxBarSize={22} />
                    <Bar dataKey="clicks" fill="#111111" radius={[4, 4, 0, 0]} maxBarSize={22} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
              <p className="font-display text-[13px] font-bold text-[#111]">Clics par application</p>
              {stats.byTarget.length === 0 ? (
                <p className="mt-3 text-[12px] text-muted-foreground">Aucun clic sur cette période.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {stats.byTarget.slice(0, 8).map((row) => (
                    <li key={row.key}>
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="font-medium text-[#111]">{row.label}</span>
                        <span className="text-muted-foreground">{row.count}</span>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-[#F1F2F4]">
                        <div className="h-1.5 rounded-full bg-[#E5242A]" style={{ width: `${(row.count / maxTarget) * 100}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
            <p className="font-display text-[13px] font-bold text-[#111]">Produits les plus populaires</p>
            {stats.topProducts.length === 0 ? (
              <p className="mt-2 text-[12px] text-muted-foreground">
                Les consultations et commandes WhatsApp par produit apparaîtront ici.
              </p>
            ) : (
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-left text-[12px]">
                  <thead>
                    <tr className="text-[10px] uppercase tracking-wide text-muted-foreground">
                      <th className="py-1.5 pr-2 font-semibold">Produit</th>
                      <th className="px-2 py-1.5 font-semibold">Consultations</th>
                      <th className="py-1.5 pl-2 font-semibold">WhatsApp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F5F5F5]">
                    {stats.topProducts.map((p) => (
                      <tr key={p.id}>
                        <td className="max-w-[220px] truncate py-2 pr-2 font-medium text-[#111]">{p.name}</td>
                        <td className="px-2 py-2 text-muted-foreground">{p.views}</td>
                        <td className="py-2 pl-2 font-semibold text-[#128C7E]">{p.whatsapp}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Mesure anonyme : aucun visiteur n'est identifié. Les visites sont comptées une fois par session et les clics
            doublons sont ignorés. Données strictement limitées à ce commerce.
          </p>
        </>
      )}
    </div>
  );
}

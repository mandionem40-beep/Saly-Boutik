import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Eye, Loader2, MapPin, MousePointerClick, Package, Phone, QrCode, Share2 } from "lucide-react";
import { WhatsAppIcon } from "@/components/public/PlatformIcon";
import StatCard from "@/components/admin/StatCard";
import ActivityFeed from "@/components/merchant/ActivityFeed";
import { useAsync } from "@/lib/use-async";
import { RANGE_OPTIONS, rangeBounds } from "@/lib/analytics-stats";
import { getMyStats } from "@/lib/server-fns";
import { cn } from "@/lib/utils";
import StatsLock from "@/components/merchant/StatsLock";

const SOCIAL_TARGETS = ["instagram", "facebook", "tiktok", "snapchat", "youtube", "linkedin", "telegram"];

export default function HomeSummary() {
  const [range, setRange] = useState("7d");
  const fetchStats = useServerFn(getMyStats);

  const { data, loading } = useAsync(async () => {
    const { from, to } = rangeBounds(range);
    return fetchStats({ data: { from: from.toISOString(), to: to.toISOString() } });
  }, [range]);

  const stats = data?.stats;
  const chartData = useMemo(() => (stats?.byDay || []).slice(-14), [stats]);

  const targetCount = (key) => stats?.byTarget?.find((t) => t.key === key)?.count || 0;
  const socials = SOCIAL_TARGETS.reduce((total, key) => total + targetCount(key), 0);

  if (data?.locked) return <StatsLock />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1 rounded-lg border border-[#E5E7EB] bg-white p-1">
        {RANGE_OPTIONS.filter((option) => option.key !== "custom").map((option) => (
          <button
            key={option.key}
            type="button"
            onClick={() => setRange(option.key)}
            className={cn(
              "min-h-8 flex-1 rounded-md px-2 text-[11.5px] font-semibold transition-colors",
              range === option.key ? "bg-[#111] text-white" : "text-[#4A4A4A] hover:text-[#111]"
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-14 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Visites" value={stats?.views || 0} icon={Eye} tone="primary" />
            <StatCard label="Scans QR" value={stats?.scans || 0} icon={QrCode} />
            <StatCard label="Clics WhatsApp" value={stats?.whatsapp || 0} icon={WhatsAppIcon} />
            <StatCard label="Clics téléphone" value={stats?.phone || 0} icon={Phone} />
            <StatCard label="Réseaux sociaux" value={socials} icon={Share2} />
            <StatCard label="Localisation" value={targetCount("maps")} icon={MapPin} />
            <StatCard label="Produits consultés" value={stats?.productViews || 0} icon={Package} />
            <StatCard label="Commandes produit" value={stats?.productWhatsapp || 0} icon={MousePointerClick} />
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
            <p className="font-display text-[13px] font-bold text-[#111]">Visites et clics</p>
            <div className="mt-3 h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F2F4" />
                  <XAxis dataKey="label" tick={{ fontSize: 9 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                  <YAxis tick={{ fontSize: 9 }} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: 10, border: "1px solid #E5E7EB", fontSize: 12 }}
                    formatter={(value, name) => [value, name === "views" ? "Visites" : "Clics"]}
                  />
                  <Bar dataKey="views" fill="#E5242A" radius={[4, 4, 0, 0]} maxBarSize={20} />
                  <Bar dataKey="clicks" fill="#111111" radius={[4, 4, 0, 0]} maxBarSize={20} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div>
            <p className="mb-2 font-display text-[13px] font-bold text-[#111]">Activité de ma boutique</p>
            <ActivityFeed items={data?.recent || []} />
          </div>
        </>
      )}
    </div>
  );
}

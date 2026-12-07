import { useServerFn } from "@tanstack/react-start";
import { useAsync } from "@/lib/use-async";
import ActivityFeed from "@/components/merchant/ActivityFeed";
import { getMyStats } from "@/lib/server-fns";
import { rangeBounds } from "@/lib/analytics-stats";

/** Derniers événements réels de la boutique (30 derniers jours). */
export default function MerchantActivity() {
  const fetchStats = useServerFn(getMyStats);
  const { data, loading } = useAsync(async () => {
    const { from, to } = rangeBounds("30d");
    return fetchStats({ data: { from: from.toISOString(), to: to.toISOString() } });
  }, []);

  if (data?.locked) return null;

  return (
    <div>
      <p className="mb-2 font-display text-[13px] font-bold text-[#111]">Activité de ma boutique</p>
      {loading ? <div className="h-20 rounded-xl border border-[#E5E7EB] bg-white" /> : <ActivityFeed items={data?.recent || []} />}
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { useAsync } from "@/lib/use-async";
import { getMySpace } from "@/lib/server-fns";
import BusinessStats from "@/components/admin/BusinessStats";
import MerchantActivity from "@/components/merchant/MerchantActivity";

export const Route = createFileRoute("/_merchant/espace/statistiques")({
  ssr: false,
  head: () => ({ meta: [{ title: "Mes statistiques — Saly Boutik" }] }),
  component: MerchantStats,
});

function MerchantStats() {
  const fetchSpace = useServerFn(getMySpace);
  const { data, loading } = useAsync(() => fetchSpace(), []);

  if (loading || !data) {
    return (
      <div className="flex justify-center py-16 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-[18px] font-extrabold text-[#111]">Mes statistiques</h1>
        <p className="text-[12px] text-muted-foreground">Visites, scans du QR Code, clics et produits les plus consultés de votre page.</p>
      </div>

      <BusinessStats businessId={data.business.id} mode="space" />
      <MerchantActivity />
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { useAsync } from "@/lib/use-async";
import { getMySpace } from "@/lib/server-fns";
import PromotionsPanel from "@/components/admin/PromotionsPanel";
import PlanUsage from "@/components/merchant/PlanUsage";

export const Route = createFileRoute("/_merchant/espace/promotions")({
  ssr: false,
  head: () => ({ meta: [{ title: "Mes promotions — Saly Boutik" }] }),
  component: MerchantPromotions,
});

function MerchantPromotions() {
  const fetchSpace = useServerFn(getMySpace);
  const { data, loading, reload } = useAsync(() => fetchSpace(), []);

  if (loading || !data) {
    return (
      <div className="flex justify-center py-16 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  const { business, products, promotions, plan } = data;
  const active = promotions.filter((p) => p.is_active).length;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-[18px] font-extrabold text-[#111]">Mes promotions</h1>
        <p className="text-[12px] text-muted-foreground">
          Vos promotions actives s'affichent automatiquement sur votre page, puis disparaissent à leur date de fin.
        </p>
      </div>

      <PlanUsage label="promotions" used={promotions.length} max={plan.max_promotions} />

      <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
        <PromotionsPanel
          business={business}
          promotions={promotions}
          products={products}
          onChanged={reload}
          maxPromotions={plan.max_promotions}
        />
      </div>

      <p className="text-[10.5px] text-muted-foreground">
        {active} promotion{active > 1 ? "s" : ""} active{active > 1 ? "s" : ""} sur votre page publique.
      </p>
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { useAsync } from "@/lib/use-async";
import { getMySpace } from "@/lib/server-fns";
import MerchantProducts from "@/components/merchant/MerchantProducts";
import PlanUsage from "@/components/merchant/PlanUsage";
import { activityFor } from "@/lib/activity-config";

export const Route = createFileRoute("/_merchant/espace/produits")({
  ssr: false,
  head: () => ({ meta: [{ title: "Mes produits — Saly Boutik" }] }),
  component: ProductsPage,
});

function ProductsPage() {
  const fetchSpace = useServerFn(getMySpace);
  const { data, loading, reload } = useAsync(() => fetchSpace(), []);

  if (loading) {
    return (
      <div className="flex justify-center py-16 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 text-center">
        <p className="font-display text-[15px] font-extrabold text-[#111]">Ta boutique n'existe pas encore</p>
        <p className="mt-1 text-[12px] text-muted-foreground">Crée ta boutique en quelques minutes, puis ajoute tes produits.</p>
        <a href="/creer" className="mt-3 inline-flex min-h-10 items-center justify-center rounded-lg bg-[#E5242A] px-4 text-[12.5px] font-semibold text-white">
          Créer ma boutique
        </a>
      </div>
    );
  }

  const { business, products, plan } = data;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-[18px] font-extrabold text-[#111]">Mes produits</h1>
        <p className="text-[12px] text-muted-foreground">Ajoutez vos produits : ils apparaissent immédiatement sur votre page publique.</p>
      </div>

      <PlanUsage label="produits" used={products.length} max={plan.max_products} />

      <MerchantProducts
        businessId={business.id}
        products={products}
        plan={plan}
        categories={business.categories || []}
        activity={activityFor(business)}
        currency={business.currency}
        slug={business.slug}
        businessName={business.name}
        onChanged={reload}
      />
    </div>
  );
}

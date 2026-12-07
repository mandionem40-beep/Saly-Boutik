import { useServerFn } from "@tanstack/react-start";
import { Loader2, ShieldAlert } from "lucide-react";
import { getMerchantCatalog } from "@/lib/server-fns";
import { useAsync } from "@/lib/use-async";
import MerchantProducts from "./MerchantProducts";
import MerchantPromotions from "./MerchantPromotions";

// Espace produits ouvert par le lien privé du commerçant (statistiques + catalogue).
export default function MerchantCatalog({ businessId, token }) {
  const fetchCatalog = useServerFn(getMerchantCatalog);
  const { data, loading, reload } = useAsync(
    () => fetchCatalog({ data: { businessId, token } }),
    [businessId, token]
  );

  if (loading && !data) {
    return (
      <p className="mt-4 flex items-center gap-2 text-[12.5px] text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Chargement de votre catalogue…
      </p>
    );
  }

  if (!data) {
    return (
      <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#E5E7EB] bg-white p-4">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#991B1B]" />
        <p className="text-[12.5px] text-muted-foreground">
          Ce lien n'est plus valide. Demandez un nouveau lien à Saly Boutik pour gérer vos produits.
        </p>
      </div>
    );
  }

  const shared = {
    businessId,
    token,
    products: data.products,
    plan: data.plan,
    onChanged: reload,
  };

  return (
    <div className="mt-4 space-y-4">
      <MerchantProducts
        {...shared}
        slug={data.business.slug}
        businessName={data.business.name}
        categories={data.business.categories || []}
        activity={data.business.activity}
        currency={data.business.currency}
      />
      <MerchantPromotions
        businessId={businessId}
        token={token}
        promotions={data.promotions}
        products={data.products}
        plan={data.plan}
        currency={data.business.currency}
        onChanged={reload}
      />
    </div>
  );
}

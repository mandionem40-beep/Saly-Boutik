import { createFileRoute, Link } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import Logo from "@/components/site/Logo";
import BusinessStats from "@/components/admin/BusinessStats";
import MerchantCatalog from "@/components/merchant/MerchantCatalog";

export const Route = createFileRoute("/merchant-analytics")({
  ssr: false,
  validateSearch: (search) => ({
    b: search.b ? String(search.b) : undefined,
    t: search.t ? String(search.t) : undefined,
  }),
  head: () => ({ meta: [{ title: "Statistiques commerçant — Saly Boutik" }] }),
  component: MerchantAnalyticsPage,
});

function MerchantAnalyticsPage() {
  const { b, t } = Route.useSearch();

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      <header className="border-b border-[#EFEFEF] bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Logo to="" withSlogan />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F2F4] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#4A4A4A]">
            <Lock className="h-3 w-3" /> Accès commerçant
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        {!b || !t ? (
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 text-center">
            <p className="font-display text-sm font-extrabold text-[#111]">Lien d'accès incomplet</p>
            <p className="mt-1 text-[12.5px] text-muted-foreground">
              Utilisez le lien sécurisé fourni par Saly Boutik. Un simple lien public ne donne pas accès aux statistiques.
            </p>
            <Link to="/" className="mt-3 inline-flex text-[12px] font-bold text-[#E5242A]">
              Retour à Saly Boutik
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-4">
              <h1 className="font-display text-lg font-extrabold text-[#111]">Mes statistiques</h1>
              <p className="text-[12px] text-muted-foreground">
                Données privées de votre commerce. Ce lien est personnel : ne le partagez pas publiquement.
              </p>
            </div>
            <BusinessStats businessId={b} token={t} mode="merchant" />
            <MerchantCatalog businessId={b} token={t} />
          </>
        )}
      </main>
    </div>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, ChevronRight, ExternalLink, Loader2, LogOut, Store, Zap } from "lucide-react";
import { WhatsAppIcon } from "@/components/public/PlatformIcon";
import { useAsync } from "@/lib/use-async";
import { getMerchantSessionSpace } from "@/lib/merchant-space-fns";
import { buildPageUrl } from "@/lib/format";
import Logo from "@/components/site/Logo";
import BusinessStats from "@/components/admin/BusinessStats";
import MerchantCatalog from "@/components/merchant/MerchantCatalog";
import MerchantInfoForm from "@/components/merchant/MerchantInfoForm";

export const Route = createFileRoute("/merchant/espace")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Mon espace commerçant — Saly Boutik" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: MerchantSpacePage,
});

async function leaveSpace() {
  try {
    await fetch("/api/merchant/session", { method: "DELETE", credentials: "same-origin" });
  } catch {
    /* la session expirera d'elle-même */
  }
  window.location.replace("/");
}

function Avatar({ business, className, textClass }) {
  return business.logo ? (
    <img src={business.logo} alt="" className={className} />
  ) : (
    <span className={textClass}>{business.name?.slice(0, 1)?.toUpperCase()}</span>
  );
}

function MerchantSpacePage() {
  const fetchSpace = useServerFn(getMerchantSessionSpace);
  const { data: space, loading, reload } = useAsync(() => fetchSpace(), []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  if (!space) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F9FA] px-5 text-center">
        <div className="mb-6">
          <Logo to="/" />
        </div>
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FDECEC] text-[#E5242A]">
          <AlertTriangle className="h-5 w-5" />
        </span>
        <h1 className="mt-4 font-display text-xl font-extrabold text-[#111]">Session terminée ou lien révoqué</h1>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
          Votre accès n'est plus valide. Contactez Saly Boutik pour recevoir un nouveau lien personnel.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <a
            href="https://wa.me/221706744651"
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#25D366] px-4 text-sm font-semibold text-white"
          >
            <WhatsAppIcon className="h-4 w-4" /> Contacter Saly Boutik
          </a>
          <Link to="/" className="btn-glass inline-flex min-h-11 items-center rounded-full border border-[#E5E7EB] px-4 text-sm font-semibold text-[#111]">
            Retour au site
          </Link>
        </div>
      </div>
    );
  }

  const { business, products, promotions, plan } = space;
  const pageUrl = buildPageUrl(business.slug);

  return (
    <div className="min-h-screen bg-[#F7F8FA]">
      <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-4xl items-center gap-2 px-4 py-2.5">
          <span className="hidden lg:block">
            <Logo to="/" />
          </span>
          <span className="h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-[#F1F2F4] lg:hidden">
            <Avatar
              business={business}
              className="h-full w-full object-cover"
              textClass="flex h-full w-full items-center justify-center text-[12px] font-bold text-[#6B7280]"
            />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13.5px] font-bold text-[#111]">{business.name}</p>
            <p className="truncate text-[10.5px] text-muted-foreground">Espace commerçant Saly Boutik</p>
          </div>
          {pageUrl && (
            <a
              href={pageUrl}
              target="_blank"
              rel="noreferrer"
              className="btn-brand inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold text-white"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Voir ma vitrine</span>
            </a>
          )}
          <button
            type="button"
            onClick={leaveSpace}
            aria-label="Quitter mon espace"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7EB] text-[#111]"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl space-y-4 px-4 py-4">
        <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white">
          <div className="relative h-24 bg-[#FDECEC]">
            {business.cover_image && <img src={business.cover_image} alt="" className="h-full w-full object-cover" loading="lazy" />}
            <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-bold text-[#111]">
              <Store className="h-3 w-3 text-[#E5242A]" /> Vitrine Saly Boutik
            </span>
          </div>
          <div className="px-4 pb-4">
            <div className="-mt-8 flex items-end gap-3">
              <span className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-4 border-white bg-[#F1F2F4] shadow-sm">
                <Avatar
                  business={business}
                  className="h-full w-full object-cover"
                  textClass="flex h-full w-full items-center justify-center text-lg font-extrabold text-[#6B7280]"
                />
              </span>
              <div className="min-w-0 flex-1 pb-1">
                <p className="truncate font-display text-[16px] font-extrabold text-[#111]">{business.name}</p>
                <p className="truncate text-[11.5px] text-muted-foreground">
                  {business.city ? `${business.city} · ` : ""}Forfait {plan.name}
                </p>
              </div>
            </div>
            {business.tagline && <p className="mt-2 text-[12px] text-muted-foreground">{business.tagline}</p>}
          </div>
        </div>

        <MerchantInfoForm business={business} onSaved={reload} />

        <Link to="/merchant/espace/stories" className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <span className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDECEC] text-[#E5242A]">
              <Zap className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-[13px] font-bold text-[#111]">Stories & offres flash</span>
              <span className="block truncate text-[11.5px] text-muted-foreground">
                {plan.max_stories > 0 ? `Jusqu'à ${plan.max_stories} Stories actives sur votre vitrine` : "Non incluses dans votre forfait actuel"}
              </span>
            </span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
        </Link>

        <section>
          <h2 className="mb-2 font-display text-[15px] font-extrabold text-[#111]">Mes statistiques</h2>
          <BusinessStats businessId={business.id} mode="merchant" />
        </section>

        <section>
          <h2 className="mb-2 font-display text-[15px] font-extrabold text-[#111]">Mes produits et promotions</h2>
          <MerchantCatalog businessId={business.id} />
        </section>

        <p className="pb-6 text-[10.5px] leading-relaxed text-muted-foreground">
          {products.length} produit{products.length > 1 ? "s" : ""} · {promotions.length} promotion
          {promotions.length > 1 ? "s" : ""} · Forfait {plan.name} ({plan.max_products} produits et {plan.max_promotions} promotions
          inclus). Ce lien personnel est strictement réservé à votre commerce.
        </p>
      </main>
    </div>
  );
}

import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, CalendarClock, ExternalLink, Loader2, Package, QrCode, Rocket, Share2, Tag } from "lucide-react";
import { toast } from "sonner";
import { useAsync } from "@/lib/use-async";
import { getMySpace } from "@/lib/server-fns";
import { publishMyShopFree } from "@/lib/publish-fns";
import { buildPageUrl } from "@/lib/format";
import { MERCHANT_SHORTCUTS } from "@/lib/merchant-nav";
import { Image } from "@/components/ui/image";
import HomeSummary from "@/components/merchant/HomeSummary";
import PlanUsage from "@/components/merchant/PlanUsage";

export const Route = createFileRoute("/_merchant/espace/")({
  ssr: false,
  validateSearch: (search) => ({
    bienvenue: search?.bienvenue === "1" || search?.bienvenue === 1 ? "1" : undefined,
  }),
  head: () => ({ meta: [{ title: "Mon espace — Saly Boutik" }] }),
  component: MerchantHome,
});

const STATUS = {
  PUBLISHED: { label: "En ligne", tone: "bg-[#DCFCE7] text-[#166534]" },
  DRAFT: { label: "En configuration", tone: "bg-[#F1F2F4] text-[#111]" },
  INACTIVE: { label: "Suspendue", tone: "bg-[#FEE2E2] text-[#991B1B]" },
  SUSPENDED: { label: "Suspendue", tone: "bg-[#FEE2E2] text-[#991B1B]" },
};

const dateFr = (value) =>
  value ? new Date(value).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" }) : "—";

const greenLink =
  "inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#166534]/30 bg-white px-3 text-[12px] font-semibold text-[#166534]";

function MerchantHome() {
  const fetchSpace = useServerFn(getMySpace);
  const publishFree = useServerFn(publishMyShopFree);
  const navigate = useNavigate();
  const { bienvenue } = Route.useSearch();
  const { data, loading, reload } = useAsync(() => fetchSpace(), []);
  const [busy, setBusy] = useState(false);

  if (loading) {
    return (
      <div className="flex justify-center py-16 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  // Compte sans boutique : on propose la création au lieu d'un écran vide.
  if (!data) {
    return (
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FDECEC] text-[#E5242A]">
          <Rocket className="h-5 w-5" />
        </span>
        <p className="mt-3 font-display text-[16px] font-extrabold text-[#111]">Bienvenue sur Saly Boutik</p>
        <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">
          Tu n'as pas encore de boutique. Crée la tienne en quelques minutes : nom, activité, contacts. Elle est publiée
          gratuitement, puis tu ajoutes tes produits quand tu veux.
        </p>
        <Link
          to="/creer"
          className="btn-brand mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full px-4 text-[13px] font-bold text-white"
        >
          Créer ma boutique gratuitement
        </Link>
      </div>
    );
  }

  const { business, products, promotions, plan, validity } = data;
  const pageUrl = buildPageUrl(business.slug);
  const status = STATUS[business.status] || STATUS.DRAFT;
  const online = business.status === "PUBLISHED";

  const publish = async () => {
    setBusy(true);
    try {
      await publishFree();
      toast.success("Ta boutique est en ligne 🎉");
      await reload();
      navigate({ to: "/espace", search: { bienvenue: "1" } });
    } catch (err) {
      toast.error(err?.message || "Publication impossible pour le moment.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {online && (
        <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-4">
          <p className="font-display text-[14px] font-extrabold text-[#166534]">
            {bienvenue === "1" ? "Félicitations ! Ta boutique est en ligne 🎉" : "Ta boutique est en ligne"}
          </p>
          <p className="mt-0.5 text-[11.5px] text-[#166534]/80">{pageUrl}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={pageUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#166534] px-3 text-[12px] font-semibold text-white"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Voir ma boutique
            </a>
            <Link to="/espace/partager" className={greenLink}>
              <Share2 className="h-3.5 w-3.5" /> Partager
            </Link>
            <Link to="/espace/produits" className={greenLink}>
              <Package className="h-3.5 w-3.5" /> Ajouter un produit
            </Link>
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white">
        <div className="relative h-28 w-full bg-gradient-to-br from-[#FDECEC] to-[#F1F2F4] sm:h-32">
          {business.cover_image && <Image src={business.cover_image} alt="" fittingType="fill" className="h-full w-full object-cover" />}
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-bold text-[#111] shadow-sm">
            Saly Boutik
          </span>
        </div>

        <div className="px-4 pb-4">
          <div className="flex items-start gap-3 pt-3">
            <span className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-[#E5E7EB] bg-white">
              {business.logo ? (
                <Image src={business.logo} alt="" fittingType="fit" className="h-full w-full object-contain" />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-lg font-extrabold text-[#6B7280]">
                  {business.name?.slice(0, 1)?.toUpperCase()}
                </span>
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-[16px] font-extrabold leading-tight text-[#111]">{business.name}</p>
              <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${status.tone}`}>{status.label}</span>
            </div>
          </div>

          {business.tagline && <p className="mt-2 line-clamp-2 text-[12px] leading-snug text-muted-foreground">{business.tagline}</p>}

          <div className="mt-3 grid grid-cols-2 gap-2">
            <a
              href={pageUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-[#111] px-3 text-[12.5px] font-semibold text-white"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Voir ma page
            </a>
            <Link
              to="/espace/partager"
              className="btn-brand inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold text-white"
            >
              <Share2 className="h-3.5 w-3.5" /> Partager
            </Link>
            <Link
              to="/espace/parametres"
              className="btn-glass col-span-2 inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-[#E5E7EB] px-3 text-[12.5px] font-semibold text-[#111]"
            >
              Personnaliser
            </Link>
          </div>
        </div>
      </div>

      {!online && (
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FDECEC] text-[#E5242A]">
              <Rocket className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="font-display text-[14px] font-extrabold text-[#111]">Publier ma boutique gratuitement</p>
              <p className="mt-0.5 text-[11.5px] leading-snug text-muted-foreground">
                Jusqu'à {plan.max_products} produits et {plan.max_gallery} photos par produit, {validity?.days || 30} jours
                offerts. Aucun paiement n'est nécessaire pour être en ligne.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={publish}
            disabled={busy}
            className="btn-brand mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full px-4 text-[13px] font-bold text-white disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4" />}
            Publier ma boutique gratuitement
          </button>
        </div>
      )}

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-3">
        <p className="px-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Raccourcis</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {MERCHANT_SHORTCUTS.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex flex-col items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white py-3 text-[10.5px] font-semibold text-[#111]"
            >
              <Icon className="h-4 w-4 text-[#E5242A]" /> {label}
            </Link>
          ))}
        </div>
      </div>

      <Link
        to="/espace/promotions"
        className="group relative block overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#111111_0%,#E5242A_100%)] p-4 text-white shadow-[0_20px_40px_-28px_rgba(229,36,42,0.95)]"
      >
        <span className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-white/15 blur-2xl" />
        <div className="relative flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
            <Tag className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-[14px] font-extrabold leading-tight">Bannière de promotion</p>
            <p className="mt-1 text-[11.5px] leading-snug text-white/85">
              {promotions.length > 0
                ? `${promotions.length} bannière${promotions.length > 1 ? "s" : ""} sur ta page publique. Ajoute-en une autre quand tu veux.`
                : "Ajoute une bannière -20 %, un menu du jour ou une offre limitée, comme sur les pages de démonstration."}
            </p>
          </div>
          <ArrowRight className="mt-1 h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1" />
        </div>
      </Link>

      <PlanUsage label="produits" used={products.length} max={plan.max_products} />

      <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Mon forfait</p>
          <Link to="/espace/publier" className="text-[11px] font-semibold text-[#E5242A]">
            Voir les forfaits
          </Link>
        </div>
        <p className="mt-1 font-display text-[14px] font-extrabold text-[#111]">{plan.tier === "free" ? "Forfait gratuit" : plan.name}</p>
        <p className="mt-0.5 text-[11.5px] text-muted-foreground">
          {products.length}/{plan.max_products} produits · {plan.max_gallery} photos par produit
        </p>
        {validity ? (
          <div className="mt-2 flex items-start gap-1.5 text-[11.5px]">
            <CalendarClock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E5242A]" />
            <span className={validity.expired ? "font-semibold text-[#991B1B]" : "text-muted-foreground"}>
              {validity.expired
                ? validity.kind === "paid"
                  ? `Abonnement expiré le ${dateFr(validity.expires_at)} : boutique hors ligne jusqu'au renouvellement. Tes données sont conservées.`
                  : `Forfait gratuit expiré le ${dateFr(validity.expires_at)} : boutique hors ligne. Tes données sont conservées, choisis un forfait.`
                : `${validity.kind === "paid" ? "Payé jusqu'au" : "Période gratuite jusqu'au"} ${dateFr(validity.expires_at)} · ${validity.days_left} jour${validity.days_left > 1 ? "s" : ""} restant${validity.days_left > 1 ? "s" : ""}`}
            </span>
          </div>
        ) : null}
        <Link to="/espace/partager" className="mt-2 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#111]">
          <QrCode className="h-3.5 w-3.5" /> Mon QR Code et mon lien
        </Link>
      </div>

      <HomeSummary />

      <p className="pb-2 text-[10.5px] leading-relaxed text-muted-foreground">
        {promotions.length} promotion{promotions.length > 1 ? "s" : ""}
        {plan.max_promotions > 0
          ? ` sur ${plan.max_promotions} autorisée${plan.max_promotions > 1 ? "s" : ""}`
          : " (non incluse dans le forfait gratuit)"}
        .
      </p>
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, LogOut, ShieldCheck, User } from "lucide-react";
import { WhatsAppIcon } from "@/components/public/PlatformIcon";
import { useAsync } from "@/lib/use-async";
import { useAuth } from "@/lib/AuthContext";
import { getMySpace } from "@/lib/server-fns";
import PlanOverview from "@/components/merchant/PlanOverview";
import PlanCountdown from "@/components/merchant/PlanCountdown";
import CurrencySettings from "@/components/merchant/CurrencySettings";
import MetaPixelSettings from "@/components/merchant/MetaPixelSettings";
import DeliveryOfferSettings from "@/components/merchant/DeliveryOfferSettings";
import TrustBadgesSettings from "@/components/merchant/TrustBadgesSettings";

export const Route = createFileRoute("/_merchant/espace/parametres")({
  ssr: false,
  head: () => ({ meta: [{ title: "Paramètres — Saly Boutik" }] }),
  component: MerchantSettings,
});

function MerchantSettings() {
  const fetchSpace = useServerFn(getMySpace);
  const { data, loading, reload } = useAsync(() => fetchSpace(), []);
  const { user, logout } = useAuth();

  if (loading) {
    return (
      <div className="flex justify-center py-16 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  // Aucune boutique reliée à ce compte : un message clair, jamais un chargement sans fin.
  if (!data) {
    return (
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 text-center">
        <p className="font-display text-[15px] font-extrabold text-[#111]">Aucune boutique reliée à ce compte</p>
        <p className="mt-1 text-[12px] text-muted-foreground">
          Connectez-vous avec le compte du commerçant, ou créez votre boutique pour accéder aux paramètres.
        </p>
        <a href="/creer" className="btn-brand mt-3 inline-flex min-h-10 items-center justify-center rounded-full px-4 text-[12.5px] font-semibold text-white">
          Créer ma boutique
        </a>
      </div>
    );
  }

  const { business, plan } = data;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-[18px] font-extrabold text-[#111]">Paramètres</h1>
        <p className="text-[12px] text-muted-foreground">Mon forfait, la livraison offerte, mon pixel Meta, mon compte et mon accès.</p>
      </div>

      <PlanCountdown validity={data.validity} plan={plan} />

      <PlanOverview
        plan={plan}
        validity={data.validity}
        subscription={data.subscription}
        order={data.order}
        productsUsed={data.products?.length || 0}
      />

      <DeliveryOfferSettings business={business} onSaved={reload} />

      <TrustBadgesSettings business={business} onSaved={reload} />

      <CurrencySettings business={business} productsCount={data.products?.length || 0} onSaved={reload} />

      <MetaPixelSettings business={business} onSaved={reload} />

      <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
        <p className="font-display text-[13px] font-bold text-[#111]">Mon compte</p>
        <div className="mt-2 space-y-1.5 text-[12px]">
          <p className="flex items-center gap-2 text-[#111]">
            <User className="h-3.5 w-3.5 text-muted-foreground" /> {user?.email || business.owner_email}
          </p>
          <p className="flex items-center gap-2 text-[#111]">
            <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" /> Espace relié à {business.name}
          </p>
        </div>
        <p className="mt-2 text-[10.5px] leading-relaxed text-muted-foreground">
          Vous seul avez accès à ce commerce, à ses produits et à ses statistiques. Pour changer d'email de connexion,
          contactez Saly Boutik.
        </p>
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
        <p className="font-display text-[13px] font-bold text-[#111]">Besoin d'aide ?</p>
        <a
          href="https://wa.me/221706744651"
          target="_blank"
          rel="noreferrer"
          className="mt-2 inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#25D366] px-4 text-[12.5px] font-semibold text-white"
        >
          <WhatsAppIcon mono className="h-4 w-4 shrink-0" /> Contacter Saly Boutik
        </a>
      </div>

      <button
        type="button"
        onClick={() => logout()}
        className="btn-glass inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-[#E5E7EB] text-[13px] font-semibold text-[#111]"
      >
        <LogOut className="h-4 w-4" /> Se déconnecter
      </button>
    </div>
  );
}

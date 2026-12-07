import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { useAsync } from "@/lib/use-async";
import { getMySpace } from "@/lib/server-fns";
import { buildPageUrl } from "@/lib/format";
import SharePanel from "@/components/merchant/SharePanel";
import SubscriptionLock from "@/components/merchant/SubscriptionLock";
import PlanCountdown from "@/components/merchant/PlanCountdown";

export const Route = createFileRoute("/_merchant/espace/partager")({
  ssr: false,
  head: () => ({ meta: [{ title: "Partager ma boutique — Saly Boutik" }] }),
  component: MerchantShare,
});

function MerchantShare() {
  const fetchSpace = useServerFn(getMySpace);
  const { data, loading } = useAsync(() => fetchSpace(), []);

  if (loading || !data) {
    return (
      <div className="flex justify-center py-16 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  if (data.subscription?.blocked) {
    return (
      <div className="space-y-4">
        <div>
          <h1 className="font-display text-[18px] font-extrabold text-[#111]">Partager ma boutique</h1>
          <p className="text-[12px] text-muted-foreground">Le partage s'active dès que ton abonnement est validé.</p>
        </div>
        <SubscriptionLock subscription={data.subscription} variant="page" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-[18px] font-extrabold text-[#111]">Partager ma boutique</h1>
        <p className="text-[12px] text-muted-foreground">Diffusez votre lien, votre QR Code et votre visuel de story sur vos réseaux.</p>
      </div>

      <PlanCountdown validity={data.validity} plan={data.plan} />

      <SharePanel business={data.business} qr={data.qr} pageUrl={buildPageUrl(data.business.slug)} />
    </div>
  );
}

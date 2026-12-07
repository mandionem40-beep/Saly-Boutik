import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { useAsync } from "@/lib/use-async";
import { getMySpace } from "@/lib/server-fns";
import PageSettingsForm from "@/components/merchant/PageSettingsForm";
import HoursEditor from "@/components/merchant/HoursEditor";
import WhatsappSettings from "@/components/merchant/WhatsappSettings";

export const Route = createFileRoute("/_merchant/espace/ma-page")({
  ssr: false,
  head: () => ({ meta: [{ title: "Ma page — Saly Boutik" }] }),
  component: MerchantPage,
});

function MerchantPage() {
  const fetchSpace = useServerFn(getMySpace);
  const { data, loading, reload } = useAsync(() => fetchSpace(), []);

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
        <h1 className="font-display text-[18px] font-extrabold text-[#111]">Personnaliser ma page</h1>
        <p className="text-[12px] text-muted-foreground">Modifiez vos informations : les changements sont en ligne dès l'enregistrement.</p>
      </div>

      <HoursEditor business={data.business} onSaved={reload} />

      <WhatsappSettings business={data.business} onSaved={reload} />

      <PageSettingsForm business={data.business} onSaved={reload} />
    </div>
  );
}

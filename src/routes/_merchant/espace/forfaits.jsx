import { createFileRoute } from "@tanstack/react-router";
import PublishPlans from "@/components/merchant/PublishPlans";

export const Route = createFileRoute("/_merchant/espace/forfaits")({
  ssr: false,
  head: () => ({ meta: [{ title: "Mes forfaits — Saly Boutik" }] }),
  component: ForfaitsPage,
});

function ForfaitsPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-[18px] font-extrabold text-[#111]">Mon forfait et mon abonnement</h1>
        <p className="text-[12px] text-muted-foreground">
          Choisissez votre forfait : il s'active après confirmation réelle du paiement. Vos produits restent intacts.
        </p>
      </div>
      <PublishPlans />
    </div>
  );
}

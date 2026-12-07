import { createFileRoute } from "@tanstack/react-router";
import MyReviewsPanel from "@/components/merchant/MyReviewsPanel";

export const Route = createFileRoute("/_merchant/espace/avis")({
  ssr: false,
  head: () => ({ meta: [{ title: "Avis clients — Saly Boutik" }] }),
  component: ReviewsPage,
});

function ReviewsPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-[18px] font-extrabold text-[#111]">Avis clients</h1>
        <p className="text-[12px] text-muted-foreground">Validez, masquez ou supprimez les avis laissés sur votre boutique.</p>
      </div>
      <MyReviewsPanel />
    </div>
  );
}

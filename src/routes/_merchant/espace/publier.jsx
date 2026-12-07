import { createFileRoute } from "@tanstack/react-router";
import PublishPlans from "@/components/merchant/PublishPlans";

export const Route = createFileRoute("/_merchant/espace/publier")({
  ssr: false,
  validateSearch: (search) => ({
    offre: typeof search?.offre === "string" ? search.offre : undefined,
    paiement: typeof search?.paiement === "string" ? search.paiement : undefined,
  }),
  head: () => ({ meta: [{ title: "Publier ma page — Saly Boutik" }] }),
  component: PublishPage,
});

function PublishPage() {
  const { offre, paiement } = Route.useSearch();
  return <PublishPlans selectedSlug={offre} payment={paiement} />;
}

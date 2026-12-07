import { createFileRoute } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import AccountStep from "@/components/onboarding/AccountStep";
import OnboardingWizard from "@/components/onboarding/OnboardingWizard";

export const Route = createFileRoute("/creer")({
  ssr: false,
  validateSearch: (search) => ({ offre: typeof search?.offre === "string" ? search.offre : undefined }),
  head: () => ({
    meta: [
      { title: "Créer ma boutique — Saly Boutik" },
      {
        name: "description",
        content: "Crée ta boutique Saly Boutik en quelques étapes : commerce, images, couleurs, contacts, réseaux, produits et forfait.",
      },
    ],
  }),
  component: CreatePage,
});

function CreatePage() {
  const { isAuthenticated, isLoadingAuth } = useAuth();
  const { offre } = Route.useSearch();

  if (isLoadingAuth) {
    return (
      <div className="grid min-h-dvh place-items-center bg-[#FAFBFC]">
        <Loader2 className="h-6 w-6 animate-spin text-[#E5242A]" />
      </div>
    );
  }

  if (!isAuthenticated) return <AccountStep />;
  return <OnboardingWizard preselect={offre} />;
}

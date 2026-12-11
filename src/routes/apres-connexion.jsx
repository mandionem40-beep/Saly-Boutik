import { createFileRoute } from "@tanstack/react-router";
import AuthReturn from "@/components/auth/AuthReturn";

// Étape intermédiaire après une connexion Google ou un lien email : l'administrateur
// part directement dans son panneau, les autres retrouvent leur page d'origine.
export const Route = createFileRoute("/apres-connexion")({
  ssr: false,
  head: () => ({ meta: [{ title: "Connexion — Saly Boutik" }] }),
  component: AuthReturn,
});

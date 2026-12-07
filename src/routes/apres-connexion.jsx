import { useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { safeReturnTo } from "@/lib/authReturnTo";

// Étape intermédiaire après une connexion Google ou un lien email : l'administrateur
// part directement dans son panneau, les autres retrouvent leur page d'origine.
export const Route = createFileRoute("/apres-connexion")({
  ssr: false,
  head: () => ({ meta: [{ title: "Connexion — Saly Boutik" }] }),
  component: AfterSignIn,
});

function AfterSignIn() {
  const returnTo = safeReturnTo();

  useEffect(() => {
    let alive = true;
    (async () => {
      // Laisse le temps à Supabase de finaliser la session présente dans l'URL.
      await base44.supabase?.auth.getSession().catch(() => null);
      const me = await base44.auth.me().catch(() => null);
      if (!alive) return;
      const destination = me?.role === "admin" ? "/admin" : returnTo && returnTo !== "/" ? returnTo : "/espace";
      window.location.replace(destination);
    })();
    return () => {
      alive = false;
    };
  }, [returnTo]);

  return (
    <div className="flex min-h-screen items-center justify-center gap-2 text-sm text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      Connexion en cours…
    </div>
  );
}

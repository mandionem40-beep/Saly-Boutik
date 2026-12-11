import { useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { authStartedInApp, isStandaloneDisplay } from "@/lib/authReturnTo";

/**
 * Application installée : la connexion Google peut se terminer dans un onglet
 * Chrome séparé. La session étant partagée, l'application la détecte dès
 * qu'on revient dessus et ouvre l'espace, sans barre de navigateur.
 */
export default function AuthResume() {
  useEffect(() => {
    if (!isStandaloneDisplay()) return undefined;
    let done = false;
    const check = async () => {
      if (done || !authStartedInApp() || window.location.pathname.startsWith("/apres-connexion")) return;
      const { data } = (await base44.supabase?.auth.getSession().catch(() => null)) || {};
      if (data?.session && !done) {
        done = true;
        window.location.replace("/apres-connexion");
      }
    };
    const onVisible = () => document.visibilityState === "visible" && check();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", check);
    window.addEventListener("storage", check);
    const timer = setInterval(check, 2000);
    check();
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", check);
      window.removeEventListener("storage", check);
      clearInterval(timer);
    };
  }, []);
  return null;
}

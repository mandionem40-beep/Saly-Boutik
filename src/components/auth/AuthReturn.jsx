import { useEffect, useState } from "react";
import { CheckCircle2, X } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { BRAND } from "@/lib/brand";
import {
  authStartedInApp,
  clearAuthFromApp,
  isStandaloneDisplay,
  safeReturnTo,
  takeAuthReturn,
} from "@/lib/authReturnTo";

/**
 * Retour de connexion (Google ou lien e-mail). Affiché tout de suite, aussi bien
 * sur /apres-connexion que sur l'accueil si Supabase y renvoie : on ne voit
 * jamais la page d'accueil défiler avant d'arriver dans son espace.
 *
 * Application installée sur Android : Google s'ouvre dans un onglet Chrome
 * séparé (avec la barre du navigateur). Dans ce cas, la session est partagée
 * avec l'application : on invite à fermer l'onglet, et l'application ouvre
 * l'espace d'elle-même.
 */
export default function AuthReturn() {
  const [state, setState] = useState("loading"); // loading | in-tab | error

  useEffect(() => {
    let alive = true;
    (async () => {
      const fromQuery = safeReturnTo();
      const stored = takeAuthReturn(false);
      const returnTo = fromQuery !== "/" ? fromQuery : stored;
      // Laisse Supabase finaliser la session présente dans l'adresse (code Google).
      let session = null;
      for (let i = 0; i < 20 && !session; i += 1) {
        const { data } = (await base44.supabase?.auth.getSession().catch(() => null)) || {};
        session = data?.session || null;
        if (!session) await new Promise((r) => setTimeout(r, 150));
      }
      if (!alive) return;
      if (!session) {
        setState("error");
        return;
      }
      // Fenêtre Google ouverte par l'application installée : on la ferme, l'application reprend la session.
      if (authStartedInApp() && !isStandaloneDisplay() && !/iphone|ipad|ipod/i.test(navigator.userAgent)) {
        setState("in-tab");
        try {
          window.close();
        } catch {
          /* l'onglet ne peut pas se fermer seul : le bouton reste affiché */
        }
        return;
      }
      clearAuthFromApp();
      takeAuthReturn(true);
      const me = await base44.auth.me().catch(() => null);
      const destination = me?.role === "admin" ? "/admin" : returnTo && returnTo !== "/" ? returnTo : "/espace";
      window.location.replace(destination);
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (state === "in-tab") {
    return (
      <Screen>
        <CheckCircle2 className="h-12 w-12 text-[#16A34A]" />
        <p className="mt-3 font-display text-[18px] font-extrabold text-[#111]">Connexion réussie</p>
        <p className="mt-1 max-w-xs text-[13px] leading-relaxed text-[#4A4A4A]">
          Ferme cette fenêtre avec la croix <X className="inline h-3.5 w-3.5" /> : l'application Saly Boutik s'ouvre
          directement sur ton espace.
        </p>
        <button
          type="button"
          onClick={() => {
            clearAuthFromApp();
            window.location.replace("/apres-connexion");
          }}
          className="mt-5 text-[12px] font-semibold text-muted-foreground underline underline-offset-2"
        >
          Continuer plutôt dans le navigateur
        </button>
      </Screen>
    );
  }

  if (state === "error") {
    return (
      <Screen>
        <p className="font-display text-[16px] font-extrabold text-[#111]">La connexion n'a pas abouti</p>
        <a
          href="/login"
          className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-[#E5242A] px-5 text-[13px] font-bold text-white"
        >
          Réessayer
        </a>
      </Screen>
    );
  }

  return (
    <Screen>
      <img src={BRAND.icon} alt="" className="h-16 w-16 animate-pulse" />
      <p className="mt-4 text-[13px] font-semibold text-[#4A4A4A]">Connexion en cours…</p>
    </Screen>
  );
}

function Screen({ children }) {
  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-white px-6 text-center">
      {children}
    </div>
  );
}

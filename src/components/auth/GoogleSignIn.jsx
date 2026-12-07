import { useEffect, useRef, useState } from "react";
import { base44 } from "@/api/base44Client";
import { signInWithProvider } from "@/lib/authMfaFlow";

// Identifiant OAuth public du client Web « Saly Boutik » (pas un secret).
export const GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  "1020485358980-dq4vcndq3rs2jh0v7nj69jtl79a4eh27.apps.googleusercontent.com";

const GSI_SRC = "https://accounts.google.com/gsi/client";
// Bouton Google officiel (fenêtre au nom du site) : seulement quand l'adresse du
// site est bien autorisée dans le client Google (VITE_GOOGLE_GIS=1). Sinon, le
// parcours classique par la page Google, qui fonctionne partout.
const USE_GIS = import.meta.env.VITE_GOOGLE_GIS === "1";
let gsiPromise = null;

function loadGsi() {
  if (typeof window === "undefined") return Promise.reject(new Error("ssr"));
  if (window.google?.accounts?.id) return Promise.resolve(window.google);
  if (!gsiPromise) {
    gsiPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = GSI_SRC;
      script.async = true;
      script.defer = true;
      script.onload = () => (window.google?.accounts?.id ? resolve(window.google) : reject(new Error("gsi")));
      script.onerror = () => {
        gsiPromise = null;
        reject(new Error("gsi"));
      };
      document.head.appendChild(script);
    });
  }
  return gsiPromise;
}

async function makeNonce() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const raw = btoa(String.fromCharCode(...bytes)).replace(/[^a-zA-Z0-9]/g, "");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  const hashed = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return { raw, hashed };
}

/** Page d'arrivée après connexion (la page intermédiaire oriente admin / commerçant). */
function afterSignInUrl(returnTo) {
  if (returnTo && returnTo.startsWith("/apres-connexion")) return returnTo;
  return returnTo && returnTo !== "/" ? `/apres-connexion?returnTo=${encodeURIComponent(returnTo)}` : "/apres-connexion";
}

/**
 * Bouton officiel « Continuer avec Google » (Google Identity Services).
 * La fenêtre Google s'ouvre au nom du site (et non de l'adresse technique
 * Supabase) ; le jeton reçu ouvre ensuite la session Supabase.
 * Si le script Google ne charge pas, on garde l'ancien parcours par redirection.
 */
export default function GoogleSignIn({ returnTo, onError, onBusy, className = "", fallback }) {
  const holder = useRef(null);
  const [state, setState] = useState(USE_GIS ? "loading" : "fallback"); // loading | ready | fallback

  useEffect(() => {
    if (!USE_GIS) return undefined;
    let alive = true;
    let nonce = null;
    const timer = setTimeout(() => alive && setState((s) => (s === "loading" ? "fallback" : s)), 6000);

    (async () => {
      try {
        const [google, n] = await Promise.all([loadGsi(), makeNonce()]);
        if (!alive || !holder.current) return;
        nonce = n;
        google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          nonce: nonce.hashed,
          ux_mode: "popup",
          itp_support: true,
          context: "signin",
          callback: async (response) => {
            onBusy?.(true);
            try {
              const db = base44.supabase;
              if (!db) throw new Error("Connexion indisponible pour le moment.");
              const { error } = await db.auth.signInWithIdToken({
                provider: "google",
                token: response.credential,
                nonce: nonce.raw,
              });
              if (error) throw error;
              window.location.href = afterSignInUrl(returnTo);
            } catch (err) {
              onBusy?.(false);
              onError?.(err?.message || "Connexion avec Google impossible pour le moment");
            }
          },
        });
        const width = Math.min(400, Math.max(220, Math.round(holder.current.offsetWidth || 320)));
        google.accounts.id.renderButton(holder.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: "continue_with",
          shape: "pill",
          logo_alignment: "center",
          locale: "fr",
          width,
        });
        clearTimeout(timer);
        setState("ready");
      } catch {
        if (alive) setState("fallback");
      }
    })();

    return () => {
      alive = false;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [returnTo]);

  if (state === "fallback") {
    return (
      fallback || (
        <button
          type="button"
          onClick={() =>
            signInWithProvider("google", returnTo).catch((err) =>
              onError?.(err?.message || "Connexion avec Google impossible pour le moment")
            )
          }
          className={`inline-flex h-12 w-full items-center justify-center rounded-full border border-[#dadce0] bg-white text-sm font-medium text-[#1f1f1f] ${className}`}
        >
          Continuer avec Google
        </button>
      )
    );
  }

  const classic = () =>
    signInWithProvider("google", returnTo).catch((err) =>
      onError?.(err?.message || "Connexion avec Google impossible pour le moment")
    );

  return (
    <div className={`w-full ${className}`}>
      <div className="relative flex min-h-[44px] w-full justify-center">
        {state === "loading" && (
          <div className="absolute inset-0 animate-pulse rounded-full border border-[#dadce0] bg-[#f8f9fa]" />
        )}
        <div ref={holder} className="flex w-full justify-center" />
      </div>
      {state === "ready" && (
        <button
          type="button"
          onClick={classic}
          className="mx-auto mt-1.5 block text-[11px] font-medium text-muted-foreground underline-offset-2 hover:underline"
        >
          La fenêtre Google ne s'ouvre pas ? Continuer par la page Google
        </button>
      )}
    </div>
  );
}

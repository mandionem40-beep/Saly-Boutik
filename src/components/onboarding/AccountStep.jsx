import GoogleSignIn from "@/components/auth/GoogleSignIn";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Loader2, ShieldCheck } from "lucide-react";
import Logo from "@/components/site/Logo";
import { GoogleIcon } from "@/components/auth/GoogleIcon";
import { signInWithProvider } from "@/lib/authMfaFlow";

// Étape 1 : le compte. Email + mot de passe, ou Google.
export default function AccountStep() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const google = () => {
    setError("");
    setBusy(true);
    signInWithProvider("google", "/creer").catch((err) => {
      setError(err?.message || "La connexion Google a échoué. Réessaie.");
      setBusy(false);
    });
  };

  return (
    <div className="min-h-dvh bg-[#FAFBFC]">
      <header className="flex items-center justify-between px-4 py-4">
        <Logo to="/" />
        <Link to="/login" className="text-[12px] font-semibold text-[#111] hover:text-[#E5242A]">
          J'ai déjà un compte
        </Link>
      </header>

      <main className="mx-auto w-full max-w-md px-4 pb-12 pt-2">
        <p className="text-[11px] font-bold uppercase tracking-wide text-[#E5242A]">Étape 1 sur 8</p>
        <h1 className="mt-1 font-display text-[26px] font-extrabold leading-tight text-[#111]">
          Crée ton compte
        </h1>
        <p className="mt-1.5 text-[13px] leading-snug text-muted-foreground">
          Ton compte te permet de créer ta vitrine gratuitement, la modifier et la voir en aperçu. Rien n'est publié
          avant ton paiement.
        </p>

        <div className="mt-5 rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <Link
            to="/register"
            search={{ returnTo: "/creer" }}
            className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#E5242A] text-[14px] font-bold text-white transition-colors hover:bg-[#C81D23]"
          >
            Créer mon compte
          </Link>

          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#E5E7EB]" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white px-2 text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">
                ou
              </span>
            </div>
          </div>

          {busy ? (
            <div className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] text-[13px] font-semibold text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Connexion en cours…
            </div>
          ) : (
            <GoogleSignIn
              returnTo="/creer"
              onBusy={setBusy}
              onError={(message) => setError(message || "La connexion Google a échoué. Réessaie.")}
              fallback={
                <button
                  type="button"
                  onClick={google}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white text-[13.5px] font-semibold text-[#111]"
                >
                  <GoogleIcon className="h-4 w-4" />
                  Continuer avec Google
                </button>
              }
            />
          )}

          {error ? <p className="mt-3 text-[11.5px] font-medium text-[#E5242A]">{error}</p> : null}

          <p className="mt-4 flex items-start gap-1.5 text-[11px] leading-snug text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#16A34A]" />
            Ton numéro de téléphone pourra être ajouté plus tard pour la vérification et les notifications.
          </p>
        </div>
      </main>
    </div>
  );
}

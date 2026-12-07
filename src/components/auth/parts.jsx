import { Link } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GoogleIcon } from "./GoogleIcon";
import AppleIcon from "./AppleIcon";
import GoogleSignIn from "./GoogleSignIn";
import { signInWithProvider } from "@/lib/authMfaFlow";
import { returnToSearch } from "@/lib/authReturnTo";

// Small pieces the auth pages share.

export function AuthError({ children }) {
  if (!children) return null;
  return (
    <div role="alert" className="mb-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
      {children}
    </div>
  );
}

export function SubmitButton({ busy, busyLabel, children, ...props }) {
  return (
    <Button type="submit" className="h-12 w-full font-medium" disabled={busy} {...props}>
      {busy ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          {busyLabel}
        </>
      ) : (
        children
      )}
    </Button>
  );
}

export function GoogleButton({ returnTo, onError, compact = false }) {
  const legacy = (
    <Button
      type="button"
      variant="outline"
      className={`${compact ? "mb-3" : "mb-6"} h-12 w-full text-sm font-medium`}
      onClick={() =>
        signInWithProvider("google", returnTo).catch((err) =>
          onError(err.message || "Connexion avec Google impossible pour le moment")
        )
      }
    >
      <GoogleIcon className="mr-2 h-5 w-5" />
      Continuer avec Google
    </Button>
  );
  return (
    <GoogleSignIn
      returnTo={returnTo}
      onError={onError}
      className={compact ? "mb-3" : "mb-6"}
      fallback={legacy}
    />
  );
}

export function AppleButton({ returnTo, onError }) {
  return (
    <Button
      type="button"
      variant="outline"
      className="mb-6 h-12 w-full text-sm font-medium"
      onClick={() =>
        signInWithProvider("apple", returnTo).catch((err) =>
          onError(err.message || "Connexion avec Apple impossible pour le moment")
        )
      }
    >
      <AppleIcon className="mr-2 h-5 w-5" />
      Continuer avec Apple
    </Button>
  );
}

export function OrDivider() {
  return (
    <div className="relative mb-6">
      <div className="absolute inset-0 flex items-center">
        <div className="w-full border-t border-border" />
      </div>
      <div className="relative flex justify-center text-xs uppercase">
        <span className="bg-card px-3 text-muted-foreground">ou</span>
      </div>
    </div>
  );
}

// Rappel affiché quand un code ou un lien n'arrive pas : spams.
export function EmailHint() {
  return (
    <div className="mt-4 rounded-lg bg-muted p-3 text-center text-xs leading-relaxed text-muted-foreground">
      L'email est envoyé par <span className="font-medium text-foreground">Saly Boutik</span>. S'il n'apparaît pas
      d'ici quelques minutes, vérifie tes spams puis renvoie un code.
    </div>
  );
}

// A link between auth screens that carries the way back (?returnTo=) along.
export function AuthLink({ to, returnTo, className = "font-medium text-primary hover:underline", children }) {
  return (
    <Link to={to} search={returnToSearch(returnTo)} className={className}>
      {children}
    </Link>
  );
}

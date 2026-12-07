import { Link } from "@tanstack/react-router";
import { AlertTriangle, Loader2, Lock } from "lucide-react";
import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthError, SubmitButton } from "@/components/auth/parts";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// The /reset-password page. Le lien reçu par email (Supabase) ouvre une session
// temporaire de récupération : il suffit alors de choisir le nouveau mot de passe.
export function ResetPasswordPage() {
  const [ready, setReady] = useState(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    const db = base44.supabase;
    const { data: sub } = db.auth.onAuthStateChange((event, session) => {
      if (session && alive) setReady(true);
    });
    // Laisse le temps à Supabase d'échanger le code présent dans l'URL.
    const timer = setTimeout(async () => {
      const { data } = await db.auth.getSession();
      if (alive) setReady(!!data?.session);
    }, 1200);
    return () => {
      alive = false;
      clearTimeout(timer);
      sub?.subscription?.unsubscribe();
    };
  }, []);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("Les mots de passe ne correspondent pas");
      return;
    }
    setBusy(true);
    try {
      await base44.auth.resetPassword({ newPassword: password });
      window.location.href = "/apres-connexion";
    } catch (err) {
      setError(err.message || "Réinitialisation impossible. Demande un nouveau lien.");
      setBusy(false);
    }
  }

  if (ready === null) {
    return (
      <AuthLayout icon={Lock} title="Nouveau mot de passe" subtitle="Vérification du lien…">
        <div className="flex justify-center py-4">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </AuthLayout>
    );
  }

  if (!ready) {
    return (
      <AuthLayout
        icon={AlertTriangle}
        title="Lien invalide"
        subtitle="Ce lien de réinitialisation est incomplet ou expiré"
        footer={
          <Link to="/forgot-password" className="font-medium text-primary hover:underline">
            Demander un nouveau lien
          </Link>
        }
      >
        <p className="text-center text-sm text-foreground">
          Le lien utilisé semble incomplet ou expiré. Demande un nouvel email de réinitialisation.
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout icon={Lock} title="Nouveau mot de passe" subtitle="Choisis ton nouveau mot de passe">
      <AuthError>{error}</AuthError>
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="reset-password">Nouveau mot de passe</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="reset-password" type="password" autoComplete="new-password" autoFocus placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 pl-10" required />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="reset-confirm">Confirmer le mot de passe</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="reset-confirm" type="password" autoComplete="new-password" placeholder="••••••••" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="h-12 pl-10" required />
          </div>
        </div>
        <SubmitButton busy={busy} busyLabel="Enregistrement…">
          Enregistrer le mot de passe
        </SubmitButton>
      </form>
    </AuthLayout>
  );
}

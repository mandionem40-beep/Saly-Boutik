import { Lock, Mail, Phone, UserPlus } from "lucide-react";
import { isValidPhone } from "@/lib/format";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { trackPlatform } from "@/lib/platform-events";
import { base44 } from "@/api/base44Client";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthError, AuthLink, EmailHint, GoogleButton, OrDivider, SubmitButton } from "@/components/auth/parts";
import { useServerFn } from "@tanstack/react-start";
import { registerAccount } from "@/lib/auth-fns";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { safeReturnTo } from "@/lib/authReturnTo";

const isAlreadyVerified = (err) => /already (verified|registered|confirmed)|déjà un compte/i.test(err?.message ?? "");

/**
 * The /register page: inscription → code reçu par email → compte activé.
 * Si la confirmation par email est désactivée dans Supabase, la session est
 * ouverte immédiatement et l'étape du code est sautée.
 */
export function RegisterPage() {
  const returnTo = safeReturnTo();
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [step, setStep] = useState("form");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const createAccount = useServerFn(registerAccount);

  useEffect(() => {
    trackPlatform("signup_started", { source: "register" });
  }, []);

  const done = () => {
    trackPlatform("signup_completed", { source: "register" });
    window.location.href = returnTo !== "/" ? returnTo : "/creer";
  };

  async function register(e) {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("Les mots de passe ne correspondent pas");
      return;
    }
    if (!isValidPhone(phone)) {
      setError("Indique ton numéro de téléphone (WhatsApp de préférence)");
      return;
    }
    if (password.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caractères");
      return;
    }
    setBusy(true);
    try {
      // Compte créé côté serveur (déjà confirmé), puis connexion immédiate.
      await createAccount({ data: { email, password, phone } });
      await base44.auth.loginViaEmailPassword(email, password);
      done();
    } catch (err) {
      if (isAlreadyVerified(err)) setStep("already_verified");
      else setError(err.message || "Inscription impossible. Réessaie.");
    } finally {
      setBusy(false);
    }
  }

  async function verify(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await base44.auth.verifyOtp({ email, otpCode });
      done();
    } catch (err) {
      setError(err.message || "Code de vérification invalide");
      setBusy(false);
    }
  }

  async function resend() {
    setError("");
    try {
      await base44.auth.resendOtp(email);
      toast("Code envoyé", { description: "Consulte ta boîte mail pour le nouveau code." });
    } catch (err) {
      if (isAlreadyVerified(err)) setStep("already_verified");
      else setError(err.message || "Renvoi du code impossible");
    }
  }

  if (step === "already_verified") {
    return (
      <AuthLayout icon={UserPlus} title="Créer ton compte" subtitle="Inscris-toi pour commencer">
        <p className="mb-4 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{email}</span> a déjà un compte. Connecte-toi pour continuer.
        </p>
        <AuthLink to="/login" returnTo={returnTo} className="inline-flex h-12 w-full items-center justify-center rounded-md bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90">
          Se connecter
        </AuthLink>
      </AuthLayout>
    );
  }

  if (step === "otp") {
    return (
      <AuthLayout icon={UserPlus} title="Vérifie ton email" subtitle="Dernière étape pour activer ton compte">
        <form onSubmit={verify}>
          <p className="mb-4 text-sm text-muted-foreground">
            Nous avons envoyé un code à 6 chiffres à{" "}
            <span className="font-medium text-foreground">{email}</span>. Tu peux aussi cliquer sur le lien reçu dans
            l'email.
          </p>
          <AuthError>{error}</AuthError>
          <div className="mb-6 flex justify-center">
            <InputOTP maxLength={6} value={otpCode} onChange={setOtpCode} autoFocus autoComplete="one-time-code">
              <InputOTPGroup>
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <InputOTPSlot key={i} index={i} />
                ))}
              </InputOTPGroup>
            </InputOTP>
          </div>
          <SubmitButton busy={busy} busyLabel="Vérification…" disabled={busy || otpCode.length < 6}>
            Vérifier
          </SubmitButton>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            Code non reçu ?{" "}
            <button type="button" onClick={resend} className="font-medium text-primary hover:underline">
              Renvoyer
            </button>
          </p>
          <EmailHint />
        </form>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout icon={UserPlus} title="Créer ton compte" subtitle="Inscris-toi pour commencer">
      <GoogleButton
        returnTo={`/apres-connexion?returnTo=${encodeURIComponent(returnTo !== "/" ? returnTo : "/creer")}`}
        onError={setError}
      />
      <OrDivider />
      <AuthError>{error}</AuthError>
      <form onSubmit={register} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="register-email">Email</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="register-email" type="email" autoComplete="email" autoFocus placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 pl-10" disabled={busy} required />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="register-phone">Téléphone WhatsApp</Label>
          <div className="relative">
            <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="register-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="77 000 00 00" value={phone} onChange={(e) => setPhone(e.target.value)} className="h-12 pl-10" disabled={busy} required />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="register-password">Mot de passe</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="register-password" type="password" autoComplete="new-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 pl-10" disabled={busy} required />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="register-confirm">Confirmer le mot de passe</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="register-confirm" type="password" autoComplete="new-password" placeholder="••••••••" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="h-12 pl-10" disabled={busy} required />
          </div>
        </div>
        <SubmitButton busy={busy} busyLabel="Création…">
          Créer mon compte
        </SubmitButton>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Déjà un compte ?{" "}
        <AuthLink to="/login" returnTo={returnTo}>
          Se connecter
        </AuthLink>
      </p>
    </AuthLayout>
  );
}

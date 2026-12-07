import { base44 } from "@/api/base44Client";

// Connexion Supabase (email + mot de passe ou Google). La double
// authentification Base44 n'existe plus : aucune étape MFA n'est demandée.
export async function loginWithMfa(email, password) {
  return base44.auth.loginViaEmailPassword(email, password);
}

export async function continueMfa(_result, returnTo) {
  window.location.assign(returnTo || "/");
}

// provider: "google" | "facebook" | "apple" …
export async function loginWithSocial(provider, returnTo) {
  return base44.auth.loginWithProvider(provider, returnTo);
}

export function loginWithGoogle(returnTo) {
  return loginWithSocial("google", returnTo);
}

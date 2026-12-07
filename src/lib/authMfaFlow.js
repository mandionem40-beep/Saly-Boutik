import { base44 } from "@/api/base44Client";

// Version Supabase : pas de double authentification gérée ici. Les fonctions
// gardent la même forme pour que les pages existantes continuent de compiler.

export class MfaError extends Error {
  constructor(message, status, retryAfter) {
    super(message);
    this.status = status;
    this.retryAfter = retryAfter;
  }
  get mustSignInAgain() {
    return this.status === 401;
  }
}

const unavailable = () => {
  throw new MfaError("La double authentification n'est pas disponible.", 501);
};

export function mfaSession() {
  return {
    verify: unavailable,
    sendSignInCode: unavailable,
    setupAuthenticator: unavailable,
    confirmAuthenticator: unavailable,
    sendPhoneCode: unavailable,
    confirmPhone: unavailable,
    status: unavailable,
    sendProofCode: unavailable,
    removeMethod: unavailable,
    forgetDevices: unavailable,
  };
}

export function signInToManageMfa() {
  return unavailable();
}

export async function resumeMfa() {
  return null;
}

export async function loadSignInOptions() {
  return { auth_config: { mfa_policy: "off", enable_google_login: true, enable_username_password: true } };
}

export async function signInWithProvider(provider, returnTo) {
  return base44.auth.loginWithProvider(provider, returnTo);
}

export function finishSignIn(_accessToken, returnTo) {
  window.location.href = returnTo || "/";
}

import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL =
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "https://xkamzjcjpobbaibqcyqy.supabase.co";

let client = null;

/** Client Supabase serveur (clé secrète) : jamais exposé au navigateur. */
export function supabaseAdmin() {
  if (client) return client;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!key) throw Object.assign(new Error("Clé serveur Supabase manquante."), { status: 500 });
  client = createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

// Dernière activité d'un compte, enregistrée au plus une fois par heure.
const seen = new Map();
export async function touchLastSeen(email) {
  const key = String(email || "").toLowerCase();
  if (!key) return;
  const now = Date.now();
  if (now - (seen.get(key) || 0) < 3600000) return;
  seen.set(key, now);
  await supabaseAdmin()
    .from("app_users")
    .update({ last_seen_at: new Date(now).toISOString() })
    .eq("email", key)
    .then(
      () => null,
      () => null
    );
}

/** Dates de dernière connexion de tous les comptes (authentification Supabase). */
export async function authSignIns() {
  const map = new Map();
  const admin = supabaseAdmin();
  for (let page = 1; page <= 50; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) break;
    (data?.users || []).forEach((u) => {
      if (u.email) map.set(u.email.toLowerCase(), { last_sign_in_at: u.last_sign_in_at || null, provider: u.app_metadata?.provider || "" });
    });
    if ((data?.users || []).length < 1000) break;
  }
  return map;
}

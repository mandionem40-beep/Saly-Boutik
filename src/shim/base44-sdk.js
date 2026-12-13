// Remplaçant du SDK Base44 : la même API (entities, auth, integrations, users)
// mais branchée sur Supabase (base PostgreSQL, comptes, stockage).
// Les tables Supabase reprennent un pour un les entités Base44.
import { createClient as createSupabase } from "@supabase/supabase-js";
import { sendToCloudinary } from "@/lib/cloud-upload";
import { rememberAuthReturn } from "@/lib/authReturnTo";

const isBrowser = typeof window !== "undefined";

function env(name) {
  if (!isBrowser && typeof process !== "undefined" && process.env?.[name]) return process.env[name];
  return undefined;
}

// Valeurs publiques du projet Supabase Saly Boutik (adresse et clé publishable,
// faites pour être visibles dans le navigateur) : le site fonctionne même sans
// variables VITE_*. La clé secrète, elle, ne vient que de l'environnement serveur.
const DEFAULT_URL = "https://xkamzjcjpobbaibqcyqy.supabase.co";
const DEFAULT_PUBLISHABLE_KEY = "sb_publishable_zefa8FJ1u1r75OQmEO3GGA_SgHnWVrg";

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || env("SUPABASE_URL") || env("VITE_SUPABASE_URL") || DEFAULT_URL;
const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  env("SUPABASE_PUBLISHABLE_KEY") ||
  env("VITE_SUPABASE_PUBLISHABLE_KEY") ||
  DEFAULT_PUBLISHABLE_KEY;
const BUCKET = "uploads";

export const TABLES = {
  AnalyticsEvent: "analytics_event",
  AppInstall: "app_install",
  Business: "business",
  BusinessPageDraft: "business_page_draft",
  BusinessProduct: "business_product",
  BusinessPromotion: "business_promotion",
  BusinessReview: "business_review",
  BusinessStory: "business_story",
  BusinessUpdate: "business_update",
  CampaignLink: "campaign_link",
  ContactLog: "contact_log",
  Customer: "customer",
  MerchantAccessToken: "merchant_access_token",
  MerchantSession: "merchant_session",
  Offer: "offer",
  Order: "orders",
  Payment: "payment",
  PaymentProvider: "payment_provider",
  PaymentProviderLog: "payment_provider_log",
  PlatformEvent: "platform_event",
  PrintJob: "print_job",
  QrCode: "qr_code",
  Settings: "app_settings",
  SiteVisit: "site_visit",
  User: "app_users",
};

// ------------------------------------------------------------------ Erreurs

function sdkError(message, status = 400, extra = {}) {
  return Object.assign(new Error(message || "Erreur"), { status, ...extra });
}

function fromPg(error, fallbackStatus = 400) {
  if (!error) return null;
  const status = error.status || (error.code === "PGRST116" ? 404 : error.code === "42501" ? 403 : fallbackStatus);
  return sdkError(error.message, status, { code: error.code, details: error.details });
}

// ------------------------------------------------------- Requêtes « Mongo »

const quote = (v) => {
  if (v === null || v === undefined) return "null";
  const s = typeof v === "string" ? v : String(v);
  return /[,()."'\s:]/.test(s) ? `"${s.replace(/"/g, '\\"')}"` : s;
};

function condString(key, value) {
  if (value === null) return [`${key}.is.null`];
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const out = [];
    for (const [op, v] of Object.entries(value)) {
      if (op === "$in") out.push(`${key}.in.(${(v || []).map(quote).join(",")})`);
      else if (op === "$nin") out.push(`${key}.not.in.(${(v || []).map(quote).join(",")})`);
      else if (op === "$ne") out.push(v === null ? `${key}.not.is.null` : `${key}.neq.${quote(v)}`);
      else if (op === "$gt") out.push(`${key}.gt.${quote(v)}`);
      else if (op === "$gte") out.push(`${key}.gte.${quote(v)}`);
      else if (op === "$lt") out.push(`${key}.lt.${quote(v)}`);
      else if (op === "$lte") out.push(`${key}.lte.${quote(v)}`);
      else if (op === "$exists") out.push(v ? `${key}.not.is.null` : `${key}.is.null`);
      else if (op === "$regex") out.push(`${key}.ilike.${quote(`%${String(v).replace(/^\^|\$$/g, "")}%`)}`);
    }
    return out;
  }
  if (typeof value === "boolean") return [`${key}.is.${value}`];
  return [`${key}.eq.${quote(value)}`];
}

function orString(list) {
  return (list || [])
    .map((cond) => {
      const parts = Object.entries(cond || {}).flatMap(([k, v]) => condString(k, v));
      if (parts.length === 1) return parts[0];
      return `and(${parts.join(",")})`;
    })
    .filter(Boolean)
    .join(",");
}

function applyQuery(builder, query) {
  let q = builder;
  for (const [key, value] of Object.entries(query || {})) {
    if (value === undefined) continue;
    if (key === "$or") {
      const s = orString(value);
      if (s) q = q.or(s);
      continue;
    }
    if (key === "$and") {
      for (const sub of value || []) q = applyQuery(q, sub);
      continue;
    }
    if (value === null) {
      q = q.is(key, null);
    } else if (Array.isArray(value)) {
      q = q.contains(key, value);
    } else if (typeof value === "object" && !(value instanceof Date)) {
      for (const [op, v] of Object.entries(value)) {
        if (op === "$in") q = q.in(key, v || []);
        else if (op === "$nin") {
          if ((v || []).length) q = q.not(key, "in", `(${v.map(quote).join(",")})`);
        } else if (op === "$ne") {
          q = v === null ? q.not(key, "is", null) : q.or(`${key}.neq.${quote(v)},${key}.is.null`);
        } else if (op === "$gt") q = q.gt(key, v);
        else if (op === "$gte") q = q.gte(key, v);
        else if (op === "$lt") q = q.lt(key, v);
        else if (op === "$lte") q = q.lte(key, v);
        else if (op === "$exists") q = v ? q.not(key, "is", null) : q.is(key, null);
        else if (op === "$regex") q = q.ilike(key, `%${String(v).replace(/^\^|\$$/g, "")}%`);
        else if (op === "$contains" || op === "$all") q = q.contains(key, Array.isArray(v) ? v : [v]);
      }
    } else {
      q = q.eq(key, value instanceof Date ? value.toISOString() : value);
    }
  }
  return q;
}

function applySort(builder, sort) {
  if (!sort) return builder;
  const keys = Array.isArray(sort) ? sort : String(sort).split(",");
  let q = builder;
  for (const raw of keys) {
    const key = raw.trim();
    if (!key) continue;
    const desc = key.startsWith("-");
    q = q.order(desc ? key.slice(1) : key.replace(/^\+/, ""), { ascending: !desc, nullsFirst: false });
  }
  return q;
}

// list(sort, limit, skip) ou list({ sort, limit, skip })
function readOpts(args) {
  const [a, b, c] = args;
  if (a && typeof a === "object" && !Array.isArray(a)) return { sort: a.sort, limit: a.limit, skip: a.skip || 0 };
  return { sort: a, limit: b, skip: c || 0 };
}

const PAGE = 1000;
const MAX_ROWS = 10000;

function cleanPayload(data) {
  const out = {};
  for (const [k, v] of Object.entries(data || {})) {
    if (v === undefined) continue;
    if (["id", "created_date", "updated_date"].includes(k) && (v === null || v === "")) continue;
    out[k] = v instanceof Date ? v.toISOString() : v;
  }
  return out;
}

// Supprime une colonne inconnue de la table puis réessaie (les entités Base44
// acceptaient des champs libres).
async function withColumnRetry(payload, run) {
  let body = payload;
  for (let i = 0; i < 12; i += 1) {
    const result = await run(body);
    const err = result.error;
    const match = err && /Could not find the '([^']+)' column/i.exec(err.message || "");
    if (!match) return result;
    const strip = (row) => {
      const copy = { ...row };
      delete copy[match[1]];
      return copy;
    };
    body = Array.isArray(body) ? body.map(strip) : strip(body);
  }
  return run(body);
}

function entityApi(getDb, table, getActor) {
  const select = async (query, args) => {
    const db = getDb();
    const { sort, limit, skip } = readOpts(args);
    const wanted = limit ? Math.min(Number(limit), MAX_ROWS) : MAX_ROWS;
    const rows = [];
    let offset = Number(skip) || 0;
    while (rows.length < wanted) {
      const size = Math.min(PAGE, wanted - rows.length);
      let q = db.from(table).select("*");
      q = applyQuery(q, query);
      q = applySort(q, sort || (limit || skip ? "-created_date" : null));
      q = q.range(offset, offset + size - 1);
      const { data, error } = await q;
      if (error) throw fromPg(error);
      rows.push(...(data || []));
      if (!data || data.length < size) break;
      offset += size;
    }
    return rows;
  };

  return {
    list: (...args) => select({}, args),
    filter: (query, ...args) => select(query, args),
    async get(id) {
      const { data, error } = await getDb().from(table).select("*").eq("id", id).maybeSingle();
      if (error) throw fromPg(error);
      if (!data) throw sdkError("Introuvable", 404);
      return data;
    },
    async count(query = {}) {
      let q = getDb().from(table).select("id", { count: "exact", head: true });
      q = applyQuery(q, query);
      const { count, error } = await q;
      if (error) throw fromPg(error);
      return count || 0;
    },
    async create(data) {
      const actor = await getActor();
      const payload = cleanPayload(data);
      if (actor?.email && table !== "app_users" && payload.created_by === undefined) {
        payload.created_by = actor.email;
        payload.created_by_id = actor.id;
      }
      const { data: row, error } = await withColumnRetry(payload, (body) =>
        getDb().from(table).insert(body).select("*").single()
      );
      if (error) throw fromPg(error);
      return row;
    },
    async bulkCreate(list) {
      const actor = await getActor();
      const payload = (list || []).map((item) => {
        const row = cleanPayload(item);
        if (actor?.email && table !== "app_users" && row.created_by === undefined) {
          row.created_by = actor.email;
          row.created_by_id = actor.id;
        }
        return row;
      });
      if (!payload.length) return [];
      const { data, error } = await withColumnRetry(payload, (body) => getDb().from(table).insert(body).select("*"));
      if (error) throw fromPg(error);
      return data || [];
    },
    async update(id, data) {
      const payload = cleanPayload(data);
      delete payload.id;
      const { data: row, error } = await withColumnRetry(payload, (body) =>
        getDb().from(table).update(body).eq("id", id).select("*").maybeSingle()
      );
      if (error) throw fromPg(error);
      if (!row) throw sdkError("Introuvable", 404);
      return row;
    },
    async bulkUpdate(list) {
      const out = [];
      for (const item of list || []) {
        const { id, ...rest } = item || {};
        if (!id) continue;
        out.push(await this.update(id, rest));
      }
      return out;
    },
    async updateMany(query, update) {
      const set = update?.$set ? update.$set : update;
      let q = getDb().from(table).update(cleanPayload(set));
      q = applyQuery(q, query);
      const { data, error } = await q.select("id");
      if (error) throw fromPg(error);
      return { updated: (data || []).length };
    },
    async delete(id) {
      const { error } = await getDb().from(table).delete().eq("id", id);
      if (error) throw fromPg(error);
      return { success: true };
    },
    async deleteMany(query) {
      let q = getDb().from(table).delete();
      q = applyQuery(q, query || {});
      const { data, error } = await q.select("id");
      if (error) throw fromPg(error);
      return { deleted: (data || []).length };
    },
    subscribe() {
      return () => {};
    },
  };
}

function entitiesProxy(getDb, getActor) {
  const cache = {};
  return new Proxy(
    {},
    {
      get(_, name) {
        if (typeof name !== "string") return undefined;
        const table = TABLES[name];
        if (!table) return undefined;
        cache[name] ??= entityApi(getDb, table, getActor);
        return cache[name];
      },
    }
  );
}

// ------------------------------------------------------- Fichiers et emails

function safeName(name) {
  return String(name || "fichier")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .slice(-80);
}

// Envoi direct chez Cloudinary avec un ticket signé par le serveur (compte
// connecté, navigateur uniquement). Renvoie null si Cloudinary n'est pas actif.
async function uploadViaCloudinary(db, file) {
  if (!isBrowser) return null;
  try {
    const { data } = await db.auth.getSession();
    const token = data?.session?.access_token;
    if (!token) return null;
    const res = await fetch("/api/media/ticket", { method: "POST", headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return null;
    const ticket = await res.json();
    if (ticket?.provider !== "cloudinary" || !ticket.url) return null;
    try {
      return await sendToCloudinary(ticket, file);
    } catch (error) {
      // Refus définitif (format, taille) : on le signale tel quel.
      if (error?.cloud) throw error;
      console.warn("[cloudinary] envoi impossible, repli sur Supabase :", error?.message);
      return null;
    }
  } catch (error) {
    if (error?.cloud) throw error;
    console.warn("[cloudinary] indisponible, repli sur Supabase :", error?.message);
    return null;
  }
}

function integrations(getDb) {
  const upload = async ({ file }) => {
    if (!file) throw sdkError("Aucun fichier", 400);
    const viaCloudinary = await uploadViaCloudinary(getDb(), file);
    if (viaCloudinary) return { file_url: viaCloudinary };
    const path = `${new Date().toISOString().slice(0, 7)}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName(file.name)}`;
    const { error } = await getDb()
      .storage.from(BUCKET)
      .upload(path, file, { contentType: file.type || undefined, upsert: false, cacheControl: "31536000" });
    if (error) throw sdkError(error.message, error.statusCode ? Number(error.statusCode) : 400);
    const { data } = getDb().storage.from(BUCKET).getPublicUrl(path);
    return { file_url: data.publicUrl };
  };

  const sendEmail = async ({ to, subject, body, html, from_name }) => {
    const key = env("RESEND_API_KEY");
    const from = env("EMAIL_FROM");
    if (!key || !from) {
      console.warn("[email] RESEND_API_KEY ou EMAIL_FROM manquant : email non envoyé à", to);
      return { skipped: true };
    }
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: from_name ? `${from_name} <${from.replace(/^.*<|>$/g, "")}>` : from,
        to: Array.isArray(to) ? to : [to],
        subject,
        html: html || body || "",
      }),
    });
    if (!res.ok) throw sdkError(`Envoi d'email impossible (${res.status})`, res.status);
    return res.json();
  };

  return {
    Core: {
      UploadPublicFile: upload,
      UploadFile: upload,
      SendEmail: sendEmail,
      InvokeLLM: async () => {
        throw sdkError("IA non disponible dans cette version", 501);
      },
    },
  };
}

// ----------------------------------------------------------- Utilisateurs

async function profileFor(db, authUser) {
  if (!authUser) return null;
  let { data } = await db.from("app_users").select("*").eq("auth_id", authUser.id).maybeSingle();
  if (!data && authUser.email) {
    ({ data } = await db.from("app_users").select("*").ilike("email", authUser.email).maybeSingle());
  }
  const base = data || {
    id: authUser.id,
    email: authUser.email,
    full_name: authUser.user_metadata?.full_name || "",
    role: "user",
    created_date: authUser.created_at,
  };
  if (base.disabled) throw sdkError("Compte désactivé", 403);
  const meta = authUser.user_metadata || {};
  return {
    ...base,
    full_name: meta.display_name || base.full_name || meta.full_name || "",
    avatar_url: meta.avatar_custom || meta.avatar_url || meta.picture || "",
    auth_id: authUser.id,
    email: base.email || authUser.email,
  };
}

// ----------------------------------------------------------------- Client navigateur

let browserDb = null;
function browserSupabase() {
  if (!browserDb) {
    browserDb = createSupabase(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" },
    });
  }
  return browserDb;
}

function storageKey() {
  try {
    const ref = new URL(SUPABASE_URL).hostname.split(".")[0];
    return `sb-${ref}-auth-token`;
  } catch {
    return "";
  }
}

function storedSession() {
  if (!isBrowser) return null;
  try {
    const raw = window.localStorage.getItem(storageKey());
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.currentSession || parsed;
  } catch {
    return null;
  }
}

/** Jeton du visiteur connecté (envoyé aux fonctions serveur). */
export function getAccessToken() {
  if (isBrowser) browserSupabase();
  return storedSession()?.access_token || null;
}

function siteOrigin() {
  return isBrowser ? window.location.origin : import.meta.env.VITE_SITE_URL || "";
}

function browserAuth(db) {
  const me = async () => {
    const { data, error } = await db.auth.getUser();
    if (error || !data?.user) throw sdkError("Non connecté", 401);
    return profileFor(db, data.user);
  };
  return {
    me,
    hasToken: () => !!storedSession()?.access_token,
    isAuthenticated: async () => !!(await db.auth.getUser()).data?.user,
    setToken: () => {},
    async loginViaEmailPassword(email, password) {
      const { data, error } = await db.auth.signInWithPassword({ email: String(email).trim(), password });
      if (error) {
        const notConfirmed = /not confirmed/i.test(error.message);
        throw sdkError(
          notConfirmed ? "Adresse email non confirmée. Vérifiez votre boîte mail." : "Email ou mot de passe incorrect.",
          notConfirmed ? 403 : 401,
          { data: { extra_data: { reason: notConfirmed ? "email_not_verified" : "invalid_credentials" } } }
        );
      }
      return { access_token: data.session?.access_token, user: data.user };
    },
    async register({ email, password, full_name }) {
      const { data, error } = await db.auth.signUp({
        email: String(email).trim(),
        password,
        options: { data: { full_name: full_name || "" }, emailRedirectTo: `${siteOrigin()}/apres-connexion` },
      });
      if (error) throw sdkError(error.message, error.status || 400);
      return { access_token: data.session?.access_token || null, user: data.user, needs_verification: !data.session };
    },
    async verifyOtp({ email, otpCode }) {
      let result = await db.auth.verifyOtp({ email, token: String(otpCode).trim(), type: "signup" });
      if (result.error) result = await db.auth.verifyOtp({ email, token: String(otpCode).trim(), type: "email" });
      if (result.error) throw sdkError("Code invalide ou expiré.", 400);
      return { access_token: result.data.session?.access_token };
    },
    async resendOtp(email) {
      const { error } = await db.auth.resend({ type: "signup", email });
      if (error) throw sdkError(error.message, error.status || 400);
      return { ok: true };
    },
    async resetPasswordRequest(email) {
      const { error } = await db.auth.resetPasswordForEmail(String(email).trim(), {
        redirectTo: `${siteOrigin()}/reset-password`,
      });
      if (error) throw sdkError(error.message, error.status || 400);
      return { ok: true };
    },
    async resetPassword({ newPassword }) {
      const { error } = await db.auth.updateUser({ password: newPassword });
      if (error) throw sdkError(error.message, error.status || 400);
      return { ok: true };
    },
    async changePassword({ newPassword }) {
      const { error } = await db.auth.updateUser({ password: newPassword });
      if (error) throw sdkError(error.message, error.status || 400);
      return { ok: true };
    },
    async loginWithProvider(provider = "google", returnTo = "/") {
      // Sans ce contrôle, un fournisseur non activé dans Supabase affiche une
      // page d'erreur technique (JSON) au lieu d'un message clair.
      const label = provider === "apple" ? "Apple" : provider === "google" ? "Google" : provider;
      try {
        const response = await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY } });
        if (response.ok) {
          const settings = await response.json();
          if (settings?.external && settings.external[provider] !== true) {
            throw sdkError(
              `La connexion avec ${label} n'est pas encore activée. Utilise ton email et ton mot de passe.`,
              503
            );
          }
        }
      } catch (err) {
        if (err?.status === 503) throw err;
        /* réseau indisponible : on tente quand même la redirection */
      }
      // Adresse de retour fixe et sans paramètre (acceptée par Supabase) ; la
      // destination finale est gardée sur le téléphone.
      let target = returnTo || "/";
      try {
        const u = new URL(target, siteOrigin());
        if (u.pathname.replace(/\/+$/, "") === "/apres-connexion") target = u.searchParams.get("returnTo") || "/";
      } catch {
        target = "/";
      }
      rememberAuthReturn(target);
      const back = new URL("/apres-connexion", siteOrigin());
      // Application installée (Android, ordinateur) : Google s'ouvre dans une
      // fenêtre à part. L'application ne quitte jamais son adresse, donc la barre
      // de navigation du navigateur n'apparaît pas ; la session (partagée) est
      // reprise dès la fermeture de la fenêtre. Sur iPhone, le stockage n'est
      // pas partagé : on garde la redirection classique.
      const standalone =
        isBrowser &&
        (window.matchMedia?.("(display-mode: standalone)").matches === true || window.navigator.standalone === true);
      const ios = isBrowser && /iphone|ipad|ipod/i.test(window.navigator.userAgent || "");
      if (standalone && !ios) {
        const { data, error } = await db.auth.signInWithOAuth({
          provider,
          options: { redirectTo: back.toString(), skipBrowserRedirect: true },
        });
        if (error) throw sdkError(error.message, 400);
        const popup = data?.url ? window.open(data.url, "salyboutik-google", "popup,width=480,height=680") : null;
        if (popup) return;
        if (data?.url) {
          window.location.assign(data.url);
          return;
        }
      }
      const { error } = await db.auth.signInWithOAuth({ provider, options: { redirectTo: back.toString() } });
      if (error) throw sdkError(error.message, 400);
    },
    async logout(redirectUrl) {
      await db.auth.signOut().catch(() => {});
      if (isBrowser) window.location.href = redirectUrl || "/";
    },
    redirectToLogin(returnUrl) {
      if (!isBrowser) return;
      const url = new URL("/login", window.location.origin);
      if (returnUrl) url.searchParams.set("returnTo", returnUrl);
      window.location.href = url.toString();
    },
    async updateMe(data) {
      const patch = {};
      if (data?.full_name !== undefined) {
        patch.full_name = String(data.full_name || "").trim();
        patch.display_name = patch.full_name;
      }
      // Photo choisie par l'utilisateur : prioritaire sur celle de Google.
      if (data?.avatar_url !== undefined) patch.avatar_custom = String(data.avatar_url || "");
      if (Object.keys(patch).length) {
        const { error } = await db.auth.updateUser({ data: patch });
        if (error) throw sdkError(error.message, 400);
        if (patch.full_name !== undefined) {
          const { data: sessionData } = await db.auth.getUser();
          const authId = sessionData?.user?.id;
          // Nom aussi enregistré dans la fiche utilisateur (autorisé pour l'admin).
          if (authId) await db.from("app_users").update({ full_name: patch.full_name }).eq("auth_id", authId).then(() => {}, () => {});
        }
      }
      return me();
    },
  };
}

export function createClient() {
  const db = browserSupabase();
  let actor;
  const getActor = async () => {
    if (actor !== undefined) return actor;
    actor = null;
    try {
      const { data } = await db.auth.getUser();
      if (data?.user) actor = { id: data.user.id, email: data.user.email };
    } catch {
      actor = null;
    }
    return actor;
  };
  db.auth.onAuthStateChange(() => {
    actor = undefined;
  });
  return {
    entities: entitiesProxy(() => db, getActor),
    auth: browserAuth(db),
    integrations: integrations(() => db),
    supabase: db,
  };
}

// ------------------------------------------------------------------ Serveur

let serviceDb = null;
function serviceSupabase() {
  if (!serviceDb) {
    const key = env("SUPABASE_SERVICE_ROLE_KEY") || env("SUPABASE_SECRET_KEY");
    if (!key) throw sdkError("SUPABASE_SERVICE_ROLE_KEY manquant dans les variables d'environnement", 500);
    serviceDb = createSupabase(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return serviceDb;
}

function bearer(request) {
  const header = request?.headers?.get?.("authorization") || "";
  const match = /^Bearer\s+(.+)$/i.exec(header);
  return match ? match[1].trim() : "";
}

export function createClientFromRequest(request) {
  const token = bearer(request);
  let userDb = null;
  const getUserDb = () => {
    if (!userDb) {
      userDb = createSupabase(SUPABASE_URL, SUPABASE_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: token ? { headers: { Authorization: `Bearer ${token}` } } : {},
      });
    }
    return userDb;
  };

  let mePromise = null;
  const me = () => {
    mePromise ??= (async () => {
      if (!token) throw sdkError("Non connecté", 401);
      const admin = serviceSupabase();
      const { data, error } = await admin.auth.getUser(token);
      if (error || !data?.user) throw sdkError("Session invalide", 401);
      return profileFor(admin, data.user);
    })();
    return mePromise;
  };
  const getActor = async () => {
    try {
      const user = await me();
      return { id: user.id, email: user.email };
    } catch {
      return null;
    }
  };

  const serviceRole = {
    entities: entitiesProxy(serviceSupabase, async () => null),
    integrations: integrations(serviceSupabase),
    supabase: null,
    aiGateway: {
      connection() {
        throw sdkError("IA non disponible dans cette version", 501);
      },
    },
  };
  Object.defineProperty(serviceRole, "supabase", { get: serviceSupabase });

  return {
    entities: entitiesProxy(getUserDb, getActor),
    integrations: integrations(getUserDb),
    asServiceRole: serviceRole,
    auth: {
      me,
      hasToken: () => !!token,
      isAuthenticated: async () => !!(await me().catch(() => null)),
    },
    users: {
      async inviteUser(email, role = "user") {
        const admin = serviceSupabase();
        const clean = String(email).trim().toLowerCase();
        const site = env("VITE_SITE_URL") || env("SITE_URL") || import.meta.env.VITE_SITE_URL || "";
        const { error } = await admin.auth.admin.inviteUserByEmail(clean, {
          redirectTo: site ? `${site.replace(/\/$/, "")}/reset-password` : undefined,
        });
        if (error && !/already/i.test(error.message)) throw sdkError(error.message, error.status || 400);
        await admin.from("app_users").upsert({ email: clean, role }, { onConflict: "email", ignoreDuplicates: true });
        return { ok: true };
      },
    },
  };
}

export default { createClient, createClientFromRequest, getAccessToken };

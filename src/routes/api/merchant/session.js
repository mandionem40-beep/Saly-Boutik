import { createFileRoute } from "@tanstack/react-router";
import {
  MERCHANT_COOKIE,
  SESSION_DAYS,
  isExpired,
  merchantSessionBusiness,
  randomToken,
  readCookie,
  rows,
  sessionCookie,
  sha256,
} from "@/lib/merchant-token.server";

// Ouverture d'une session commerçant à partir du lien personnel.
// Le token n'est jamais renvoyé au client : il est échangé contre un cookie
// HttpOnly dont seule l'empreinte est stockée en base.

const ATTEMPTS = new Map();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 12;

function tooManyAttempts(key) {
  const now = Date.now();
  const entry = ATTEMPTS.get(key);
  if (!entry || now - entry.start > WINDOW_MS) {
    ATTEMPTS.set(key, { start: now, count: 1 });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_ATTEMPTS;
}

export const Route = createFileRoute("/api/merchant/session")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        const ip =
          request.headers.get("x-real-ip") ||
          request.headers.get("cf-connecting-ip") ||
          request.headers.get("x-forwarded-for") ||
          "unknown";
        if (tooManyAttempts(ip)) {
          return Response.json({ error: "Trop de tentatives. Réessayez plus tard." }, { status: 429 });
        }

        const body = await request.json().catch(() => ({}));
        const token = String(body?.token || "").trim();
        if (!token || token.length < 20) {
          return Response.json({ error: "Lien d'accès invalide." }, { status: 400 });
        }

        const base44 = context.getBase44();
        const access = rows(
          await base44.asServiceRole.entities.MerchantAccessToken.filter({ token_hash: await sha256(token) }, { limit: 1 })
        )[0];

        if (!access) return Response.json({ error: "Ce lien d'accès n'existe pas ou a été remplacé." }, { status: 404 });
        if (access.status === "SUSPENDED") {
          return Response.json({ error: "L'accès de ce commerce est temporairement suspendu." }, { status: 403 });
        }
        if (access.status !== "ACTIVE" || isExpired(access.expires_at)) {
          return Response.json({ error: "Ce lien d'accès a expiré ou a été révoqué." }, { status: 403 });
        }

        const business = await base44.asServiceRole.entities.Business.get(access.business_id).catch(() => null);
        if (!business) return Response.json({ error: "Commerce introuvable." }, { status: 404 });
        if (business.status === "SUSPENDED" || business.page_status === "SUSPENDED") {
          return Response.json({ error: "L'accès de ce commerce est suspendu." }, { status: 403 });
        }

        const secret = randomToken(32);
        const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400 * 1000).toISOString();

        await base44.asServiceRole.entities.MerchantSession.create({
          business_id: business.id,
          token_id: access.id,
          session_hash: await sha256(secret),
          expires_at: expiresAt,
          last_seen_at: new Date().toISOString(),
          revoked: false,
        });

        await base44.asServiceRole.entities.MerchantAccessToken.update(access.id, {
          last_used_at: new Date().toISOString(),
          uses: (Number(access.uses) || 0) + 1,
        });

        return Response.json(
          { ok: true, business: { name: business.name, slug: business.slug } },
          { headers: { "Set-Cookie": sessionCookie(secret), "Cache-Control": "no-store" } }
        );
      },

      // Même vérification que celle utilisée par les fonctions serveur de l'espace.
      GET: async ({ context }) => {
        const business = await merchantSessionBusiness(context.getBase44());
        if (!business) return Response.json({ authenticated: false });
        return Response.json({
          authenticated: true,
          business: { id: business.id, name: business.name, slug: business.slug },
        });
      },

      DELETE: async ({ request, context }) => {
        const secret = readCookie(request, MERCHANT_COOKIE);
        if (secret) {
          const base44 = context.getBase44();
          const session = rows(
            await base44.asServiceRole.entities.MerchantSession.filter({ session_hash: await sha256(secret) }, { limit: 1 })
          )[0];
          if (session) await base44.asServiceRole.entities.MerchantSession.delete(session.id);
        }
        return Response.json({ ok: true }, { headers: { "Set-Cookie": sessionCookie("") } });
      },
    },
  },
});

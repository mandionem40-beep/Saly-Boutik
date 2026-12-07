import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { TOKEN_DAYS, isExpired, randomToken, requestOrigin, rows, sha256 } from "@/lib/merchant-token.server";

const businessIdSchema = z.object({ businessId: z.string().trim().min(1).max(60) });

function assertAdmin(context) {
  if (context.user.role !== "admin") {
    throw Object.assign(new Error("Accès réservé à l'administrateur"), { status: 403 });
  }
}

async function latestAccess(base44, businessId) {
  return (
    rows(
      await base44.asServiceRole.entities.MerchantAccessToken.filter(
        { business_id: businessId },
        { sort: "-created_date", limit: 1 }
      )
    )[0] || null
  );
}

function stateOf(access) {
  if (!access) return { status: "NONE", created_date: null, expires_at: null, last_used_at: null, uses: 0 };
  const status = access.status === "ACTIVE" && isExpired(access.expires_at) ? "EXPIRED" : access.status;
  return {
    status,
    created_date: access.created_date,
    expires_at: access.expires_at || null,
    last_used_at: access.last_used_at || null,
    uses: Number(access.uses) || 0,
  };
}

async function clearSessions(base44, businessId) {
  await base44.asServiceRole.entities.MerchantSession.deleteMany({ business_id: businessId });
}

// État du lien d'accès (sans jamais renvoyer le secret).
export const getMerchantAccessState = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(businessIdSchema)
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const base44 = context.getBase44();
    return stateOf(await latestAccess(base44, data.businessId));
  });

// Génère un nouveau lien personnel : l'ancien est invalidé immédiatement.
export const generateMerchantAccessLink = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(businessIdSchema)
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const base44 = context.getBase44();

    const business = await base44.asServiceRole.entities.Business.get(data.businessId).catch(() => null);
    if (!business) throw Object.assign(new Error("Commerce introuvable"), { status: 404 });

    const previous = rows(
      await base44.asServiceRole.entities.MerchantAccessToken.filter(
        { business_id: business.id },
        { limit: 50 }
      )
    );
    const now = new Date().toISOString();
    await Promise.all(
      previous
        .filter((t) => t.status !== "REVOKED")
        .map((t) =>
          base44.asServiceRole.entities.MerchantAccessToken.update(t.id, { status: "REVOKED", revoked_at: now })
        )
    );
    await clearSessions(base44, business.id);

    const secret = randomToken(32);
    const expiresAt = new Date(Date.now() + TOKEN_DAYS * 86400 * 1000).toISOString();
    const access = await base44.asServiceRole.entities.MerchantAccessToken.create({
      business_id: business.id,
      business_name: business.name,
      token_hash: await sha256(secret),
      status: "ACTIVE",
      expires_at: expiresAt,
      uses: 0,
      created_by: context.user.email,
    });

    const origin = requestOrigin();
    return {
      url: `${origin}/merchant/access/${secret}`,
      expires_at: expiresAt,
      state: stateOf(access),
    };
  });

export const revokeMerchantAccess = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(businessIdSchema)
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const base44 = context.getBase44();
    const previous = rows(
      await base44.asServiceRole.entities.MerchantAccessToken.filter(
        { business_id: data.businessId },
        { limit: 50 }
      )
    );
    const now = new Date().toISOString();
    await Promise.all(
      previous
        .filter((t) => t.status !== "REVOKED")
        .map((t) =>
          base44.asServiceRole.entities.MerchantAccessToken.update(t.id, { status: "REVOKED", revoked_at: now })
        )
    );
    await clearSessions(base44, data.businessId);
    return stateOf(await latestAccess(base44, data.businessId));
  });

export const suspendMerchantAccess = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(businessIdSchema)
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const base44 = context.getBase44();
    const access = await latestAccess(base44, data.businessId);
    if (!access) throw Object.assign(new Error("Aucun lien à suspendre"), { status: 404 });
    await base44.asServiceRole.entities.MerchantAccessToken.update(access.id, { status: "SUSPENDED" });
    await clearSessions(base44, data.businessId);
    return stateOf(await latestAccess(base44, data.businessId));
  });

export const resumeMerchantAccess = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(businessIdSchema)
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const base44 = context.getBase44();
    const access = await latestAccess(base44, data.businessId);
    if (!access) throw Object.assign(new Error("Aucun lien à réactiver"), { status: 404 });
    if (isExpired(access.expires_at)) {
      throw Object.assign(new Error("Ce lien a expiré : générez un nouveau lien."), { status: 400 });
    }
    await base44.asServiceRole.entities.MerchantAccessToken.update(access.id, { status: "ACTIVE" });
    return stateOf(await latestAccess(base44, data.businessId));
  });

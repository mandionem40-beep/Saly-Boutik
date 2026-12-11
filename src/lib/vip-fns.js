// Accès offert (VIP) : l'administrateur dispense un compte ou une boutique de
// toute facturation. Le droit est posé sur le compte (il suit la personne, même
// avant la création de sa boutique) et sur la boutique (c'est lui que lit le
// calcul du forfait). Seul l'administrateur peut l'accorder ou le retirer.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const rows = (result) => (Array.isArray(result) ? result : result?.items || []);

function assertAdmin(context) {
  if (context.user?.role !== "admin") {
    throw Object.assign(new Error("Accès réservé à l'administrateur"), { status: 403 });
  }
}

/** Le compte de cet e-mail a-t-il reçu l'accès offert ? (utilisé à la création de boutique) */
export async function accountIsVip(base44, email) {
  const clean = String(email || "")
    .trim()
    .toLowerCase();
  if (!clean) return false;
  const user = rows(await base44.asServiceRole.entities.User.filter({ email: clean }, { limit: 1 }).catch(() => []))[0];
  return user?.vip_access === true;
}

export const setVipAccess = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      email: z.string().max(200).optional(),
      businessId: z.string().max(80).optional(),
      enabled: z.boolean(),
      note: z.string().max(300).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const base44 = context.getBase44();
    const enabled = data.enabled === true;
    const note = String(data.note || "").trim();

    let business = data.businessId
      ? await base44.asServiceRole.entities.Business.get(data.businessId).catch(() => null)
      : null;
    const email = String(data.email || business?.owner_email || "")
      .trim()
      .toLowerCase();
    if (!business && email) {
      business =
        rows(
          await base44.asServiceRole.entities.Business.filter(
            { owner_email: email },
            { sort: "-created_date", limit: 1 },
          ),
        )[0] || null;
    }
    const user = email
      ? rows(await base44.asServiceRole.entities.User.filter({ email }, { limit: 1 }).catch(() => []))[0]
      : null;
    if (!business && !user) throw Object.assign(new Error("Compte ou boutique introuvable."), { status: 404 });

    const patch = { vip_access: enabled, vip_note: enabled ? note : "" };
    if (user) await base44.asServiceRole.entities.User.update(user.id, patch);
    if (business) {
      await base44.asServiceRole.entities.Business.update(business.id, {
        ...patch,
        vip_since: enabled ? business.vip_since || new Date().toISOString() : null,
        updated_by: context.user.email,
      });
    }
    return { ok: true, vip: enabled, business_id: business?.id || "", user_id: user?.id || "" };
  });

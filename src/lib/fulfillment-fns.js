import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { fulfillOrder } from "@/lib/order-fulfillment.server";

// Création (ou récupération) automatique de la vitrine d'une commande.
// Idempotent : le bouton admin peut être cliqué plusieurs fois sans doublon.
export const createBusinessForOrder = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ orderId: z.string().trim().min(1).max(60) }))
  .handler(async ({ data, context }) => {
    if (context.user.role !== "admin") {
      throw Object.assign(new Error("Accès réservé à l'administrateur"), { status: 403 });
    }
    const base44 = context.getBase44();
    const order = await base44.asServiceRole.entities.Order.get(data.orderId).catch(() => null);
    if (!order) throw Object.assign(new Error("Commande introuvable"), { status: 404 });

    const result = await fulfillOrder(base44, order);

    // Le lien n'est renvoyé qu'à la création : un secret existant reste géré par
    // le panneau d'accès de la fiche commerce (révocation / renouvellement).
    return {
      ok: true,
      created: result.created,
      businessId: result.business.id,
      slug: result.business.slug,
      accessLink: result.accessLink || "",
    };
  });

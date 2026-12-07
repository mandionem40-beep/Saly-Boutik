import { trackPlatformEvent } from "@/lib/admin-fns";
import { sessionKey } from "@/lib/track";

const seen = new Set();

/**
 * Enregistre une étape réelle du parcours (inscription, forfait, paiement).
 * Un même événement n'est envoyé qu'une fois par session côté navigateur.
 */
export function trackPlatform(eventType, props = {}) {
  if (typeof window === "undefined") return;
  const signature = `${eventType}|${props.businessId || ""}|${props.meta || ""}`;
  if (seen.has(signature)) return;
  seen.add(signature);
  trackPlatformEvent({
    data: {
      eventType,
      sessionKey: sessionKey(),
      businessId: props.businessId || undefined,
      source: props.source || undefined,
      path: props.path || window.location.pathname,
      meta: props.meta || undefined,
    },
  }).catch(() => {});
}

import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";
import { markSiteVisitStep, trackSiteVisit } from "@/lib/server-fns";
import { sessionKey } from "@/lib/track";
import { trackPlatform } from "@/lib/platform-events";

const REF_KEY = "salyqr_ref";
let orderStarted = false;

function storedRef() {
  try {
    return window.localStorage.getItem(REF_KEY) || "";
  } catch {
    return "";
  }
}

/**
 * Suivi du trafic du site Saly Boutik : une visite par session, avec la source
 * (lien de campagne, QR Code, réseau social ou accès direct) et l'étape
 * atteinte dans la commande.
 */
export default function SiteTracker() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("ref");
    if (ref) {
      try {
        window.localStorage.setItem(REF_KEY, ref);
      } catch {
        /* stockage indisponible */
      }
    }

    const referrer =
      document.referrer && !document.referrer.startsWith(window.location.origin) ? document.referrer : "";
    const device = window.matchMedia("(max-width: 767px)").matches ? "mobile" : "desktop";

    trackSiteVisit({
      data: {
        sessionKey: sessionKey(),
        campaignCode: ref || storedRef() || undefined,
        path: window.location.pathname,
        referrer: referrer || undefined,
        device,
      },
    }).catch(() => {});

    trackPlatform("visitor_started", { source: ref || storedRef() || "direct" });
  }, []);

  useEffect(() => {
    if (orderStarted || !pathname.startsWith("/commander")) return;
    orderStarted = true;
    markSiteVisitStep({ data: { sessionKey: sessionKey(), step: "order_start" } }).catch(() => {});
  }, [pathname]);

  return null;
}

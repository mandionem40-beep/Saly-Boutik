import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { trackAppInstall } from "@/lib/install-fns";
import { deviceKey, installPlatform, isStandalone } from "@/lib/install-device";

/**
 * Enregistre une installation de l'application (ouverture depuis l'écran
 * d'accueil, ou installation acceptée dans le navigateur). Une seule fois
 * par appareil.
 */
export default function InstallTracker() {
  const track = useServerFn(trackAppInstall);

  useEffect(() => {
    const send = () => {
      try {
        if (window.localStorage.getItem("sb_install_sent")) return;
        const key = deviceKey();
        if (!key) return;
        window.localStorage.setItem("sb_install_sent", "1");
        track({
          data: { deviceKey: key, platform: installPlatform(), path: window.location.pathname },
        }).catch(() => window.localStorage.removeItem("sb_install_sent"));
      } catch {
        /* stockage indisponible : aucun envoi */
      }
    };

    if (isStandalone()) send();
    window.addEventListener("appinstalled", send);
    return () => window.removeEventListener("appinstalled", send);
  }, [track]);

  return null;
}

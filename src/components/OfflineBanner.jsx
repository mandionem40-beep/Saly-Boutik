import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

/** Bandeau discret quand le téléphone perd la connexion. */
export default function OfflineBanner() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  if (!offline) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-0 top-0 z-[100] flex items-center justify-center gap-2 bg-[#111] px-3 py-1.5 text-[12px] font-semibold text-white"
      style={{ paddingTop: "calc(env(safe-area-inset-top) + 6px)" }}
    >
      <WifiOff className="h-3.5 w-3.5" />
      Hors connexion · affichage des dernières données enregistrées
    </div>
  );
}

import { useEffect, useState } from "react";
import { useLocation, useMatches } from "@tanstack/react-router";
import { Download, X } from "lucide-react";
import InstallApp from "./InstallApp";
import { isStandalone } from "@/lib/install-device";

/**
 * Suggestion permanente d'installation sur l'écran d'accueil : visible pour
 * tous les visiteurs qui n'ont pas encore installé l'application. Fermée, elle
 * revient à la prochaine visite.
 */
export default function InstallPrompt() {
  const { pathname } = useLocation();
  const matches = useMatches();
  const [visible, setVisible] = useState(false);
  // Sur la page d'une boutique, c'est la boutique elle-même qui s'installe.
  const shopName = pathname.startsWith("/b/")
    ? matches.find((m) => String(m.routeId || "").startsWith("/b/"))?.loaderData?.business?.name || ""
    : "";
  const appName = shopName || "Saly Boutik";

  useEffect(() => {
    if (pathname.startsWith("/admin")) {
      setVisible(false);
      return;
    }
    if (isStandalone()) return;
    if (window.sessionStorage.getItem("sb_install_prompt_hidden")) return;
    setVisible(true);
  }, [pathname]);

  if (!visible || pathname.startsWith("/admin")) return null;

  const close = () => {
    try {
      window.sessionStorage.setItem("sb_install_prompt_hidden", "1");
    } catch {
      /* stockage indisponible */
    }
    setVisible(false);
  };

  return (
    <div className="fixed bottom-[72px] right-3 z-50 w-[min(300px,calc(100vw-24px))] lg:bottom-5">
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-3 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.35)]">
        <div className="flex items-start gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FDECEC] text-[#E5242A]">
            <Download className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12.5px] font-extrabold text-[#111]">Installe {appName}</p>
            <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
              {shopName
                ? "Retrouve la boutique en un tap, comme une vraie application."
                : "Ta boutique en un tap, depuis l'écran d'accueil de ton téléphone."}
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Fermer la suggestion d'installation"
            className="-mr-1 -mt-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-[#F4F5F7]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="mt-2.5">
          <InstallApp variant="solid" label="Installer l'application" appName={appName} className="w-full" />
        </div>
      </div>
    </div>
  );
}

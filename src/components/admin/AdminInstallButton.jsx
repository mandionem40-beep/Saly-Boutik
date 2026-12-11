import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

/**
 * Installation du panel administrateur comme application (PWA).
 * Le navigateur déclenche l'installation native quand elle est disponible ;
 * sinon on affiche les instructions de l'appareil.
 */
export default function AdminInstallButton() {
  const [prompt, setPrompt] = useState(null);
  const [installed, setInstalled] = useState(false);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    if (window.__sbBIP) setPrompt(window.__sbBIP);
    const onPrompt = (event) => {
      event?.preventDefault?.();
      setPrompt(window.__sbBIP || (event?.prompt ? event : null));
    };
    const onInstalled = () => {
      setInstalled(true);
      setPrompt(null);
      setHelp(false);
    };

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("sb:bip", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    if (window.matchMedia("(display-mode: standalone)").matches) setInstalled(true);

    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("sb:bip", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return null;

  const install = async () => {
    if (!prompt) {
      setHelp((value) => !value);
      return;
    }
    prompt.prompt();
    const choice = await prompt.userChoice.catch(() => null);
    if (choice?.outcome === "accepted") setInstalled(true);
    window.__sbBIP = null;
    setPrompt(null);
  };

  const isIos = typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={install}
        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[#E5242A] px-3 text-[12.5px] font-semibold text-white hover:bg-[#c81f25]"
      >
        <Download className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Installer Saly Boutik Admin</span>
        <span className="sm:hidden">Installer</span>
      </button>

      {help && (
        <div className="absolute right-0 top-12 z-50 w-72 rounded-xl border border-[#E5E7EB] bg-white p-3 shadow-xl">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[12px] font-bold text-[#111]">Installer le panel</p>
            <button type="button" onClick={() => setHelp(false)} aria-label="Fermer" className="text-muted-foreground">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
            {isIos
              ? "Sur iPhone/iPad : bouton Partager, puis « Sur l'écran d'accueil »."
              : "Sur Chrome ou Edge : menu du navigateur, puis « Installer Saly Boutik Admin ». Sur Android : menu ⋮ puis « Ajouter à l'écran d'accueil »."}
          </p>
          <p className="mt-2 text-[10.5px] leading-relaxed text-muted-foreground">
            L'application installée s'ouvre directement sur le panel et demande votre connexion administrateur si la
            session a expiré.
          </p>
        </div>
      )}
    </div>
  );
}

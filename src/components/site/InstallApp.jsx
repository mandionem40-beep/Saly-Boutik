import { useEffect, useState } from "react";
import { Download, Share, SquarePlus, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { BRAND } from "@/lib/brand";

// Installation de Saly Boutik comme application : prompt natif quand le
// navigateur le propose, guide visuel sur iPhone/iPad, état « déjà installée ».
export default function InstallApp({
  className,
  variant = "solid",
  label = "Installer Saly Boutik",
  appName = BRAND.name,
}) {
  const [deferred, setDeferred] = useState(null);
  const [installed, setInstalled] = useState(false);
  const [ios, setIos] = useState(false);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const standalone =
      window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true;
    setInstalled(Boolean(standalone));
    setIos(/iphone|ipad|ipod/i.test(window.navigator.userAgent));

    const onPrompt = (event) => {
      event.preventDefault();
      setDeferred(event);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const click = async () => {
    if (deferred) {
      deferred.prompt();
      const choice = await deferred.userChoice;
      if (choice?.outcome === "accepted") setInstalled(true);
      setDeferred(null);
      return;
    }
    setHelp(true);
  };

  if (installed) {
    return (
      <span className={cn("inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#166534]", className)}>
        <Check className="h-4 w-4" /> Application installée
      </span>
    );
  }

  const styles = {
    solid: "bg-[#E5242A] text-white hover:bg-[#C81D23]",
    outline: "border border-[#111] text-[#111] hover:bg-[#111] hover:text-white",
    light: "bg-white/10 text-white hover:bg-white/20",
  };

  return (
    <>
      <button
        type="button"
        onClick={click}
        className={cn(
          "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-3.5 text-[13px] font-semibold transition-colors",
          styles[variant],
          className,
        )}
      >
        <Download className="h-4 w-4" /> {label}
      </button>

      {help && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center p-3 sm:items-center">
          <button
            type="button"
            aria-label="Fermer"
            onClick={() => setHelp(false)}
            className="absolute inset-0 bg-[#111]/50 backdrop-blur-sm"
          />
          <div className="relative w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <p className="font-display text-[16px] font-extrabold text-[#111]">Installer {appName}</p>
              <button
                type="button"
                onClick={() => setHelp(false)}
                aria-label="Fermer"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E7EB] text-[#111]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {ios ? (
              <ol className="mt-4 space-y-3 text-[13px] leading-snug text-[#333]">
                <li className="flex items-start gap-2.5">
                  <Share className="mt-0.5 h-4 w-4 shrink-0 text-[#E5242A]" />
                  <span>
                    Ouvre ce site dans <strong>Safari</strong>, puis appuie sur le bouton <strong>Partager</strong> en
                    bas de l'écran.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <SquarePlus className="mt-0.5 h-4 w-4 shrink-0 text-[#E5242A]" />
                  <span>
                    Fais défiler et choisis <strong>Sur l'écran d'accueil</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#E5242A]" />
                  <span>
                    Appuie sur <strong>Ajouter</strong> : l'icône {appName} apparaît sur ton téléphone.
                  </span>
                </li>
              </ol>
            ) : (
              <p className="mt-4 text-[13px] leading-relaxed text-[#333]">
                Ouvre le menu de ton navigateur (les trois points en haut à droite) puis choisis{" "}
                <strong>Installer l'application</strong> ou <strong>Ajouter à l'écran d'accueil</strong>. Sur
                ordinateur, l'application s'ouvre ensuite dans sa propre fenêtre.
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}

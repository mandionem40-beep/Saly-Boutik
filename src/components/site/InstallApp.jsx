import { useEffect, useState } from "react";
import { Download, Share, SquarePlus, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { BRAND } from "@/lib/brand";

// Installation de Saly Boutik comme application : prompt natif quand le
// navigateur le propose, guide visuel sur iPhone/iPad, état « déjà installée ».
// Rouvre la page courante dans Chrome (depuis Facebook, Instagram, TikTok…).
function chromeIntent() {
  if (typeof window === "undefined") return "#";
  const { host, pathname, search } = window.location;
  return `intent://${host}${pathname}${search}#Intent;scheme=https;package=com.android.chrome;end`;
}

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
  const [env, setEnv] = useState({ android: false, inApp: false, samsung: false });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const standalone =
      window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true;
    setInstalled(Boolean(standalone));
    const ua = window.navigator.userAgent;
    setIos(/iphone|ipad|ipod/i.test(ua));
    setEnv({
      android: /android/i.test(ua),
      // Navigateurs intégrés (Facebook, Instagram, TikTok, Snapchat…) : pas d'installation possible.
      inApp: /FBAN|FBAV|Instagram|musical_ly|TikTok|Snapchat|Line\/|; wv\)/i.test(ua),
      samsung: /SamsungBrowser/i.test(ua),
    });

    // Proposition captée dès le chargement par le script de l'en-tête.
    if (window.__sbBIP) setDeferred(window.__sbBIP);
    if (window.__sbInstalled) setInstalled(true);
    const onPrompt = (event) => {
      event?.preventDefault?.();
      setDeferred(window.__sbBIP || (event?.prompt ? event : null));
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
    };
    window.addEventListener("sb:bip", onPrompt);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("sb:installed", onInstalled);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("sb:bip", onPrompt);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("sb:installed", onInstalled);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const click = async () => {
    if (deferred) {
      // Installation native : Android crée la vraie application (pas un raccourci Chrome).
      try {
        deferred.prompt();
        const choice = await deferred.userChoice;
        if (choice?.outcome === "accepted") setInstalled(true);
      } catch {
        setHelp(true);
      }
      window.__sbBIP = null;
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
            ) : env.inApp && env.android ? (
              <div className="mt-4 space-y-3 text-[13px] leading-relaxed text-[#333]">
                <p>
                  Tu es dans le navigateur d'une application (Facebook, Instagram, TikTok…) : l'installation n'y est pas
                  possible. Ouvre la page dans <strong>Chrome</strong> pour installer {appName}.
                </p>
                <a
                  href={chromeIntent()}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#111] text-[13px] font-bold text-white"
                >
                  Ouvrir dans Chrome
                </a>
              </div>
            ) : env.android ? (
              <ol className="mt-4 space-y-3 text-[13px] leading-snug text-[#333]">
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#111] text-[11px] font-bold text-white">
                    1
                  </span>
                  <span>
                    Ouvre le menu {env.samsung ? <strong>≡</strong> : <strong>⋮</strong>} de ton navigateur (en{" "}
                    {env.samsung ? "bas" : "haut"} à droite).
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#111] text-[11px] font-bold text-white">
                    2
                  </span>
                  <span>
                    Choisis{" "}
                    <strong>{env.samsung ? "Ajouter la page à → Écran d'accueil" : "Installer l'application"}</strong>,
                    puis confirme <strong>Installer</strong>.
                  </span>
                </li>
                <li className="rounded-lg bg-[#FEF3C7] px-3 py-2 text-[12px] text-[#92400E]">
                  Évite « Ajouter à l'écran d'accueil » dans Chrome : cela crée seulement un raccourci de Chrome, pas
                  l'application.
                </li>
              </ol>
            ) : (
              <p className="mt-4 text-[13px] leading-relaxed text-[#333]">
                Ouvre le menu de ton navigateur puis choisis <strong>Installer l'application</strong>. Sur ordinateur,
                l'icône d'installation se trouve aussi dans la barre d'adresse ; l'application s'ouvre ensuite dans sa
                propre fenêtre.
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}

import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import Logo from "@/components/site/Logo";
import { cn } from "@/lib/utils";

const NAV = [
  { label: "Accueil", href: "/" },
  { label: "Fonctionnalités", href: "#fonctionnalites" },
  { label: "Comment ça marche", href: "#etapes" },
  { label: "Offres", href: "#offres" },
  { label: "Démo", href: "#demo" },
  { label: "FAQ", href: "#faq" },
];

export default function PublicHeader({ transparent = false }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <header className={cn("sticky top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4", transparent && "absolute inset-x-0 top-0")}>
        <div
          className={cn(
            "mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-full glass py-1.5 pl-4 pr-1.5 transition-shadow sm:pl-5",
            scrolled && "glass-lifted"
          )}
        >
          <Logo secret image />

          <nav className="hidden items-center gap-1 xl:flex" aria-label="Navigation principale">
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="whitespace-nowrap rounded-full px-2.5 py-2 text-[13px] font-medium text-[#333] transition hover:bg-white hover:text-[#111] hover:shadow-sm"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className="btn-glass hidden min-h-11 items-center whitespace-nowrap rounded-full border border-[#E5E7EB] px-4 text-[13px] font-semibold text-[#111] sm:inline-flex"
            >
              Se connecter
            </Link>
            <Link
              to="/creer"
              className="btn-brand inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-3 text-[12.5px] font-semibold text-white sm:px-4 sm:text-[13px]"
            >
              Créer ma boutique
            </Link>
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Ouvrir le menu"
              className="btn-glass inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#E5E7EB] text-[#111] xl:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {open && (
        <div className="fixed inset-0 z-[60] xl:hidden">
          <button
            type="button"
            aria-label="Fermer le menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-[#111]/40 backdrop-blur-sm"
          />
          <div className="glass glass-lifted menu-in absolute inset-x-3 top-3 rounded-[1.75rem] p-4">
            <div className="flex items-center justify-between">
              <Logo secret image />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fermer le menu"
                className="btn-glass inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#E5E7EB]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="mt-4 grid gap-1" aria-label="Navigation mobile">
              {NAV.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="rounded-xl px-3 py-3 text-[15px] font-semibold text-[#111] hover:bg-[#F8F9FA]"
                >
                  {item.label}
                </a>
              ))}
            </nav>
            <Link
              to="/login"
              onClick={() => setOpen(false)}
              className="btn-glass mt-3 flex min-h-12 items-center justify-center rounded-full border border-[#E5E7EB] text-[15px] font-semibold text-[#111]"
            >
              Se connecter
            </Link>
            <Link
              to="/creer"
              onClick={() => setOpen(false)}
              className="btn-brand mt-2 flex min-h-12 items-center justify-center rounded-full text-[15px] font-semibold text-white"
            >
              Créer ma boutique
            </Link>
          </div>
        </div>
      )}
    </>
  );
}

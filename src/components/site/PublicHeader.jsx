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
            "mx-auto flex max-w-6xl items-center justify-between gap-4 rounded-2xl border border-white/60 bg-white/95 px-4 py-2.5 backdrop-blur-md transition-shadow sm:px-5",
            scrolled ? "shadow-[0_18px_40px_-24px_rgba(17,17,17,0.45)]" : "shadow-[0_10px_30px_-24px_rgba(17,17,17,0.35)]"
          )}
        >
          <Logo secret image />

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Navigation principale">
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-lg px-3 py-2 text-[13px] font-medium text-[#333] transition-colors hover:bg-[#F8F9FA] hover:text-[#111]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className="hidden min-h-10 items-center rounded-lg border border-[#E5E7EB] px-3 text-[13px] font-semibold text-[#111] transition-colors hover:border-[#E5242A] hover:text-[#E5242A] sm:inline-flex"
            >
              Se connecter
            </Link>
            <Link
              to="/creer"
              className="inline-flex min-h-10 items-center whitespace-nowrap rounded-lg bg-[#E5242A] px-3 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#C81D23] sm:px-4 sm:text-[13px]"
            >
              Créer ma boutique
            </Link>
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Ouvrir le menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5E7EB] text-[#111] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {open && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <button
            type="button"
            aria-label="Fermer le menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-[#111]/40 backdrop-blur-sm"
          />
          <div className="absolute inset-x-3 top-3 rounded-2xl bg-white p-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <Logo secret image />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fermer le menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5E7EB]"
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
              className="mt-3 flex min-h-12 items-center justify-center rounded-xl border border-[#E5E7EB] text-[15px] font-semibold text-[#111]"
            >
              Se connecter
            </Link>
            <Link
              to="/creer"
              onClick={() => setOpen(false)}
              className="mt-2 flex min-h-12 items-center justify-center rounded-xl bg-[#E5242A] text-[15px] font-semibold text-white"
            >
              Créer ma boutique
            </Link>
          </div>
        </div>
      )}
    </>
  );
}

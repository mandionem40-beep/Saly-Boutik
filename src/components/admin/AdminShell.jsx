import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  BarChart3,
  Bell,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Map,
  Megaphone,
  Menu,
  Settings,
  ShoppingBag,
  Store,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import AdminInstallButton from "@/components/admin/AdminInstallButton";
import AdminProfileDialog, { AdminAvatar } from "@/components/admin/AdminProfileDialog";
import { setupServiceWorker } from "@/lib/pwa";
import Logo, { BrandMark } from "@/components/site/Logo";
import { useAuth } from "@/lib/AuthContext";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/admin", label: "Vue d'ensemble", icon: LayoutDashboard, exact: true },
  { to: "/admin/utilisateurs", label: "Utilisateurs", icon: Users },
  { to: "/admin/commerces", label: "Boutiques", icon: Store },
  { to: "/admin/commandes", label: "Commandes", icon: ShoppingBag },
  { to: "/admin/abonnements", label: "Abonnements & forfaits", icon: CreditCard },
  { to: "/admin/paiements", label: "Paiements", icon: Wallet },
  { to: "/admin/analytiques", label: "Analytiques", icon: BarChart3 },
  { to: "/admin/carte", label: "Zones des boutiques", icon: Map },
  { to: "/admin/marketing", label: "Marketing", icon: Megaphone },
  { to: "/admin/parametres", label: "Paramètres", icon: Settings },
];

const tooltip =
  "pointer-events-none absolute left-full top-1/2 z-50 ml-2 -translate-y-1/2 whitespace-nowrap rounded-md bg-[#111] px-2 py-1 text-[11px] font-semibold text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100";

function NavList({ onNavigate }) {
  return (
    <nav className="flex flex-col gap-0.5" aria-label="Navigation administration">
      {NAV.map(({ to, label, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          onClick={onNavigate}
          activeOptions={{ exact: to === "/admin" }}
          className="flex min-h-9 items-center gap-2.5 rounded-lg px-3 text-[13px] font-medium text-[#4A4A4A] transition-colors hover:bg-[#F8F9FA] hover:text-[#111]"
          activeProps={{ className: "!bg-[#FDECEC] !text-[#E5242A] font-semibold" }}
        >
          <Icon className="h-[15px] w-[15px] shrink-0" />
          <span className="truncate">{label}</span>
        </Link>
      ))}
    </nav>
  );
}

export default function AdminShell({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [pendingPayments, setPendingPayments] = useState(0);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // Panel installable : service worker limité à /admin, jamais de cache privé.
  useEffect(() => {
    setupServiceWorker("/admin/sw.js", { scope: "/admin" });
  }, []);

  useEffect(() => {
    let alive = true;
    base44.entities.Order.count({ payment_status: "PENDING" })
      .then((n) => {
        if (alive) setPendingPayments(Number(n) || 0);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const signOut = async () => {
    await logout();
    navigate({ to: "/" });
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[76px] flex-col items-center border-r border-[#E5E7EB] bg-white lg:flex">
        <Link
          to="/"
          aria-label="Saly Boutik — Page d'accueil"
          className="flex h-14 w-full shrink-0 items-center justify-center border-b border-[#EFEFEF]"
        >
          <BrandMark className="h-8 w-8" />
        </Link>

        <nav className="flex flex-1 flex-col items-center gap-0.5 overflow-visible py-2" aria-label="Navigation administration">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: to === "/admin" }}
              className="group relative flex h-9 w-9 items-center justify-center rounded-lg text-[#4A4A4A] [@media(max-height:640px)]:h-8 [@media(max-height:640px)]:w-8 transition-colors hover:bg-[#F4F5F7] hover:text-[#111]"
              activeProps={{ className: "!bg-[#FDECEC] !text-[#E5242A]" }}
            >
              <Icon className="h-[17px] w-[17px]" />
              {to === "/admin/paiements" && pendingPayments > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E5242A] px-1 text-[9.5px] font-bold text-white">
                  {pendingPayments > 9 ? "9+" : pendingPayments}
                </span>
              )}
              <span className={tooltip}>{label}</span>
            </Link>
          ))}
        </nav>

        <div className="flex w-full shrink-0 flex-col items-center gap-1 border-t border-[#EFEFEF] py-2">
          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            aria-label="Mon profil"
            className="group relative flex h-9 w-9 items-center justify-center rounded-full"
          >
            <AdminAvatar user={user} className="h-8 w-8 text-[11px]" />
            <span className={tooltip}>Mon profil</span>
          </button>
          <button
            type="button"
            onClick={signOut}
            aria-label="Se déconnecter"
            className="group relative flex w-[64px] flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[#E5242A] transition-colors hover:bg-[#FDECEC]"
          >
            <LogOut className="h-[17px] w-[17px]" />
            <span className="text-[9.5px] font-semibold leading-none">Déconnexion</span>
          </button>
        </div>
      </aside>

      <div className="lg:pl-[76px]">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E5E7EB] bg-white/95 px-4 backdrop-blur lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Ouvrir le menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5E7EB] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="lg:hidden">
              <Logo />
            </div>
            <p className="hidden text-sm font-semibold text-muted-foreground lg:block">Espace administrateur Saly Boutik</p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/admin/paiements"
              aria-label="Paiements à vérifier"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5E7EB] text-[#111] hover:bg-[#F8F9FA]"
            >
              <Bell className="h-4 w-4" />
              {pendingPayments > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E5242A] px-1 text-[10px] font-bold text-white">
                  {pendingPayments > 9 ? "9+" : pendingPayments}
                </span>
              )}
            </Link>
            <AdminInstallButton />
            <Link
              to="/"
              search={{ vue: "public" }}
              className="hidden min-h-10 items-center rounded-lg border border-[#E5E7EB] px-3 text-[13px] font-medium text-[#111] hover:bg-[#F8F9FA] sm:inline-flex"
            >
              Voir le site public
            </Link>
            <button
              type="button"
              onClick={signOut}
              aria-label="Se déconnecter"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[#111] px-3 text-[13px] font-semibold text-white hover:bg-[#2a2a2a]"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Se déconnecter</span>
            </button>
            <button type="button" onClick={() => setProfileOpen(true)} aria-label="Mon profil" className="rounded-full">
              <AdminAvatar user={user} />
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-[1200px] px-4 py-6 lg:px-8">{children}</main>
      </div>

      <AdminProfileDialog open={profileOpen} onOpenChange={setProfileOpen} />

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Fermer le menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-[#111]/40 backdrop-blur-sm"
          />
          <div className={cn("absolute inset-y-0 left-0 flex w-[280px] flex-col bg-white shadow-2xl")}>
            <div className="flex h-16 items-center justify-between border-b border-[#EFEFEF] px-4">
              <Logo />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fermer"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7EB]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-4">
              <NavList onNavigate={() => setOpen(false)} />
            </div>
            <div className="space-y-1 border-t border-[#EFEFEF] p-3">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setProfileOpen(true);
                }}
                className="flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-[13px] font-medium text-[#111] hover:bg-[#F8F9FA]"
              >
                <AdminAvatar user={user} className="h-7 w-7 text-[10px]" />
                <span className="min-w-0 flex-1 truncate">{user?.full_name || "Mon profil"}</span>
              </button>
              <button
                type="button"
                onClick={signOut}
                className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-[13px] font-medium text-[#E5242A] hover:bg-[#FDECEC]"
              >
                <LogOut className="h-4 w-4" /> Se déconnecter
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

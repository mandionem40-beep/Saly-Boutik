import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { Eye, Loader2, LogOut, Store } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { useAsync } from "@/lib/use-async";
import { useAuth } from "@/lib/AuthContext";
import { getMySpace } from "@/lib/server-fns";
import { buildPageUrl } from "@/lib/format";
import { MERCHANT_ESSENTIALS } from "@/lib/merchant-nav";
import Logo from "@/components/site/Logo";
import SubscriptionLock from "@/components/merchant/SubscriptionLock";
import { cn } from "@/lib/utils";

const STATUS = {
  PUBLISHED: { label: "En ligne", tone: "bg-[#DCFCE7] text-[#166534]" },
  DRAFT: { label: "Brouillon", tone: "bg-[#F1F2F4] text-[#111]" },
  INACTIVE: { label: "Suspendue", tone: "bg-[#FEE2E2] text-[#991B1B]" },
  SUSPENDED: { label: "Suspendue", tone: "bg-[#FEE2E2] text-[#991B1B]" },
};

function BusinessAvatar({ business, className }) {
  return (
    <span className={cn("h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-[#F1F2F4]", className)}>
      {business.logo ? (
        <img src={business.logo} alt="" className="h-full w-full object-cover" />
      ) : (
        <span className="flex h-full w-full items-center justify-center text-[12px] font-bold text-[#6B7280]">
          {business.name?.slice(0, 1)?.toUpperCase()}
        </span>
      )}
    </span>
  );
}

export default function MerchantShell() {
  const { logout, user } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const fetchSpace = useServerFn(getMySpace);
  const { data: space, loading } = useAsync(() => fetchSpace(), []);

  const isActive = (to) => (to === "/espace" ? pathname === "/espace" : pathname.startsWith(to));
  const business = space?.business;
  // Seule une suspension administrative bloque l'espace commerçant.
  const blocked = space?.subscription?.blocked === true;
  const pageUrl = business?.slug ? buildPageUrl(business.slug) : "";
  // Abonnement non payé : seule la page de paiement (et les paramètres, pour
  // voir le décompte) reste accessible tant que le renouvellement n'est pas payé.
  const reason = space?.subscription?.reason;
  const paymentPages = ["/espace/publier", "/espace/forfaits", "/espace/parametres"];
  const fullLock = blocked && !paymentPages.some((path) => pathname.startsWith(path));
  const status = blocked
    ? { label: reason === "suspended" ? "Suspendue" : "Hors ligne", tone: "bg-[#FEE2E2] text-[#991B1B]" }
    : STATUS[business?.status] || STATUS.DRAFT;

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  // Compte sans boutique : création immédiate, aucune activation manuelle.
  if (!space) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F8FA] px-5 text-center">
        <div className="mb-5">
          <Logo to="/" />
        </div>
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FDECEC] text-[#E5242A]">
          <Store className="h-5 w-5" />
        </span>
        <h1 className="mt-4 font-display text-xl font-extrabold text-[#111]">Bienvenue sur Saly Boutik</h1>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
          {user?.email ? `Compte ${user.email}. ` : ""}
          Crée ta boutique en quelques minutes : nom, activité, contacts. Elle est publiée gratuitement, puis tu ajoutes
          tes produits quand tu veux.
        </p>
        <div className="mt-6 flex w-full max-w-xs flex-col gap-2">
          <Link
            to="/creer"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#E5242A] px-4 text-sm font-semibold text-white"
          >
            Créer ma boutique gratuitement
          </Link>
          <button
            type="button"
            onClick={() => logout()}
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white px-4 text-sm font-semibold text-[#111]"
          >
            Se déconnecter
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA] pb-24 lg:pb-0 lg:pl-64">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-[#E5E7EB] bg-white lg:flex">
        <div className="px-5 py-5">
          <Logo to="/" />
          <p className="mt-1 text-[10.5px] text-muted-foreground">Espace commerçant</p>
        </div>

        <div className="mx-4 rounded-xl border border-[#E5E7EB] p-3">
          <div className="flex items-center gap-2">
            <BusinessAvatar business={business} />
            <div className="min-w-0">
              <p className="truncate text-[12.5px] font-bold text-[#111]">{business.name}</p>
              <span className={cn("mt-0.5 inline-block rounded-full px-1.5 py-0.5 text-[9.5px] font-bold", status.tone)}>
                {status.label}
              </span>
            </div>
          </div>
        </div>

        <nav className="mt-4 flex-1 space-y-0.5 px-3">
          {MERCHANT_ESSENTIALS.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className={cn(
                "flex min-h-10 items-center gap-2.5 rounded-lg px-3 text-[13px] font-semibold transition-colors",
                isActive(to) ? "bg-[#FDECEC] text-[#E5242A]" : "text-[#4A4A4A] hover:bg-[#F6F7F9] hover:text-[#111]"
              )}
            >
              <Icon className="h-4 w-4" /> {label}
            </Link>
          ))}
        </nav>

        <div className="space-y-1 border-t border-[#F1F2F4] p-3">
          {pageUrl && !blocked && (
            <Link
              to="/b/$slug"
              params={{ slug: business.slug }}
              className="flex min-h-10 items-center gap-2.5 rounded-lg px-3 text-[13px] font-semibold text-[#111] hover:bg-[#F6F7F9]"
            >
              <Eye className="h-4 w-4" /> Prévisualiser ma boutique
            </Link>
          )}
          <button
            type="button"
            onClick={() => logout()}
            className="flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 text-[13px] font-semibold text-muted-foreground hover:bg-[#F6F7F9]"
          >
            <LogOut className="h-4 w-4" /> Se déconnecter
          </button>
        </div>
      </aside>

      <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-4xl items-center gap-2 px-4 py-2.5 lg:px-8">
          <BusinessAvatar business={business} className="lg:hidden" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13.5px] font-bold text-[#111]">{business.name}</p>
            <p className="truncate text-[10.5px] text-muted-foreground">Espace commerçant Saly Boutik</p>
          </div>
          {pageUrl && !blocked && (
            <Link
              to="/b/$slug"
              params={{ slug: business.slug }}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#E5242A] px-3 text-[12px] font-semibold text-white"
            >
              <Eye className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Prévisualiser</span>
            </Link>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl px-4 py-4 lg:px-8 lg:py-6">
        {fullLock ? (
          <SubscriptionLock subscription={space.subscription} variant="page" />
        ) : (
          <>
            {blocked && (
              <div className="mb-4">
                <SubscriptionLock subscription={space.subscription} />
              </div>
            )}
            <Outlet />
          </>
        )}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E5E7EB] bg-white lg:hidden">
        <div className="no-scrollbar mx-auto flex max-w-lg items-stretch overflow-x-auto">
          {MERCHANT_ESSENTIALS.map(({ to, label, short, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className={cn(
                "flex min-w-0 flex-1 flex-col items-center gap-1 px-0.5 py-2 text-[9px] font-semibold",
                isActive(to) ? "text-[#E5242A]" : "text-[#8A8F98]"
              )}
            >
              <Icon className="h-[18px] w-[18px]" />
              <span className="w-full truncate text-center leading-none">{short || label}</span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}

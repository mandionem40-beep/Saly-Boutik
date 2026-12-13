import { Home, LayoutGrid, MessageCircle, Share2, ShoppingBag } from "lucide-react";
import { WhatsAppIcon } from "@/components/public/PlatformIcon";
import { toast } from "sonner";
import Logo from "@/components/site/Logo";
import { useCart } from "@/hooks/use-cart";
import { openCart } from "@/lib/cart";

/**
 * Bande supérieure Saly Boutik — identité officielle, non modifiable par le commerçant.
 * Le partage et l'ouverture du panier sont fonctionnels.
 */
const NAV_ICONS = { accueil: Home, catalogue: LayoutGrid, whatsapp: WhatsAppIcon, contact: MessageCircle };

/**
 * Sur ordinateur, la bande devient un vrai en-tête de site : logo, liens de la
 * boutique (accueil, catalogue, contact, WhatsApp), partage et panier.
 */
export default function BrandBand({ slug, showCart = true, nav = [], active = "", onSelect }) {
  const cart = useCart(slug);

  const pageUrl = () => {
    if (typeof window === "undefined") return "";
    return `${window.location.origin}/b/${slug}`;
  };

  const share = async () => {
    const url = pageUrl();
    if (!url) return;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Saly Boutik", text: "Ta boutique en une page.", url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success("Lien de la page copié");
    } catch {
      toast.error("Partage indisponible sur cet appareil");
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-4 py-2.5 lg:max-w-6xl lg:px-8 lg:py-3">
        <Logo secret withSlogan image />
        {nav?.length && onSelect ? (
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Navigation de la boutique">
            {nav.map((item) => {
              const Icon = NAV_ICONS[item.key] || Home;
              const isActive = active === item.key;
              if (item.key === "whatsapp") {
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onSelect(item.key)}
                    className="ml-2 inline-flex min-h-10 items-center gap-2 rounded-full bg-[#25D366] px-4 text-[13px] font-bold text-white shadow-[0_10px_22px_-14px_rgba(37,211,102,0.9)] transition-transform hover:-translate-y-0.5"
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </button>
                );
              }
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onSelect(item.key)}
                  aria-current={isActive ? "page" : undefined}
                  className={`inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-[13px] font-semibold transition-colors ${
                    isActive ? "bg-[#FDECEC] text-[#E5242A]" : "text-[#374151] hover:bg-[#F5F6F7] hover:text-[#111]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        ) : null}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={share}
            aria-label="Partager cette page"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#EFEFEF] text-[#111] transition-colors hover:border-[#E5242A]/40 hover:text-[#E5242A] active:scale-95"
          >
            <Share2 className="h-4 w-4" />
          </button>
          {showCart && (
            <button
              type="button"
              onClick={openCart}
              data-cart-target
              aria-label={`Ouvrir le panier (${cart.count} article${cart.count > 1 ? "s" : ""})`}
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#EFEFEF] text-[#111] transition-colors hover:border-[#E5242A]/40 hover:text-[#E5242A] active:scale-95"
            >
              <ShoppingBag className="h-4 w-4" />
              {cart.count > 0 && (
                <span key={cart.count} className="sb-bump absolute -right-1 -top-1 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#E5242A] px-1 text-[9.5px] font-extrabold leading-none text-white">
                  {cart.count > 99 ? "99+" : cart.count}
                </span>
              )}
            </button>
          )}
        </div>
      </div>
      <div className="h-[3px] w-full bg-[#E5242A]" />
    </header>
  );
}

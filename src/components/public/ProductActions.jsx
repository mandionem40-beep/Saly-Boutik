import { useEffect, useState } from "react";
import { Check, Minus, Plus, ShoppingCart } from "lucide-react";
import { contrastText } from "@/lib/business-page";
import PlatformIcon from "./PlatformIcon";

function Quantity({ value, onChange, compact = false }) {
  return (
    <div
      className={`flex shrink-0 items-center ${
        compact ? "rounded-full border border-[#E5E7EB] bg-white" : "rounded-xl border border-[#E5E7EB] bg-white"
      }`}
    >
      <button
        type="button"
        onClick={() => onChange(Math.max(1, value - 1))}
        aria-label="Diminuer la quantité"
        className={`flex items-center justify-center text-[#111] ${
          compact ? "h-11 w-8 rounded-full active:bg-black/5" : "h-11 w-9"
        }`}
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className={`text-center text-[13px] font-bold ${compact ? "w-6" : "w-7"}`}>{value}</span>
      <button
        type="button"
        onClick={() => onChange(Math.min(99, value + 1))}
        aria-label="Augmenter la quantité"
        className={`flex items-center justify-center text-[#111] ${
          compact ? "h-11 w-8 rounded-full active:bg-black/5" : "h-11 w-9"
        }`}
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

/**
 * Zone de commande d'un produit. `bar` : barre fixe du mobile.
 * `inline` : bloc de la colonne d'informations sur ordinateur.
 */
export default function ProductActions({
  waHref,
  label,
  soldOut,
  blockedLabel = "",
  canBuy,
  quantity,
  setQuantity,
  onAddToCart,
  onWhatsapp,
  theme,
  layout = "bar",
}) {
  const primary = theme?.primary || "#E5242A";
  const [ok, setOk] = useState(0);
  useEffect(() => {
    if (!ok) return undefined;
    const timer = setTimeout(() => setOk(0), 1400);
    return () => clearTimeout(timer);
  }, [ok]);
  const add = (event) => {
    if (canBuy) setOk((n) => n + 1);
    onAddToCart?.(event);
  };

  if (layout === "inline") {
    return (
      <div className="mt-4 space-y-2">
        {waHref && !soldOut ? (
          <a
            href={waHref}
            target="_blank"
            rel="noreferrer"
            onClick={onWhatsapp}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] text-[14px] font-extrabold"
            style={{ color: contrastText("#25D366") }}
          >
            <PlatformIcon name="whatsapp" className="h-5 w-5" />
            {label}
          </a>
        ) : (
          <div className="flex min-h-12 w-full items-center justify-center rounded-xl bg-[#F1F2F4] px-3 text-center text-[13px] font-semibold text-[#6B7280]">
            {soldOut ? "Produit indisponible" : blockedLabel || "Contact WhatsApp non renseigné"}
          </div>
        )}
        <div className="flex items-stretch gap-2">
          <div className={canBuy ? "" : "pointer-events-none opacity-40"}>
            <Quantity value={quantity} onChange={setQuantity} />
          </div>
          <button
            type="button"
            onClick={add}
            key={`inline-${ok}`}
            disabled={!canBuy}
            className={`flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl text-[13px] font-bold ${
              canBuy ? "" : "cursor-not-allowed opacity-40"
            }`}
            style={{ background: primary, color: contrastText(primary) }}
          >
            {ok ? <Check className="sb-cta-ok h-4 w-4" strokeWidth={3} /> : <ShoppingCart className="h-4 w-4" />}
            {ok ? "Ajouté au panier" : "Ajouter au panier"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      {waHref && !soldOut ? (
        <a
          href={waHref}
          target="_blank"
          rel="noreferrer"
          onClick={onWhatsapp}
          className="flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#25D366] px-3 text-[13.5px] font-extrabold shadow-[0_12px_26px_-14px_rgba(37,211,102,0.95)] transition-transform active:scale-[0.98]"
          style={{ color: contrastText("#25D366") }}
        >
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white">
            <PlatformIcon name="whatsapp" className="h-[18px] w-[18px]" />
          </span>
          <span className="truncate" aria-label={label}>{label.replace(/ sur WhatsApp$/, "")}</span>
        </a>
      ) : (
        <div className="flex h-11 min-w-0 flex-1 items-center justify-center rounded-full bg-[#F4F5F6] px-3 text-[12.5px] font-semibold text-[#6B7280]">
          <span className="truncate">
            {soldOut ? "Produit indisponible" : blockedLabel || "Contact WhatsApp non renseigné"}
          </span>
        </div>
      )}

      {/* Quantité et panier restent toujours affichés : la barre garde
          exactement la même largeur quand les options sont choisies. */}
      <div className={`flex shrink-0 items-center ${canBuy ? "" : "pointer-events-none opacity-40"}`}>
        <Quantity value={quantity} onChange={setQuantity} compact />
      </div>
      <button
        type="button"
        onClick={add}
        key={`bar-${ok}`}
        disabled={!canBuy}
        aria-label="Ajouter au panier"
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full shadow-sm transition-transform ${
          canBuy ? "active:scale-95" : "cursor-not-allowed opacity-40"
        }`}
        style={{ background: primary, color: contrastText(primary) }}
      >
        {ok ? (
          <Check className="sb-cta-ok h-[18px] w-[18px]" strokeWidth={3} />
        ) : (
          <ShoppingCart className="h-[18px] w-[18px]" />
        )}
      </button>
    </div>
  );
}

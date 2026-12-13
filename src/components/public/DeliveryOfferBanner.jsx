import { Truck } from "lucide-react";
import { deliveryConditions, deliveryFeeText, deliveryHeadline, normalizeDeliveryOffer } from "@/lib/delivery-offer";

/**
 * Bandeau « Livraison offerte » de la vitrine et des fiches produit.
 * variant : "banner" (bloc complet) ou "chip" (pastille compacte).
 */
export default function DeliveryOfferBanner({ offer, theme, currency, variant = "banner", className = "" }) {
  const settings = normalizeDeliveryOffer(offer);
  const feeText = deliveryFeeText(settings, currency);
  // Sans offre, seule la fiche produit rappelle le prix de la livraison.
  if (!settings.enabled) {
    if (variant !== "chip" || !feeText) return null;
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full bg-[#F3F4F6] px-2.5 py-1 text-[11px] font-bold text-[#374151] ${className}`}
      >
        <Truck className="h-3.5 w-3.5" />
        {feeText}
      </span>
    );
  }
  const primary = theme?.primary || "#E5242A";

  if (variant === "chip") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${className}`}
        style={{ background: "#ECFDF3", color: "#166534", border: "1px solid #BBF7D0" }}
      >
        <Truck className="h-3.5 w-3.5 shrink-0" />
        <span>
          {deliveryHeadline(settings)}
          {feeText ? <span className="font-semibold opacity-75"> · {feeText.charAt(0).toLowerCase() + feeText.slice(1)}</span> : null}
        </span>
      </span>
    );
  }

  const conditions = deliveryConditions(settings);
  return (
    <div
      className={`relative overflow-hidden rounded-2xl p-3.5 sm:p-4 ${className}`}
      style={{
        background: `linear-gradient(120deg, #ECFDF3 0%, #F0FDF4 55%, ${primary}0D 100%)`,
        border: "1px solid #BBF7D0",
      }}
    >
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#16A34A] text-white shadow-[0_8px_18px_-10px_rgba(22,163,74,0.9)]">
          <Truck className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-[14px] font-extrabold text-[#14532D] sm:text-[15px]">Livraison offerte</p>
          <ul className="mt-1 flex flex-wrap gap-1.5">
            {conditions.map((text, i) => (
              <li
                key={text}
                className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-bold text-[#166534]"
              >
                {i > 0 ? <span className="mr-0.5 text-[10px] font-semibold text-[#4B5563]">ou</span> : null}
                {text}
              </li>
            ))}
          </ul>
          {feeText ? <p className="mt-1.5 text-[11px] font-semibold text-[#166534]/80">{feeText}</p> : null}
          {settings.note ? <p className="mt-1 text-[11px] leading-snug text-[#166534]/80">{settings.note}</p> : null}
        </div>
      </div>
    </div>
  );
}

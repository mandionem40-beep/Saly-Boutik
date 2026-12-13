import { businessWhatsappHref } from "@/lib/business-page";

/**
 * Emplacement du bouton flottant de commande, posé au-dessus de la navigation
 * Saly Boutik (réservé : le bouton est actuellement masqué).
 */
export default function FloatingOrderButton({ business }) {
  const href = businessWhatsappHref(business);
  if (!href) return null;

  return <div className="pointer-events-none fixed inset-x-0 bottom-[calc(66px+env(safe-area-inset-bottom))] z-40 px-3 pb-2 lg:hidden" />;
}

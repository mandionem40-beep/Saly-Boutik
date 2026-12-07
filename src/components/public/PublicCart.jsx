import { useEffect, useState } from "react";
import { useCart } from "@/hooks/use-cart";
import { OPEN_CART_EVENT } from "@/lib/cart";
import CartSheet from "./CartSheet";
import FloatingOrderButton from "./FloatingOrderButton";

/**
 * Panier de la boutique : bouton de commande flottant et feuille du panier.
 * Le panier s'ouvre depuis le bouton de la bande Saly Boutik, en haut de page.
 * `sheetOnly` n'affiche que la feuille.
 */
export default function PublicCart({ business, sheetOnly = false }) {
  const [open, setOpen] = useState(false);
  const cart = useCart(business?.slug);

  // Le bouton panier de la bande Saly Boutik ouvre la même feuille.
  useEffect(() => {
    const openFromBand = () => setOpen(true);
    window.addEventListener(OPEN_CART_EVENT, openFromBand);
    return () => window.removeEventListener(OPEN_CART_EVENT, openFromBand);
  }, []);

  return (
    <>
      {!sheetOnly && cart.count === 0 ? (
        <FloatingOrderButton business={business} theme={business?.theme} />
      ) : null}
      <CartSheet business={business} cart={cart} open={open} onOpenChange={setOpen} />
    </>
  );
}

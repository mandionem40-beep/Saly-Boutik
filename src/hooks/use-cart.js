import { useCallback, useEffect, useState } from "react";
import {
  CART_EVENT,
  addLine,
  cartCount,
  cartTotal,
  clearCart,
  lineKey,
  readCart,
  removeLine,
  updateQuantity,
} from "@/lib/cart";

/** Panier de la boutique courante, synchronisé avec le stockage local. */
export function useCart(slug) {
  const [lines, setLines] = useState([]);

  useEffect(() => {
    if (!slug) return undefined;
    setLines(readCart(slug));

    const sync = (event) => {
      if (!event?.detail || event.detail.slug === slug) setLines(readCart(slug));
    };
    const onStorage = (event) => {
      if (!event.key || event.key === `salyboutik:panier:${slug}`) setLines(readCart(slug));
    };

    window.addEventListener(CART_EVENT, sync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(CART_EVENT, sync);
      window.removeEventListener("storage", onStorage);
    };
  }, [slug]);

  const add = useCallback((line) => setLines(addLine(slug, line)), [slug]);
  const update = useCallback((key, quantity) => setLines(updateQuantity(slug, key, quantity)), [slug]);
  const remove = useCallback((key) => setLines(removeLine(slug, key)), [slug]);
  const clear = useCallback(() => setLines(clearCart(slug)), [slug]);

  return {
    lines,
    count: cartCount(lines),
    total: cartTotal(lines),
    add,
    update,
    remove,
    clear,
    lineKey,
  };
}

// Animations de la vitrine : apparition au défilement, produit qui « vole »
// jusqu'au panier, favoris locaux. Tout respecte « réduire les animations ».
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

export const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Ajoute data-in="1" quand l'élément entre à l'écran (une seule fois). */
export function useReveal(options = {}) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (typeof IntersectionObserver === "undefined" || reducedMotion()) {
      setShown(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true);
          io.disconnect();
        }
      },
      { rootMargin: options.rootMargin || "0px 0px -6% 0px", threshold: options.threshold ?? 0.08 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return [ref, shown];
}

/** Vignette du produit qui s'envole vers le bouton panier, puis le fait rebondir. */
export function flyToCart(fromEl, image) {
  if (typeof document === "undefined" || !fromEl) return;
  const target = document.querySelector("[data-cart-target]");
  if (!target || reducedMotion()) return;
  const a = fromEl.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  if (!a.width || !b.width) return;
  const size = Math.min(84, Math.max(48, a.width * 0.42));
  const ghost = document.createElement("div");
  ghost.className = "sb-fly";
  ghost.style.cssText = `left:${a.left + a.width / 2 - size / 2}px;top:${a.top + a.height / 2 - size / 2}px;width:${size}px;height:${size}px;`;
  if (image) ghost.style.backgroundImage = `url("${String(image).replace(/"/g, "%22")}")`;
  document.body.appendChild(ghost);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const anim = ghost.animate(
    [
      { transform: "translate(0,0) scale(1) rotate(0deg)", opacity: 1, offset: 0 },
      { transform: `translate(${dx * 0.45}px,${dy * 0.45 - 90}px) scale(.85) rotate(-8deg)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px,${dy}px) scale(.18) rotate(-20deg)`, opacity: 0.4, offset: 1 },
    ],
    { duration: 720, easing: "cubic-bezier(.45,.05,.3,1)" },
  );
  anim.onfinish = () => {
    ghost.remove();
    target.classList.remove("sb-cart-hit");
    void target.offsetWidth;
    target.classList.add("sb-cart-hit");
  };
}

// ------------------------------------------------------------------ Favoris

const FAV_EVENT = "salyboutik:favoris";
const favKey = (slug) => `salyboutik:favoris:${slug}`;
const favCache = new Map();

function readFavs(slug) {
  if (favCache.has(slug)) return favCache.get(slug);
  let list = [];
  try {
    list = JSON.parse(window.localStorage.getItem(favKey(slug)) || "[]");
  } catch {
    list = [];
  }
  const value = Array.isArray(list) ? list.map(String) : [];
  favCache.set(slug, value);
  return value;
}

export function toggleFavorite(slug, id) {
  if (typeof window === "undefined" || !slug) return false;
  const list = readFavs(slug);
  const on = !list.includes(String(id));
  const next = on ? [...list, String(id)] : list.filter((x) => x !== String(id));
  favCache.set(slug, next);
  try {
    window.localStorage.setItem(favKey(slug), JSON.stringify(next));
  } catch {
    /* stockage indisponible */
  }
  window.dispatchEvent(new CustomEvent(FAV_EVENT, { detail: { slug } }));
  return on;
}

const EMPTY = [];
export function useFavorites(slug) {
  return useSyncExternalStore(
    (cb) => {
      const fn = () => cb();
      window.addEventListener(FAV_EVENT, fn);
      return () => window.removeEventListener(FAV_EVENT, fn);
    },
    () => (slug ? readFavs(slug) : EMPTY),
    () => EMPTY,
  );
}

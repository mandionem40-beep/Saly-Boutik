import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, ImageOff, X } from "lucide-react";
import { Image } from "@/components/ui/image";
import { optimizedImage } from "@/lib/image-url";
import { cn } from "@/lib/utils";

/**
 * Galerie photo d'une fiche produit : grande image, balayage tactile,
 * miniatures, compteur et ouverture en plein écran. Aucune photo n'est
 * déformée ; une photo manquante affiche un visuel neutre.
 */
export default function ProductGallery({ photos = [], alt = "", primary = "#E5242A", overlay = null }) {
  const list = photos.filter(Boolean);
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const startX = useRef(null);
  const safeIndex = Math.min(index, Math.max(0, list.length - 1));
  const current = list[safeIndex] || "";

  const go = useCallback(
    (delta) => {
      setIndex((value) => {
        if (list.length < 2) return 0;
        return (value + delta + list.length) % list.length;
      });
    },
    [list.length]
  );

  useEffect(() => {
    if (!zoom) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setZoom(false);
      if (event.key === "ArrowRight") go(1);
      if (event.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [zoom, go]);

  const swipe = {
    onTouchStart: (event) => {
      startX.current = event.touches[0].clientX;
    },
    onTouchEnd: (event) => {
      if (startX.current === null) return;
      const delta = event.changedTouches[0].clientX - startX.current;
      startX.current = null;
      if (Math.abs(delta) > 45) go(delta < 0 ? 1 : -1);
    },
  };

  if (!list.length) {
    return (
      <div className="flex aspect-square w-full items-center justify-center rounded-2xl bg-[#F5F5F5]">
        <div className="flex flex-col items-center gap-1.5 text-[#B8B8B8]">
          <ImageOff className="h-9 w-9" />
          <span className="text-[11px] font-semibold">Photo bientôt disponible</span>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div
        {...swipe}
        className="relative aspect-square w-full touch-pan-y overflow-hidden rounded-2xl bg-[#F7F7F7]"
        style={{ border: `1px solid ${primary}14` }}
      >
        <Image
          key={current}
          src={optimizedImage(current)}
          alt={alt}
          fittingType="fit"
          loading="eager"
          decoding="async"
          className="sb-gallery-img h-full w-full object-contain"
        />

        {overlay}

        {list.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Photo précédente"
              className="absolute left-2 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#111] shadow-sm sm:flex"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Photo suivante"
              className="absolute right-2 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#111] shadow-sm sm:flex"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-[10.5px] font-bold text-white">
              {safeIndex + 1}/{list.length}
            </span>
          </>
        )}

        <button
          type="button"
          onClick={() => setZoom(true)}
          aria-label="Agrandir la photo"
          className="absolute bottom-2 left-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#111] shadow-sm"
        >
          <Expand className="h-3.5 w-3.5" />
        </button>
      </div>

      {list.length > 1 && (
        <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto pb-0.5">
          {list.map((src, i) => (
            <button
              key={`${src}-${i}`}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Photo ${i + 1}`}
              className={cn(
                "h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 bg-white transition",
                i === safeIndex ? "" : "border-transparent opacity-80"
              )}
              style={{ borderColor: i === safeIndex ? primary : "transparent" }}
            >
              <Image src={optimizedImage(src)} alt="" fittingType="fill" loading="lazy" className="h-full w-full" />
            </button>
          ))}
        </div>
      )}

      {zoom && (
        <div className="fixed inset-0 z-[90] flex flex-col bg-black/95" {...swipe}>
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-[12px] font-semibold text-white/80">
              {safeIndex + 1} / {list.length}
            </span>
            <button
              type="button"
              onClick={() => setZoom(false)}
              aria-label="Fermer"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center px-3 pb-6">
            <Image
              src={optimizedImage(current)}
              alt={alt}
              fittingType="fit"
              className="max-h-full w-full object-contain"
            />
            {list.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => go(-1)}
                  aria-label="Photo précédente"
                  className="absolute left-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/20 text-white"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  aria-label="Photo suivante"
                  className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/20 text-white"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

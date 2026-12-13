import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Volume2, VolumeX, X } from "lucide-react";
import { Image } from "@/components/ui/image";
import { formatMoney } from "@/lib/currencies";
import { cn } from "@/lib/utils";
import { cloudinaryVideo } from "@/lib/image-url";

const DURATION = 5200;
const SWIPE_CLOSE = 90;
const TYPE_LABELS = {
  FLASH: "Offre flash",
  PRODUCT: "Produit",
  VIDEO: "Vidéo",
  NEW: "Nouveauté",
  STATUS: "Info",
  TIPS: "Conseil",
};

function clock(seconds) {
  const s = Math.max(0, Math.floor(seconds || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function sinceLabel(value) {
  if (!value) return "à l'instant";
  const diff = Date.now() - new Date(value).getTime();
  if (!Number.isFinite(diff) || diff < 0) return "à l'instant";
  const min = Math.floor(diff / 60000);
  if (min < 1) return "à l'instant";
  if (min < 60) return `il y a ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `il y a ${h} h`;
  const d = Math.floor(h / 24);
  return `il y a ${d} j`;
}

/**
 * Lecteur de Story façon WhatsApp : barres de progression, avance automatique,
 * appui maintenu pour mettre en pause, glissement vers le bas pour fermer,
 * appui à gauche / à droite pour naviguer.
 */
export default function StoryViewer({
  stories = [],
  index = 0,
  business,
  contained = false,
  onClose,
  onNext,
  onPrev,
  onCta,
  waHref,
}) {
  const story = stories[index];
  const nextRef = useRef(onNext);
  nextRef.current = onNext;

  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;

  const [mounted, setMounted] = useState(false);
  // Le son reste coupé au départ (lecture automatique autorisée), un appui le remet.
  const [muted, setMuted] = useState(true);
  const [timeLeft, setTimeLeft] = useState("");
  const barRef = useRef(null);
  const elapsedRef = useRef(0);
  const videoRef = useRef(null);
  const startY = useRef(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Progression des images : pilotée en JS pour pouvoir mettre en pause.
  useEffect(() => {
    elapsedRef.current = 0;
    setTimeLeft("");
    if (barRef.current) barRef.current.style.transform = "scaleX(0)";
    if (!story || story.video_url) return undefined;

    let raf = 0;
    let last = performance.now();
    const tick = (now) => {
      if (!pausedRef.current) {
        elapsedRef.current += now - last;
        const p = Math.min(1, elapsedRef.current / DURATION);
        if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
        if (p >= 1) {
          nextRef.current?.();
          return;
        }
      }
      last = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [index, story?.id, story?.video_url]);

  // Pause / reprise de la vidéo.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (paused) video.pause();
    else video.play().catch(() => {});
  }, [paused, index]);

  // Navigation au clavier.
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "ArrowRight") onNext?.();
      else if (event.key === "ArrowLeft") onPrev?.();
      else if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onNext, onPrev, onClose]);

  // Plein écran : on empêche la page derrière de défiler.
  useEffect(() => {
    if (contained || !mounted || typeof document === "undefined") return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [contained, mounted]);

  if (!story) return null;

  const whatsapp = waHref?.(story) || "";

  const handleDown = (event) => {
    startY.current = event.clientY;
    setPaused(true);
  };

  const handleUp = (event) => {
    const dy = startY.current === null ? 0 : event.clientY - startY.current;
    startY.current = null;
    if (dy > SWIPE_CLOSE) {
      onClose?.();
      return;
    }
    setPaused(false);
  };

  const handleCancel = () => {
    startY.current = null;
    setPaused(false);
  };

  const viewer = (
    <div
      className={cn(
        contained
          ? "absolute inset-0 z-50"
          : "fixed inset-0 z-[999] h-[100dvh] w-full overflow-hidden bg-black"
      )}
      role="dialog"
      aria-modal="true"
      aria-label={story.title}
      onPointerDown={handleDown}
      onPointerUp={handleUp}
      onPointerCancel={handleCancel}
      onPointerLeave={handleCancel}
      style={{ touchAction: "none" }}
    >
      <div className="relative h-full w-full overflow-hidden bg-black">
        {story.video_url ? (
          <video
            key={story.id || story.video_url}
            ref={videoRef}
            poster={story.image || undefined}
            autoPlay
            muted={muted}
            playsInline
            preload="metadata"
            onTimeUpdate={(event) => {
              const video = event.currentTarget;
              if (!video.duration || !barRef.current) return;
              barRef.current.style.transform = `scaleX(${Math.min(1, video.currentTime / video.duration)})`;
              if (video.duration > 20) setTimeLeft(clock(video.duration - video.currentTime));
            }}
            onEnded={() => nextRef.current?.()}
            className="absolute inset-0 h-full w-full object-cover"
          >
            {cloudinaryVideo(story.video_url) ? <source src={cloudinaryVideo(story.video_url)} type="video/mp4" /> : null}
            <source src={story.video_url} />
          </video>
        ) : story.image ? (
          <Image src={story.image} alt={story.title} fittingType="fill" className="absolute inset-0 h-full w-full" />
        ) : null}
        <span className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/10 to-black/95" />

        <div
          className={cn(
            "absolute inset-x-0 top-0 z-20 flex gap-1 px-3",
            "pt-[max(0.75rem,env(safe-area-inset-top))]"
          )}
        >
          {stories.map((item, i) => (
            <span key={item.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
              {i === index ? (
                <span
                  ref={barRef}
                  className="block h-full origin-left rounded-full bg-white"
                  style={{ transform: "scaleX(0)" }}
                />
              ) : (
                <span className={cn("block h-full rounded-full bg-white", i < index ? "w-full" : "w-0")} />
              )}
            </span>
          ))}
        </div>

        <div className="absolute inset-x-3 top-[max(1.75rem,calc(env(safe-area-inset-top)+1rem))] z-20 flex items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full ring-2 ring-white/80">
            {business?.logo ? (
              <Image src={business.logo} alt="" fittingType="fill" className="h-full w-full" />
            ) : (
              <span className="flex h-full w-full items-center justify-center bg-[#E5242A] text-[11px] font-extrabold text-white">
                {(business?.name || "S")[0]}
              </span>
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12px] font-bold text-white">{business?.name || "Saly Boutik"}</span>
            <span className="block text-[9.5px] font-medium text-white/70">
              {TYPE_LABELS[story.type] || "Story"} · {sinceLabel(story.starts_at || story.created_date)}
            </span>
          </span>
          {story.video_url ? (
            <>
              {timeLeft ? <span className="text-[10.5px] font-bold tabular-nums text-white/85">{timeLeft}</span> : null}
              <button
                type="button"
                onPointerDown={(event) => event.stopPropagation()}
                onPointerUp={(event) => event.stopPropagation()}
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? "Activer le son" : "Couper le son"}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur"
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
            </>
          ) : null}
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la story"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={onPrev}
          aria-label="Story précédente"
          className="absolute bottom-40 left-0 top-20 z-10 w-[35%]"
        />
        <button
          type="button"
          onClick={onNext}
          aria-label="Story suivante"
          className="absolute bottom-40 right-0 top-20 z-10 w-[65%]"
        />

        <div
          className={cn(
            "absolute inset-x-0 bottom-0 z-20 mx-auto w-full px-4",
            "pb-[max(1rem,env(safe-area-inset-bottom))]",
            !contained && "max-w-md"
          )}
        >
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-white",
              story.type === "FLASH" ? "bg-[#E5242A]" : "bg-white/20 backdrop-blur"
            )}
          >
            {story.type === "FLASH" && story.discount ? `-${story.discount}%` : TYPE_LABELS[story.type] || "Story"}
          </span>
          <h4 className="mt-1.5 font-display text-[18px] font-extrabold leading-tight text-white drop-shadow">
            {story.title}
          </h4>
          {story.description ? (
            <p className={cn("mt-1 text-[11.5px] leading-snug text-white/80", story.type === "TIPS" ? "line-clamp-6" : "line-clamp-3")}>{story.description}</p>
          ) : null}
          {story.price || story.promo_price ? (
            <p className="mt-1.5 flex items-baseline gap-1.5">
              {story.promo_price ? (
                <>
                  <span className="text-[15px] font-extrabold text-white">
                    {formatMoney(story.promo_price, business?.currency)}
                  </span>
                  <span className="text-[10px] text-white/60 line-through">
                    {formatMoney(story.price, business?.currency)}
                  </span>
                </>
              ) : (
                <span className="text-[15px] font-extrabold text-white">
                  {formatMoney(story.price, business?.currency)}
                </span>
              )}
            </p>
          ) : null}

          {story.ctaLabel ? (
            <button
              type="button"
              onClick={() => onCta?.(story, "cta")}
              className="mt-2.5 inline-flex min-h-10 w-full items-center justify-center rounded-lg bg-white px-3 text-[12.5px] font-extrabold text-[#111] transition-transform active:scale-[0.98]"
            >
              {story.ctaLabel}
            </button>
          ) : null}

          {whatsapp ? (
            <a
              href={whatsapp}
              target="_blank"
              rel="noreferrer"
              onClick={() => onCta?.(story, "wa")}
              className="mt-1.5 inline-flex min-h-9 w-full items-center justify-center rounded-lg border border-white/40 px-3 text-[12px] font-bold text-white"
            >
              Commander sur WhatsApp
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );

  if (contained) return viewer;
  if (!mounted) return null;
  return createPortal(viewer, document.body);
}

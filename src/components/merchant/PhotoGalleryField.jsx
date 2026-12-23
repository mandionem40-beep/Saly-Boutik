import { useEffect, useRef, useState } from "react";
import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Loader2,
  RefreshCw,
  Star,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Image } from "@/components/ui/image";
import { cn } from "@/lib/utils";

const fileKey = (file) => `${file.name}-${file.size}-${file.lastModified}`;

/**
 * Photos d'un contenu : aperçu immédiat, envoi séquentiel, état par photo,
 * réessai, choix de la photo principale, remplacement, réorganisation et
 * suppression. Le parent est prévenu tant qu'un envoi est en cours.
 */
export default function PhotoGalleryField({
  image = "",
  images = [],
  onChange,
  onUpload,
  limit = 5,
  label = "Photos du contenu",
  onBusyChange,
}) {
  const [pending, setPending] = useState([]);
  const cameraRef = useRef(null);
  const galleryRef = useRef(null);
  const replaceRef = useRef(null);
  const seen = useRef(new Set());
  const pendingRef = useRef(pending);
  pendingRef.current = pending;
  const latest = useRef({ image, images });
  latest.current = { image, images };

  useEffect(
    () => () => {
      pendingRef.current.forEach((item) => item.preview && URL.revokeObjectURL(item.preview));
    },
    []
  );

  const gallery = images.filter(Boolean);
  const total = (image ? 1 : 0) + gallery.length;
  const remaining = Math.max(0, limit - total);
  const uploading = pending.filter((item) => item.status === "uploading").length;
  const busy = uploading > 0;

  useEffect(() => {
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);

  const commit = (next) => {
    latest.current = next;
    onChange(next);
  };

  const dropPending = (id) => {
    setPending((list) => {
      const found = list.find((entry) => entry.id === id);
      if (found?.preview) URL.revokeObjectURL(found.preview);
      if (found) seen.current.delete(found.key);
      return list.filter((entry) => entry.id !== id);
    });
  };

  const uploadOne = async (item) => {
    setPending((list) =>
      list.map((entry) => (entry.id === item.id ? { ...entry, status: "uploading", error: "" } : entry))
    );
    try {
      const url = await onUpload(item.file);
      if (!url) throw new Error("L'envoi n'a pas abouti. Réessayez.");
      const current = latest.current;
      const next =
        item.target === "main"
          ? { image: url, images: [...current.images.filter(Boolean)] }
          : current.image
            ? { image: current.image, images: [...current.images.filter(Boolean), url] }
            : { image: url, images: [...current.images.filter(Boolean)] };
      commit(next);
      dropPending(item.id);
      toast.success("Photo enregistrée");
      return url;
    } catch (err) {
      const message = err?.message || "Envoi de la photo impossible";
      setPending((list) =>
        list.map((entry) => (entry.id === item.id ? { ...entry, status: "error", error: message } : entry))
      );
      toast.error(message);
      return null;
    }
  };

  const queue = (files, target = "auto") => {
    const accepted = Array.from(files || []).filter((file) => String(file.type || "").startsWith("image/"));
    if (!accepted.length) return;
    const room = target === "main" ? 1 : Math.max(0, remaining - uploading);
    const created = [];
    accepted.slice(0, room).forEach((file) => {
      const key = fileKey(file);
      if (seen.current.has(key)) return;
      seen.current.add(key);
      created.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        key,
        file,
        preview: URL.createObjectURL(file),
        status: "uploading",
        error: "",
        target,
      });
    });
    if (!created.length) {
      if (room === 0) toast.error("Limite de photos atteinte pour votre forfait.");
      return;
    }
    setPending((prev) => [...prev, ...created]);
    (async () => {
      for (const item of created) {
        await uploadOne(item);
      }
    })();
  };

  const retry = (item) => uploadOne(item);

  const removePhoto = (url) => {
    if (url === image) {
      const [next, ...rest] = gallery;
      commit({ image: next || "", images: rest });
      return;
    }
    commit({ image, images: gallery.filter((entry) => entry !== url) });
  };

  const setMain = (url) => {
    if (url === image) return;
    commit({ image: url, images: [image, ...gallery.filter((entry) => entry !== url)].filter(Boolean) });
  };

  const move = (url, direction) => {
    const list = [...gallery];
    const index = list.indexOf(url);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    commit({ image, images: list });
  };

  const thumbs = [...(image ? [{ url: image, main: true }] : []), ...gallery.map((url) => ({ url, main: false }))];

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
        <span className={cn("text-[10.5px] font-semibold", remaining === 0 ? "text-[#991B1B]" : "text-muted-foreground")}>
          {total}/{limit} photos
        </span>
      </div>

      <input
        ref={cameraRef}
        type="file"
        accept="image/*,.heic,.heif,.tif,.tiff,.svg,.bmp,.ico,.avif,.jfif"
        capture="environment"
        className="hidden"
        onChange={(event) => {
          queue(event.target.files);
          event.target.value = "";
        }}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*,.heic,.heif,.tif,.tiff,.svg,.bmp,.ico,.avif,.jfif"
        multiple
        className="hidden"
        onChange={(event) => {
          queue(event.target.files);
          event.target.value = "";
        }}
      />
      <input
        ref={replaceRef}
        type="file"
        accept="image/*,.heic,.heif,.tif,.tiff,.svg,.bmp,.ico,.avif,.jfif"
        className="hidden"
        onChange={(event) => {
          queue(event.target.files, "main");
          event.target.value = "";
        }}
      />

      <div className="mt-1.5 grid grid-cols-3 gap-2 sm:grid-cols-4">
        {thumbs.map((thumb) => (
          <div
            key={thumb.url}
            className={cn(
              "relative aspect-square overflow-hidden rounded-lg border bg-[#F8F9FA]",
              thumb.main ? "border-[#E5242A]" : "border-[#E5E7EB]"
            )}
          >
            <Image src={thumb.url} alt="" fittingType="fit" loading="lazy" className="h-full w-full" />
            {thumb.main ? (
              <span className="absolute left-1 top-1 rounded bg-[#E5242A] px-1 py-0.5 text-[8px] font-bold text-white">
                Principale
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setMain(thumb.url)}
                aria-label="Choisir comme photo principale"
                className="absolute left-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-white/90 text-[#111]"
              >
                <Star className="h-2.5 w-2.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => removePhoto(thumb.url)}
              aria-label="Supprimer la photo"
              className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-white/90 text-[#991B1B]"
            >
              <X className="h-3 w-3" />
            </button>
            {!thumb.main && gallery.length > 1 && (
              <span className="absolute inset-x-0 bottom-0 flex justify-between bg-white/85">
                <button
                  type="button"
                  onClick={() => move(thumb.url, -1)}
                  aria-label="Déplacer la photo avant"
                  className="flex h-5 flex-1 items-center justify-center text-[#111]"
                >
                  <ChevronLeft className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => move(thumb.url, 1)}
                  aria-label="Déplacer la photo après"
                  className="flex h-5 flex-1 items-center justify-center text-[#111]"
                >
                  <ChevronRight className="h-3 w-3" />
                </button>
              </span>
            )}
          </div>
        ))}

        {pending.map((item) => (
          <div
            key={item.id}
            className={cn(
              "relative aspect-square overflow-hidden rounded-lg border bg-[#F8F9FA]",
              item.status === "error" ? "border-[#FCA5A5]" : "border-[#E5E7EB]"
            )}
          >
            <img src={item.preview} alt="" className="h-full w-full object-cover opacity-60" />
            <span className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 px-1 text-center">
              {item.status === "uploading" ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-[#111]" />
                  <span className="text-[8.5px] font-semibold text-[#111]">Envoi…</span>
                </>
              ) : (
                <>
                  <span className="line-clamp-2 text-[8px] font-semibold leading-tight text-[#991B1B]">{item.error}</span>
                  <button
                    type="button"
                    onClick={() => retry(item)}
                    className="inline-flex items-center gap-0.5 rounded bg-[#111] px-1 py-0.5 text-[8px] font-bold text-white"
                  >
                    <RefreshCw className="h-2 w-2" /> Réessayer
                  </button>
                  <button
                    type="button"
                    onClick={() => dropPending(item.id)}
                    className="text-[8px] font-semibold text-[#4A4A4A] underline"
                  >
                    Retirer
                  </button>
                </>
              )}
            </span>
            {item.status === "uploading" && (
              <span className="absolute inset-x-0 bottom-0 h-1 overflow-hidden bg-[#E5E7EB]">
                <span className="block h-full w-1/2 animate-pulse rounded-full bg-[#E5242A]" />
              </span>
            )}
          </div>
        ))}

        {remaining > 0 && (
          <button
            type="button"
            onClick={() => galleryRef.current?.click()}
            disabled={busy}
            className="flex aspect-square flex-col items-center justify-center gap-0.5 rounded-lg border border-dashed border-[#D1D5DB] bg-[#F8F9FA] text-[9.5px] font-semibold text-[#4A4A4A] disabled:opacity-50"
          >
            <ImagePlus className="h-4 w-4" />
            Ajouter
          </button>
        )}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => cameraRef.current?.click()}
          disabled={remaining === 0 || busy}
          className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-[#111] px-2.5 text-[11.5px] font-semibold text-white disabled:opacity-40"
        >
          <Camera className="h-3.5 w-3.5" /> Prendre une photo
        </button>
        {image && (
          <button
            type="button"
            onClick={() => replaceRef.current?.click()}
            disabled={busy}
            className="btn-glass inline-flex min-h-9 items-center gap-1 rounded-full border border-[#E5E7EB] px-2.5 text-[11.5px] font-semibold text-[#111] disabled:opacity-40"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Remplacer
          </button>
        )}
        <span className="text-[10.5px] text-muted-foreground">
          {remaining === 0
            ? "Limite de photos atteinte pour votre forfait."
            : `Encore ${remaining} photo${remaining > 1 ? "s" : ""} possible${remaining > 1 ? "s" : ""}.`}
        </span>
      </div>

      {busy && (
        <p className="mt-1.5 flex items-center gap-1.5 rounded-lg bg-[#FEF3C7] px-2 py-1 text-[10.5px] font-semibold text-[#92400E]">
          <Loader2 className="h-3 w-3 animate-spin" /> Envoi des photos en cours, patientez avant d'enregistrer.
        </p>
      )}
      {remaining === 0 && (
        <p className="mt-1 text-[10.5px] font-medium text-[#991B1B]">
          Vos photos déjà enregistrées restent en ligne. Passez à un forfait supérieur pour en ajouter d'autres.
        </p>
      )}
      {thumbs.length > 0 && (
        <p className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground">
          <Check className="h-2.5 w-2.5 text-[#166534]" /> Touchez l'étoile pour choisir la photo principale, les flèches
          pour changer l'ordre.
        </p>
      )}
    </div>
  );
}

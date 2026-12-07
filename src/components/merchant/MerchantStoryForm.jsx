import { useState } from "react";
import { Loader2, Upload, X } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Image } from "@/components/ui/image";
import { STORY_DURATION_MAP, STORY_TYPE_LABELS } from "@/lib/plan-limits";
import { compressImage } from "@/lib/image-compress";
import { uploadErrorMessage } from "@/lib/upload-error";
import { saveMerchantStory } from "@/lib/merchant-space-fns";

const inputClass =
  "mt-1 min-h-11 w-full rounded-lg border border-[#E5E7EB] px-3 text-base text-[#111] outline-none focus:border-[#E5242A] sm:text-sm";
const labelClass = "text-[11px] font-semibold uppercase tracking-wide text-muted-foreground";

export default function MerchantStoryForm({ story, plan, products = [], onClose, onSaved }) {
  const [form, setForm] = useState({
    type: story?.type || plan.story_types?.[0] || "FLASH",
    title: story?.title || "",
    description: story?.description || "",
    media_type: story?.media_type || "image",
    image: story?.image || "",
    video_url: story?.video_url || "",
    media_size_mb: story?.media_size_mb || 0,
    media_duration: story?.media_duration || 0,
    product_id: story?.product_id || "",
    price: story?.price ?? "",
    promo_price: story?.promo_price ?? "",
    cta_label: story?.cta_label || "",
    cta_url: story?.cta_url || "",
    duration_key: story?.duration_key || plan.story_durations?.[0] || "24h",
    ends_at: "",
    status: story?.status === "DISABLED" ? "DISABLED" : "ACTIVE",
  });
  const [uploading, setUploading] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const set = (key) => (event) => setForm((f) => ({ ...f, [key]: event.target.value }));

  const upload = async (event, kind) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const sizeMb = Math.round((file.size / (1024 * 1024)) * 10) / 10;
    const limit = kind === "video" ? plan.max_story_video_mb : plan.max_image_mb;
    if (limit > 0 && sizeMb > limit) {
      setError(`Fichier trop volumineux : ${limit} Mo maximum pour votre forfait.`);
      return;
    }
    setError("");
    setUploading(kind);
    try {
      let payload = file;
      if (kind === "image") {
        const prepared = await compressImage(file, { max: 1600, quality: 0.85 });
        const bytes = Uint8Array.from(atob(prepared.dataUrl.split(",")[1]), (c) => c.charCodeAt(0));
        payload = new File([bytes], prepared.name, { type: "image/jpeg" });
      }
      const { file_url } = await base44.integrations.Core.UploadPublicFile({ file: payload });
      setForm((f) => ({
        ...f,
        [kind === "video" ? "video_url" : "image"]: file_url,
        media_type: kind === "video" ? "video" : f.media_type,
        media_size_mb: sizeMb,
      }));
    } catch (err) {
      setError(uploadErrorMessage(err));
    } finally {
      setUploading("");
    }
  };

  const submit = async () => {
    setError("");
    setBusy(true);
    try {
      await saveMerchantStory({
        data: {
          id: story?.id,
          story: {
            ...form,
            price: Number(form.price) || 0,
            promo_price: Number(form.promo_price) || 0,
            media_duration: Number(form.media_duration) || 0,
          },
        },
      });
      await onSaved?.();
    } catch (err) {
      setError(err?.message || "Enregistrement impossible.");
    } finally {
      setBusy(false);
    }
  };

  const durations = plan.story_durations || ["24h"];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-4 sm:rounded-2xl">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[15px] font-extrabold text-[#111]">
            {story ? "Modifier la Story" : "Nouvelle Story"}
          </h2>
          <button type="button" onClick={onClose} aria-label="Fermer" className="text-muted-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Type</label>
            <select value={form.type} onChange={set("type")} className={inputClass}>
              {(plan.story_types || []).map((value) => (
                <option key={value} value={value}>
                  {STORY_TYPE_LABELS[value] || value}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Durée</label>
            <select value={form.duration_key} onChange={set("duration_key")} className={inputClass}>
              {durations.map((value) => (
                <option key={value} value={value}>
                  {STORY_DURATION_MAP[value]?.label || value}
                </option>
              ))}
            </select>
          </div>

          {form.duration_key === "custom" && (
            <div className="sm:col-span-2">
              <label className={labelClass}>Fin de publication</label>
              <input type="datetime-local" value={form.ends_at} onChange={set("ends_at")} className={inputClass} />
            </div>
          )}

          <div className="sm:col-span-2">
            <label className={labelClass}>Titre</label>
            <input value={form.title} onChange={set("title")} placeholder="Offre du jour" className={inputClass} />
          </div>

          <div className="sm:col-span-2">
            <label className={labelClass}>Description (optionnelle)</label>
            <textarea value={form.description} onChange={set("description")} rows={2} className={`${inputClass} py-2`} />
          </div>

          <div className="sm:col-span-2">
            <label className={labelClass}>Visuel</label>
            <div className="mt-1 flex items-center gap-3">
              <span className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-[#E5E7EB] bg-[#F8F9FA]">
                {form.image ? <Image src={form.image} alt="" fittingType="fit" className="h-full w-full" /> : null}
              </span>
              <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-[#E5E7EB] px-3 text-[12px] font-semibold text-[#111]">
                {uploading === "image" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                Image
                <input type="file" accept="image/*" className="hidden" onChange={(e) => upload(e, "image")} />
              </label>
              {plan.allow_videos && (
                <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-[#E5E7EB] px-3 text-[12px] font-semibold text-[#111]">
                  {uploading === "video" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                  Vidéo
                  <input type="file" accept="video/*" className="hidden" onChange={(e) => upload(e, "video")} />
                </label>
              )}
            </div>
            <p className="mt-1 text-[10.5px] text-muted-foreground">
              Image {plan.max_image_mb} Mo max
              {plan.allow_videos ? ` · Vidéo ${plan.max_story_video_mb} Mo max` : " · Vidéos non incluses dans votre forfait"}
            </p>
          </div>

          <div>
            <label className={labelClass}>Prix initial</label>
            <input value={form.price} onChange={set("price")} inputMode="numeric" className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Prix promotionnel</label>
            <input value={form.promo_price} onChange={set("promo_price")} inputMode="numeric" className={inputClass} />
          </div>

          <div className="sm:col-span-2">
            <label className={labelClass}>Produit lié (optionnel)</label>
            <select value={form.product_id} onChange={set("product_id")} className={inputClass}>
              <option value="">Aucun produit</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelClass}>Texte du bouton</label>
            <input value={form.cta_label} onChange={set("cta_label")} placeholder="Voir le produit" className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Lien du bouton</label>
            <input value={form.cta_url} onChange={set("cta_url")} placeholder="https://…" className={inputClass} />
          </div>

          <div className="sm:col-span-2">
            <label className="flex items-center gap-2 text-[12px] font-medium text-[#111]">
              <input
                type="checkbox"
                checked={form.status === "ACTIVE"}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.checked ? "ACTIVE" : "DRAFT" }))}
                className="h-4 w-4 accent-[#E5242A]"
              />
              Publier immédiatement sur ma vitrine
            </label>
          </div>
        </div>

        {error && (
          <p className="mt-3 rounded-lg bg-[#FEE2E2] px-3 py-2 text-[12px] font-medium text-[#991B1B]">{error}</p>
        )}

        <button
          type="button"
          onClick={submit}
          disabled={busy}
          className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#E5242A] px-4 text-sm font-semibold text-white disabled:opacity-50"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          {story ? "Enregistrer" : "Publier la Story"}
        </button>
      </div>
    </div>
  );
}

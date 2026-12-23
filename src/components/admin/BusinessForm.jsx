import { useState } from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import ImageUpload from "@/components/admin/ImageUpload";
import { slugify } from "@/lib/format";
import { ACTIVITIES, DISPLAY_MODES, activityByKey } from "@/lib/activity-config";

const FIELDS = [
  ["name", "Nom du commerce"],
  ["category", "Secteur (texte libre)"],
  ["phone", "Téléphone"],
  ["whatsapp", "WhatsApp (numéro)"],
  ["whatsapp_group", "Lien du groupe WhatsApp"],
  ["instagram", "Instagram (URL)"],
  ["facebook", "Facebook (URL)"],
  ["tiktok", "TikTok (URL)"],
  ["snapchat", "Snapchat (URL)"],
  ["email", "Email"],
  ["website", "Site web"],
  ["address", "Adresse"],
  ["maps_url", "Lien Google Maps"],
  ["hours", "Horaires"],
  ["catalog_title", "Titre du catalogue"],
];

const KEYS = [
  "name", "slug", "category", "description", "logo", "cover_image", "phone", "whatsapp", "whatsapp_group",
  "instagram", "facebook", "tiktok", "snapchat", "email", "website", "address", "maps_url", "hours",
  "catalog_title", "internal_notes", "activity_category", "section_label", "cta_label", "display_mode",
];

const labelClass = "text-[11px] font-semibold uppercase tracking-wide text-muted-foreground";
const smallInput =
  "mt-0.5 min-h-10 w-full rounded-lg border border-[#E5E7EB] px-2.5 text-base outline-none focus:border-[#E5242A] sm:text-[13px]";

export default function BusinessForm({ business, onSaved }) {
  const [form, setForm] = useState(() => ({
    ...Object.fromEntries(KEYS.map((key) => [key, business[key] || ""])),
    status: business.status || "DRAFT",
  }));
  const activity = activityByKey(form.activity_category);
  const [saving, setSaving] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const save = async (status) => {
    if (!form.name.trim()) {
      toast.error("Le nom du commerce est obligatoire.");
      return;
    }
    setSaving(true);
    try {
      const nextStatus = status || form.status;
      const payload = {
        ...form,
        slug: slugify(form.slug || form.name),
        status: nextStatus,
        page_status:
          nextStatus === "PUBLISHED" ? "PUBLISHED" : nextStatus === "INACTIVE" ? "SUSPENDED" : business.page_status || "DRAFT",
        published_at: nextStatus === "PUBLISHED" ? new Date().toISOString() : business.published_at || null,
      };
      await base44.entities.Business.update(business.id, payload);
      setForm((f) => ({ ...f, status: payload.status, slug: payload.slug }));
      toast.success("Page enregistrée");
      onSaved?.();
    } catch (err) {
      toast.error(err?.message || "Enregistrement impossible (adresse déjà utilisée ?)");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-sm font-extrabold uppercase tracking-wide text-muted-foreground">
          Informations de la page
        </h2>
        <span className="text-[11px] text-muted-foreground">/b/{form.slug}</span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className={labelClass}>Adresse de la page</label>
          <div className="mt-1 flex items-center gap-1.5">
            <span className="text-sm text-muted-foreground">/b/</span>
            <input
              value={form.slug}
              onChange={(e) => setForm((f) => ({ ...f, slug: slugify(e.target.value) }))}
              className="min-h-11 flex-1 rounded-lg border border-[#E5E7EB] px-3 text-base outline-none focus:border-[#E5242A] sm:text-sm"
            />
          </div>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-3 sm:col-span-2">
          <label className={labelClass}>Catégorie d'activité</label>
          <select
            value={form.activity_category}
            onChange={(e) =>
              setForm((f) => ({ ...f, activity_category: e.target.value, item_type: activityByKey(e.target.value).item_type }))
            }
            className="mt-1 min-h-11 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-base outline-none focus:border-[#E5242A] sm:text-sm"
          >
            <option value="">Non définie (commerce général)</option>
            {ACTIVITIES.map((a) => (
              <option key={a.key} value={a.key}>
                {a.label}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
            Section « {activity.section_label} » · bouton « {activity.cta_label} » · contenus «{" "}
            {activity.item_type === "dish"
              ? "plats"
              : activity.manager_title.replace("Gestion de mes ", "").replace("Gestion de mon ", "")}{" "}
            »
          </p>

          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            <div>
              <label className="text-[10px] font-medium text-muted-foreground">Nom de la section</label>
              <input value={form.section_label} onChange={set("section_label")} placeholder={activity.section_label} className={smallInput} />
            </div>
            <div>
              <label className="text-[10px] font-medium text-muted-foreground">Bouton principal</label>
              <input value={form.cta_label} onChange={set("cta_label")} placeholder={activity.cta_label} className={smallInput} />
            </div>
            <div>
              <label className="text-[10px] font-medium text-muted-foreground">Affichage</label>
              <select value={form.display_mode} onChange={set("display_mode")} className={`${smallInput} bg-white px-2`}>
                <option value="">Par défaut ({DISPLAY_MODES.find((d) => d.value === activity.display)?.label})</option>
                {DISPLAY_MODES.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <p className="mt-1.5 text-[10.5px] text-muted-foreground">Catégories suggérées : {activity.categories.join(" · ")}</p>
        </div>

        {FIELDS.map(([key, label]) => (
          <div key={key} className={key === "name" || key === "whatsapp_group" ? "sm:col-span-2" : ""}>
            <label className={labelClass}>{label}</label>
            <input
              value={form[key]}
              onChange={set(key)}
              className="mt-1 min-h-11 w-full rounded-lg border border-[#E5E7EB] px-3 text-base outline-none focus:border-[#E5242A] sm:text-sm"
            />
          </div>
        ))}

        <div className="sm:col-span-2">
          <label className={labelClass}>Description</label>
          <textarea
            value={form.description}
            onChange={set("description")}
            rows={3}
            className="mt-1 w-full rounded-lg border border-[#E5E7EB] p-3 text-base outline-none focus:border-[#E5242A] sm:text-sm"
          />
        </div>

        <ImageUpload label="Logo" value={form.logo} onChange={(v) => setForm((f) => ({ ...f, logo: v }))} />
        <ImageUpload label="Image de couverture" value={form.cover_image} onChange={(v) => setForm((f) => ({ ...f, cover_image: v }))} />

        <div className="sm:col-span-2">
          <label className={labelClass}>Notes internes (non publiques)</label>
          <textarea
            value={form.internal_notes}
            onChange={set("internal_notes")}
            rows={2}
            className="mt-1 w-full rounded-lg border border-[#E5E7EB] p-3 text-base outline-none focus:border-[#E5242A] sm:text-sm"
          />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => save()}
          disabled={saving}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#111] px-4 text-sm font-semibold text-white disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Enregistrer
        </button>
        {form.status !== "PUBLISHED" ? (
          <button
            type="button"
            onClick={() => save("PUBLISHED")}
            disabled={saving}
            className="btn-brand inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold text-white disabled:opacity-50"
          >
            Publier la page
          </button>
        ) : (
          <button
            type="button"
            onClick={() => save("INACTIVE")}
            disabled={saving}
            className="btn-glass inline-flex min-h-11 items-center rounded-full border border-[#E5E7EB] px-4 text-sm font-semibold text-[#991B1B] disabled:opacity-50"
          >
            Désactiver
          </button>
        )}
      </div>
    </div>
  );
}

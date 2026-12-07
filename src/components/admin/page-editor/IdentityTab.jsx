import Field from "./Field";
import ImageUpload from "@/components/admin/ImageUpload";
import { BANNER_EFFECTS } from "@/lib/business-page";
import { cn } from "@/lib/utils";
import PaletteStudio from "@/components/palette/PaletteStudio";

export default function IdentityTab({ config, onChange }) {
  const set = (key) => (value) => onChange({ ...config, [key]: value });

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nom du commerce" value={config.name} onChange={set("name")} />
        <Field
          label="Adresse de la page"
          value={config.slug}
          onChange={(v) => set("slug")(v.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
          hint={`Page publique : /b/${config.slug || "..."}`}
        />
        <Field label="Slogan" value={config.tagline} onChange={set("tagline")} placeholder="Mode, élégance et style" />
        <Field label="Badge de la bannière" value={config.banner_badge} onChange={set("banner_badge")} placeholder="Qualité • Prix compétitifs" />
        <Field label="Catégorie" value={config.category} onChange={set("category")} placeholder="Prêt-à-porter" />
        <Field label="Ville" value={config.city} onChange={set("city")} placeholder="Dakar" />
        <Field label="Titre du catalogue" value={config.catalog_title} onChange={set("catalog_title")} placeholder="Notre catalogue" />
      </div>

      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Effet de la photo de couverture</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {BANNER_EFFECTS.map((effect) => (
            <button
              key={effect.value}
              type="button"
              onClick={() => set("banner_effect")(effect.value)}
              className={cn(
                "min-h-9 rounded-full px-3 text-[12px] font-semibold",
                (config.banner_effect || "vignette") === effect.value ? "bg-[#111] text-white" : "bg-[#F5F6F8] text-[#4A4A4A]"
              )}
            >
              {effect.label}
            </button>
          ))}
        </div>
      </div>

      <Field label="Description" value={config.description} onChange={set("description")} textarea rows={3} />

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Téléphone" value={config.phone} onChange={set("phone")} inputMode="tel" />
        <Field label="WhatsApp (numéro)" value={config.whatsapp} onChange={set("whatsapp")} inputMode="tel" />
        <Field label="Adresse" value={config.address} onChange={set("address")} />
        <Field label="Horaires" value={config.hours} onChange={set("hours")} placeholder="Lun-Sam · 9h-20h" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <ImageUpload label="Logo du commerce" value={config.logo} onChange={set("logo")} />
        <ImageUpload label="Photo de couverture" value={config.cover_image} onChange={set("cover_image")} />
      </div>

      <PaletteStudio
        logo={config.logo}
        cover={config.cover_image}
        name={config.name}
        activity={config.activity_category || config.category}
        theme={config.theme}
        onApply={(patch) => onChange({ ...config, theme: { ...config.theme, ...patch } })}
      />

      <label className="flex items-center gap-2 text-[13px] font-medium text-[#111]">
        <input type="checkbox" checked={!!config.verified} onChange={(e) => set("verified")(e.target.checked)} className="h-4 w-4 accent-[#E5242A]" />
        Afficher le badge de vérification
      </label>
    </div>
  );
}

import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import MerchantImageUpload from "@/components/merchant/MerchantImageUpload";
import PaletteStudio from "@/components/palette/PaletteStudio";
import AutoPaletteToggle from "@/components/merchant/AutoPaletteToggle";
import { updateMyBusiness } from "@/lib/server-fns";
import { buildPageUrl } from "@/lib/format";

const inputClass =
  "mt-1 min-h-11 w-full rounded-lg border border-[#E5E7EB] px-3 text-base outline-none focus:border-[#E5242A] sm:text-[13px]";

const GROUPS = [
  {
    title: "Identité du commerce",
    fields: [
      ["name", "Nom du commerce", "text"],
      ["tagline", "Slogan", "text"],
      ["description", "Description", "textarea"],
      ["category", "Catégorie", "text"],
      ["city", "Ville", "text"],
    ],
  },
  {
    title: "Contact et localisation",
    fields: [
      ["phone", "Téléphone", "text"],
      ["email", "Email", "text"],
      ["address", "Adresse", "text"],
      ["maps_url", "Lien Google Maps", "text"],
    ],
  },
  {
    title: "Réseaux sociaux",
    fields: [
      ["instagram", "Instagram (URL)", "text"],
      ["facebook", "Facebook (URL)", "text"],
      ["tiktok", "TikTok (URL)", "text"],
      ["snapchat", "Snapchat (URL)", "text"],
      ["youtube", "YouTube (URL)", "text"],
      ["linkedin", "LinkedIn (URL)", "text"],
      ["telegram", "Telegram (URL)", "text"],
      ["messenger", "Messenger (URL)", "text"],
      ["pinterest", "Pinterest (URL)", "text"],
      ["x_account", "X / Twitter (URL)", "text"],
    ],
  },
];

const INITIAL = (business) =>
  Object.fromEntries(
    [
      ...GROUPS.flatMap((group) => group.fields.map(([key]) => key)),
      "logo",
      "cover_image",
      "theme_preset",
      "primary_color",
      "secondary_color",
      "accent_color",
      "background_color",
      "text_color",
      "button_color",
    ].map((key) => [key, business?.[key] || ""])
  );

/** Personnalisation de la page publique par le commerçant. */
export default function PageSettingsForm({ business, onSaved }) {
  const [form, setForm] = useState(() => INITIAL(business));
  const [busy, setBusy] = useState(false);
  const update = useServerFn(updateMyBusiness);
  const pageUrl = business?.slug ? buildPageUrl(business.slug) : "";

  const set = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));

  const theme = {
    preset: form.theme_preset || "saly",
    primary: form.primary_color || "#E5242A",
    secondary: form.secondary_color || "#111111",
    accent: form.accent_color || "#E5242A",
    background: form.background_color || "#FFFFFF",
    text: form.text_color || "#111111",
    button_color: form.button_color || "#E5242A",
    button_style: "filled",
  };

  const applyTheme = (next) =>
    setForm((prev) => ({
      ...prev,
      theme_preset: next.preset ?? prev.theme_preset,
      primary_color: next.primary ?? prev.primary_color,
      secondary_color: next.secondary ?? prev.secondary_color,
      accent_color: next.accent ?? prev.accent_color,
      background_color: next.background ?? prev.background_color,
      text_color: next.text ?? prev.text_color,
      button_color: next.button_color ?? prev.button_color,
    }));

  const save = async () => {
    if (!form.name.trim()) {
      toast.error("Le nom du commerce est obligatoire.");
      return;
    }
    setBusy(true);
    try {
      await update({ data: { patch: form } });
      toast.success("Page mise à jour : les changements sont en ligne");
      await onSaved?.();
    } catch (err) {
      toast.error(err?.message || "Enregistrement impossible");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <MerchantImageUpload businessId={business?.id} label="Logo du commerce" value={form.logo} onChange={set("logo")} max={700} />
          <MerchantImageUpload
            businessId={business?.id}
            label="Photo de couverture"
            value={form.cover_image}
            onChange={set("cover_image")}
            max={1600}
          />
        </div>
      </div>

      {GROUPS.map((group) => (
        <div key={group.title} className="rounded-xl border border-[#E5E7EB] bg-white p-4">
          <p className="font-display text-[13px] font-bold text-[#111]">{group.title}</p>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {group.fields.map(([key, label, type]) => (
              <div key={key} className={type === "textarea" ? "sm:col-span-2" : ""}>
                <label className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</label>
                {type === "textarea" ? (
                  <textarea
                    value={form[key]}
                    onChange={(e) => set(key)(e.target.value)}
                    rows={3}
                    className="mt-1 w-full rounded-lg border border-[#E5E7EB] p-3 text-base outline-none focus:border-[#E5242A] sm:text-[13px]"
                  />
                ) : (
                  <input value={form[key]} onChange={(e) => set(key)(e.target.value)} className={inputClass} />
                )}
              </div>
            ))}
          </div>
        </div>
      ))}

      <PaletteStudio
        logo={form.logo}
        cover={form.cover_image}
        name={form.name}
        activity={business?.activity_category || form.category}
        theme={theme}
        onApply={applyTheme}
      />

      <AutoPaletteToggle business={business} theme={theme} onSaved={onSaved} />

      <p className="px-1 text-[10.5px] leading-relaxed text-muted-foreground">
        Le bandeau Saly Boutik et la navigation officielle restent affichés sur votre page, quelles que soient vos
        couleurs.
      </p>

      <div className="sticky bottom-20 z-10 flex flex-wrap gap-2 rounded-xl border border-[#E5E7EB] bg-white/95 p-2 backdrop-blur lg:bottom-2">
        <button
          type="button"
          onClick={save}
          disabled={busy}
          className="btn-brand inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full px-4 text-[13px] font-semibold text-white disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Enregistrer les
          modifications
        </button>
        <a
          href={pageUrl}
          target="_blank"
          rel="noreferrer"
          className="btn-glass inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#E5E7EB] px-4 text-[13px] font-semibold text-[#111]"
        >
          <ExternalLink className="h-4 w-4" /> Prévisualiser
        </a>
      </div>
    </div>
  );
}

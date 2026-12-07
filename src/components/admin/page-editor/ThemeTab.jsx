import { RotateCcw } from "lucide-react";
import { BUTTON_STYLES, DEFAULT_THEME, THEME_PRESETS } from "@/lib/business-page";
import { cn } from "@/lib/utils";
import PaletteStudio from "@/components/palette/PaletteStudio";

const COLORS = [
  ["primary", "Couleur principale"],
  ["secondary", "Couleur secondaire"],
  ["accent", "Couleur d'accentuation"],
  ["background", "Fond des sections"],
  ["text", "Couleur des textes"],
  ["button_color", "Boutons commerciaux"],
];

export default function ThemeTab({ config, onChange }) {
  const theme = config.theme;
  const setTheme = (patch) => onChange({ ...config, theme: { ...theme, ...patch } });

  return (
    <div className="space-y-5">
      <PaletteStudio
        logo={config.logo}
        cover={config.cover_image}
        name={config.name}
        activity={config.activity_category || config.category}
        theme={theme}
        onApply={setTheme}
      />

      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Palettes prédéfinies</p>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {THEME_PRESETS.map((preset) => (
            <button
              key={preset.key}
              type="button"
              onClick={() => setTheme({ ...preset, button_style: theme.button_style })}
              className={cn(
                "flex items-center gap-2 rounded-lg border p-2 text-left text-[11px] font-semibold transition-colors",
                theme.preset === preset.key ? "border-[#E5242A] bg-[#FFF5F5]" : "border-[#E5E7EB] bg-white hover:border-[#111]/25"
              )}
            >
              <span className="flex h-6 w-6 shrink-0 overflow-hidden rounded-full border border-black/5">
                <span className="h-full w-1/2" style={{ background: preset.primary }} />
                <span className="h-full w-1/2" style={{ background: preset.secondary }} />
              </span>
              <span className="truncate text-[#111]">{preset.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {COLORS.map(([key, label]) => (
          <div key={key} className="flex items-center gap-2 rounded-lg border border-[#E5E7EB] p-2">
            <input
              type="color"
              value={theme[key]}
              onChange={(e) => setTheme({ [key]: e.target.value })}
              className="h-9 w-10 cursor-pointer rounded border border-[#E5E7EB] bg-white"
              aria-label={label}
            />
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
              <input
                value={theme[key]}
                onChange={(e) => setTheme({ [key]: e.target.value })}
                className="w-full bg-transparent text-[12px] font-medium uppercase text-[#111] outline-none"
              />
            </div>
          </div>
        ))}
      </div>

      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Style des boutons</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {BUTTON_STYLES.map((style) => (
            <button
              key={style.value}
              type="button"
              onClick={() => setTheme({ button_style: style.value })}
              className={cn(
                "min-h-9 rounded-full px-3 text-[12px] font-semibold",
                theme.button_style === style.value ? "bg-[#111] text-white" : "bg-[#F5F6F8] text-[#4A4A4A]"
              )}
            >
              {style.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-start justify-between gap-3 rounded-lg bg-[#F8F9FA] p-3">
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          La bande supérieure, le logo, le slogan et la navigation inférieure Saly Boutik restent toujours aux couleurs
          officielles.
        </p>
        <button
          type="button"
          onClick={() => setTheme({ ...DEFAULT_THEME })}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#111]"
        >
          <RotateCcw className="h-3 w-3" /> Réinitialiser
        </button>
      </div>
    </div>
  );
}

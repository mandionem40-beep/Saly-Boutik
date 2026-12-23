import { useEffect, useMemo, useState } from "react";
import { Loader2, RefreshCw, SlidersHorizontal, Sparkles } from "lucide-react";
import { brandColors } from "@/lib/palette-from-image";
import { buildPalettes, themeFromPalette } from "@/lib/palette-generator";
import PaletteCard from "./PaletteCard";
import PalettePreview from "./PalettePreview";
import ColorTuner from "./ColorTuner";

/**
 * Studio de palettes universel : lit le logo et la couverture du commerçant,
 * propose automatiquement des identités visuelles cohérentes, permet d'en
 * générer d'autres, d'en choisir une et d'ajuster les couleurs.
 */
export default function PaletteStudio({ logo, cover, name, activity, theme, onApply }) {
  const imageKey = `${logo || ""}|${cover || ""}`;
  const [colors, setColors] = useState([]);
  const [seed, setSeed] = useState(0);
  const [loading, setLoading] = useState(true);
  const [tuning, setTuning] = useState(false);
  const [chosen, setChosen] = useState(null);

  // Analyse automatique dès qu'un logo ou une couverture est présent.
  useEffect(() => {
    let alive = true;
    setLoading(true);
    setSeed(0);
    setTuning(false);
    setChosen(null);
    brandColors(logo, cover, 6)
      .then((found) => {
        if (!alive) return;
        setColors(found);
        setLoading(false);
      })
      .catch(() => {
        if (!alive) return;
        setColors([]);
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [imageKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const proposals = useMemo(
    () => buildPalettes(colors, seed, { buttonStyle: theme?.button_style, activity }),
    [colors, seed, activity, theme?.button_style]
  );

  const activePalette =
    proposals.find((p) => p.primary === theme?.primary && p.background === theme?.background) || null;

  const business = { name, logo, cover_image: cover };
  const live = {
    primary: theme?.primary || "#E5242A",
    secondary: theme?.secondary || "#111111",
    accent: theme?.accent || "#E5242A",
    background: theme?.background || "#FFFFFF",
    text: theme?.text || "#111111",
    button_color: theme?.button_color || "#E5242A",
  };

  const applyPalette = (palette) => {
    setChosen(palette);
    setTuning(false);
    onApply(themeFromPalette(palette));
  };

  const regenerate = () => {
    setTuning(false);
    setSeed((value) => value + 1);
  };

  const resetToPalette = () => {
    const target = chosen || activePalette || proposals[0];
    if (target) onApply(themeFromPalette(target));
  };

  return (
    <section className="rounded-2xl border border-[#E5E7EB] bg-white p-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-start gap-1.5 font-display text-[13.5px] font-extrabold leading-snug text-[#111]">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#E5242A]" />
            Nous avons créé des palettes adaptées à votre identité visuelle
          </p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
            À partir de votre logo et de votre image de couverture, nous vous proposons des styles harmonieux pour
            rendre votre boutique plus belle et professionnelle.
          </p>
        </div>
        <button
          type="button"
          onClick={regenerate}
          disabled={loading}
          className="btn-brand inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[11.5px] font-semibold text-white disabled:opacity-60"
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
          Générer d'autres palettes
        </button>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_170px]">
        <div>
          {loading ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <div key={index} className="h-[132px] animate-pulse rounded-xl border border-[#E5E7EB] bg-[#F5F6F8]" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {proposals.map((palette) => (
                <PaletteCard
                  key={`${palette.key}-${seed}`}
                  palette={palette}
                  business={business}
                  active={activePalette?.key === palette.key && activePalette?.primary === palette.primary}
                  onSelect={applyPalette}
                />
              ))}
            </div>
          )}

          <p className="mt-2 text-[10.5px] leading-snug text-muted-foreground">
            {loading
              ? "Analyse de votre logo et de votre couverture…"
              : colors.length
              ? `${colors.length} couleurs relevées dans vos images. Cliquez sur une palette : l'aperçu se met à jour aussitôt.`
              : "Ajoutez un logo ou une photo de couverture pour des palettes encore plus proches de votre marque."}
          </p>
        </div>

        <div>
          <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Aperçu en direct</p>
          <PalettePreview palette={live} business={business} className="mt-1" />
        </div>
      </div>

      <button
        type="button"
        onClick={() => setTuning((value) => !value)}
        className="btn-glass mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#E5E7EB] px-3 text-[11.5px] font-semibold text-[#111]"
      >
        <SlidersHorizontal className="h-3.5 w-3.5" />
        {tuning ? "Masquer les réglages" : "Personnaliser les couleurs"}
      </button>

      {tuning ? (
        <ColorTuner
          theme={theme}
          onChange={(patch) => onApply(patch)}
          onReset={resetToPalette}
          canReset={!!(chosen || activePalette)}
        />
      ) : null}
    </section>
  );
}

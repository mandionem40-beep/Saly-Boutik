import { useMemo } from "react";
import { ambientTints } from "@/lib/smart-palette";

/**
 * Fond vivant : trois halos aux couleurs de la marque dérivent lentement et
 * changent de teinte dans la même famille de couleurs. Toujours derrière le
 * contenu, toujours lisible, figé si « réduire les animations » est activé.
 */
export default function LivingBackground({ theme, extra = [], intensity = 1, contained = false }) {
  const tints = useMemo(
    () => ambientTints([theme?.primary, theme?.accent, theme?.secondary, ...extra], theme?.background || "#FFFFFF"),
    [theme?.primary, theme?.accent, theme?.secondary, theme?.background, extra.join("|")], // eslint-disable-line react-hooks/exhaustive-deps
  );
  return (
    <div
      aria-hidden
      className={`sb-living pointer-events-none ${contained ? "absolute" : "fixed"} inset-0 overflow-hidden`}
      style={{ opacity: intensity }}
    >
      {tints.map((t, i) => (
        <span
          key={i}
          className={`sb-blob sb-blob-${i}`}
          style={{ background: `radial-gradient(circle at 50% 50%, ${t.css}, transparent 68%)` }}
        />
      ))}
      <span className="sb-grain" />
    </div>
  );
}

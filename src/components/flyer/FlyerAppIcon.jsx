import BrandIcon from "@/components/site/BrandIcon";

// Teintes de marque très douces : la pastille ressemble à une vraie icône d'app.
const TINTS = {
  whatsapp: "#E4FBF0",
  facebook: "#E7F0FE",
  instagram: "#FDEFF5",
  tiktok: "#EFEFF3",
  youtube: "#FFECEC",
  maps: "#EAF3FE",
  mail: "#FDECEC",
};

const GLYPH = {
  100: "h-[58px] w-[58px]",
  84: "h-[48px] w-[48px]",
  72: "h-[42px] w-[42px]",
};

/**
 * Icône d'application du flyer : pastille carrée arrondie teintée,
 * logo officiel net au centre, ombre douce.
 */
export default function FlyerAppIcon({ name, size = 100 }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.28),
        background: TINTS[name] || "#F3F4F6",
        border: "1px solid rgba(17,17,17,.06)",
        boxShadow: "0 12px 24px rgba(17,17,17,.10), inset 0 1px 0 rgba(255,255,255,.9)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      <BrandIcon name={name} className={GLYPH[size] || "h-[48px] w-[48px]"} />
    </div>
  );
}

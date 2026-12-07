import ImageField from "./ImageField";

// Étape 3 : logo et couverture. Facultatif, photos compressées automatiquement.
export default function StepImages({ form, update }) {
  return (
    <div className="space-y-5 rounded-2xl border border-[#E5E7EB] bg-white p-4">
      <ImageField
        label="Ton logo"
        hint="Format carré, fond simple"
        value={form.logo}
        onChange={(url) => update({ logo: url })}
        ratio="aspect-square"
        max={700}
      />
      <ImageField
        label="Ta photo de couverture"
        hint="Une belle photo de ton commerce"
        value={form.cover_image}
        onChange={(url) => update({ cover_image: url })}
        ratio="aspect-video"
        max={1600}
      />
      <p className="text-[11px] leading-snug text-muted-foreground">
        Sans photo, la vitrine reste propre : tes couleurs et ton nom suffisent.
      </p>
    </div>
  );
}

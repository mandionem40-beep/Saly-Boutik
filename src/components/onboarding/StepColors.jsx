import PaletteStudio from "@/components/palette/PaletteStudio";

// Étape 4 : le studio analyse le logo et la couverture, propose des palettes
// adaptées à l'identité du commerce, puis laisse ajuster les couleurs.
export default function StepColors({ form, update }) {
  const theme = {
    preset: form.theme_preset,
    primary: form.primary_color,
    secondary: form.secondary_color,
    accent: form.accent_color,
    background: form.background_color,
    text: form.text_color,
    button_color: form.button_color,
    button_style: "filled",
  };

  const apply = (next) =>
    update({
      theme_preset: next.preset ?? form.theme_preset,
      primary_color: next.primary ?? form.primary_color,
      secondary_color: next.secondary ?? form.secondary_color,
      accent_color: next.accent ?? form.accent_color,
      background_color: next.background ?? form.background_color,
      text_color: next.text ?? form.text_color,
      button_color: next.button_color ?? form.button_color,
    });

  return (
    <PaletteStudio
      logo={form.logo}
      cover={form.cover_image}
      name={form.name}
      activity={form.activity_category || form.category}
      theme={theme}
      onApply={apply}
    />
  );
}

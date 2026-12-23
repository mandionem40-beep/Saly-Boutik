import { Download } from "lucide-react";

const FILES = [
  { name: "saly-boutik-logo", label: "Logo horizontal", bg: "#FFFFFF" },
  { name: "saly-boutik-logo-blanc", label: "Logo sur fond sombre", bg: "#111111" },
  { name: "saly-boutik-logo-vertical", label: "Logo vertical + slogan", bg: "#FFFFFF" },
  { name: "saly-boutik-symbole", label: "Symbole (sac)", bg: "#FFFFFF" },
  { name: "saly-boutik-icone-app", label: "Icône d'application", bg: "#F1F2F4" },
  { name: "saly-boutik-icone-rouge", label: "Icône rouge", bg: "#FFFFFF" },
];

/** Kit de marque : logos officiels à télécharger (PNG haute définition et SVG vectoriel). */
export default function BrandKitPanel() {
  return (
    <section className="mt-6 rounded-xl border border-[#E5E7EB] bg-white p-4">
      <h2 className="font-display text-[14px] font-extrabold text-[#111]">Logos Saly Boutik</h2>
      <p className="mt-0.5 text-[12px] text-muted-foreground">
        PNG haute définition (fond transparent) pour les réseaux et l'impression, SVG pour un agrandissement sans perte.
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {FILES.map((file) => (
          <div key={file.name} className="overflow-hidden rounded-xl border border-[#EFEFEF]">
            <div className="flex h-32 items-center justify-center p-4" style={{ background: file.bg }}>
              <img src={`/brand/${file.name}.png`} alt={file.label} className="max-h-full max-w-full object-contain" loading="lazy" />
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-[#EFEFEF] px-3 py-2">
              <span className="truncate text-[12px] font-semibold text-[#111]">{file.label}</span>
              <span className="flex shrink-0 gap-1">
                <a
                  href={`/brand/${file.name}.png`}
                  download
                  className="inline-flex min-h-8 items-center gap-1 rounded-md bg-[#111] px-2 text-[11px] font-semibold text-white"
                >
                  <Download className="h-3 w-3" /> PNG
                </a>
                <a
                  href={`/brand/${file.name}.svg`}
                  download
                  className="btn-glass inline-flex min-h-8 items-center rounded-full border border-[#E5E7EB] px-2 text-[11px] font-semibold text-[#111]"
                >
                  SVG
                </a>
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

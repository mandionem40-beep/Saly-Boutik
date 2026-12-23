import { useRef, useState } from "react";
import { Download, Loader2, Share2 } from "lucide-react";
import { toast } from "sonner";
import StorySheet from "@/components/merchant/StorySheet";
import { downloadBlob, nodeToPngBlob, sharePng } from "@/lib/share-visual";

const WIDTH = 1080;
const HEIGHT = 1920;

/** Génère et partage le visuel vertical de la boutique (story WhatsApp). */
export default function StoryStudio({ business, qrValue, pageUrl }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(null);
  const filename = `story-saly-qr-${business?.slug || "boutique"}.png`;
  const text = `Découvrez ${business?.name || "ma boutique"} sur Saly Boutik`;

  const run = async (mode) => {
    setBusy(mode);
    try {
      const blob = await nodeToPngBlob(ref.current, WIDTH, HEIGHT, 1);
      if (!blob) throw new Error("Visuel indisponible");
      if (mode === "share") {
        const result = await sharePng(blob, filename, text);
        toast.success(
          result === "shared"
            ? "Visuel partagé : choisissez WhatsApp pour le publier en story"
            : "Visuel téléchargé : ajoutez-le à votre story WhatsApp"
        );
      } else {
        downloadBlob(blob, filename);
        toast.success("Visuel téléchargé");
      }
    } catch (err) {
      toast.error(err?.message || "Création du visuel impossible");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
      <p className="font-display text-[13px] font-bold text-[#111]">Ma boutique en story WhatsApp</p>
      <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
        Visuel vertical prêt à publier : nom, logo, couverture, QR Code et lien de votre boutique.
      </p>

      <div className="mt-3 flex gap-3">
        <div className="shrink-0 overflow-hidden rounded-xl border border-[#E5E7EB]" style={{ width: 108, height: 192 }}>
          <div style={{ width: WIDTH, height: HEIGHT, transform: "scale(0.1)", transformOrigin: "top left" }}>
            <StorySheet business={business} qrValue={qrValue} pageUrl={pageUrl} />
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-center gap-2">
          <button
            type="button"
            onClick={() => run("share")}
            disabled={!!busy}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#111] px-3 text-[12.5px] font-semibold text-white disabled:opacity-50"
          >
            {busy === "share" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Share2 className="h-3.5 w-3.5" />}
            Partager le visuel
          </button>
          <button
            type="button"
            onClick={() => run("download")}
            disabled={!!busy}
            className="btn-glass inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-[#E5E7EB] px-3 text-[12.5px] font-semibold text-[#111] disabled:opacity-50"
          >
            {busy === "download" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            Télécharger
          </button>
          <p className="text-[10.5px] leading-snug text-muted-foreground">
            WhatsApp n'autorise pas la publication automatique d'un statut : téléchargez le visuel puis ajoutez-le à
            votre story.
          </p>
        </div>
      </div>

      <div style={{ position: "fixed", left: -20000, top: 0, pointerEvents: "none" }} aria-hidden="true">
        <div ref={ref} style={{ width: WIDTH, height: HEIGHT }}>
          <StorySheet business={business} qrValue={qrValue} pageUrl={pageUrl} />
        </div>
      </div>
    </div>
  );
}

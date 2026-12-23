import { useState } from "react";
import { Download, FileImage, Loader2 } from "lucide-react";
import FlyerScaled from "@/components/flyer/FlyerScaled";
import FlyerExporter from "@/components/flyer/FlyerExporter";
import { flyerData } from "@/lib/flyer-data";

/**
 * Flyer block of a merchant page — always the official Saly Boutik template,
 * with this merchant's QR code.
 */
export default function FlyerPreview({ business, qrCode, settings }) {
  const [request, setRequest] = useState(null);
  const [busy, setBusy] = useState("");
  const data = flyerData({ business, qr: qrCode, settings });

  const exportFlyer = (kind) => {
    setBusy(kind);
    setRequest({
      kind,
      filename: `flyer-${business.slug}.${kind}`,
      format: "a6",
      props: data,
    });
  };

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-sm font-extrabold uppercase tracking-wide text-muted-foreground">
            Flyer officiel Saly Boutik
          </h2>
          <p className="mt-1 text-[11px] text-muted-foreground">Modèle unique pour tous les commerçants : seul le QR central change.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => exportFlyer("pdf")}
            disabled={!qrCode || !!busy}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#111] px-3 text-xs font-semibold text-white disabled:opacity-40"
          >
            {busy === "pdf" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />} PDF
          </button>
          <button
            type="button"
            onClick={() => exportFlyer("png")}
            disabled={!qrCode || !!busy}
            className="btn-glass inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#E5E7EB] px-3 text-xs font-semibold text-[#111] disabled:opacity-40"
          >
            <FileImage className="h-3.5 w-3.5" /> PNG
          </button>
        </div>
      </div>

      <div className="mt-4 flex justify-center">
        <FlyerScaled width={280} className="border border-[#EFEFEF] shadow-sm" {...data} />
      </div>

      {!qrCode && (
        <p className="mt-3 text-center text-[11px] text-muted-foreground">
          Générez d'abord un QR Code : le flyer utilisera son lien dynamique.
        </p>
      )}

      <FlyerExporter
        request={request}
        onDone={() => {
          setRequest(null);
          setBusy("");
        }}
      />
    </div>
  );
}

import { useRef, useState } from "react";
import { Image as ImageIcon, Loader2, Trash2, Upload } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { compressImage } from "@/lib/image-compress";
import { uploadErrorMessage } from "@/lib/upload-error";
import { Image } from "@/components/ui/image";
import { cn } from "@/lib/utils";

/**
 * Champ image de l'assistant : photo depuis la galerie ou l'appareil,
 * compression automatique puis envoi. Les visuels de vitrine sont publics.
 */
export default function ImageField({ label, hint, value, onChange, ratio = "aspect-square", max = 1400 }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const pick = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    setBusy(true);
    try {
      const { dataUrl, name } = await compressImage(file, { max, quality: 0.82 });
      const bytes = await (await fetch(dataUrl)).blob();
      const upload = new File([bytes], name, { type: "image/jpeg" });
      const { file_url } = await base44.integrations.Core.UploadPublicFile({ file: upload });
      onChange(file_url);
    } catch (err) {
      setError(uploadErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[12.5px] font-bold text-[#111]">{label}</p>
        {value ? (
          <button
            type="button"
            onClick={() => onChange("")}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-[#E5242A]"
          >
            <Trash2 className="h-3 w-3" />
            Retirer
          </button>
        ) : null}
      </div>

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className={cn(
          "mt-1.5 flex w-full items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-[#E5E7EB] bg-[#FAFBFC] transition-colors hover:border-[#E5242A]/50",
          ratio
        )}
      >
        {busy ? (
          <span className="flex flex-col items-center gap-2 text-[11px] font-semibold text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin text-[#E5242A]" />
            Envoi en cours…
          </span>
        ) : value ? (
          <Image src={value} alt="" fittingType="fill" className="h-full w-full" />
        ) : (
          <span className="flex flex-col items-center gap-1.5 px-4 text-center">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FFF1F1] text-[#E5242A]">
              {ratio.includes("video") ? <ImageIcon className="h-4 w-4" /> : <Upload className="h-4 w-4" />}
            </span>
            <span className="text-[11.5px] font-semibold text-[#111]">Ajouter une photo</span>
            {hint ? <span className="text-[10.5px] text-muted-foreground">{hint}</span> : null}
          </span>
        )}
      </button>

      {value ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="mt-1.5 text-[11px] font-semibold text-[#E5242A]"
        >
          Remplacer la photo
        </button>
      ) : null}

      {error ? <p className="mt-1 text-[11px] font-medium text-[#E5242A]">{error}</p> : null}

      <input ref={inputRef} type="file" accept="image/*" onChange={pick} className="hidden" />
    </div>
  );
}

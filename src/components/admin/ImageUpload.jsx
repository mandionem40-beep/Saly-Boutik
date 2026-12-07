import { useState } from "react";
import { ImagePlus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Image } from "@/components/ui/image";
import { compressImage } from "@/lib/image-compress";
import { uploadErrorMessage } from "@/lib/upload-error";

export default function ImageUpload({ value, onChange, label = "Image", aspect = "h-24" }) {
  const [uploading, setUploading] = useState(false);

  const upload = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      // Toute photo est convertie en JPEG optimisé avant l'envoi.
      const prepared = await compressImage(file);
      const bytes = Uint8Array.from(atob(prepared.dataUrl.split(",")[1]), (c) => c.charCodeAt(0));
      const optimized = new File([bytes], prepared.name, { type: "image/jpeg" });
      const { file_url } = await base44.integrations.Core.UploadPublicFile({ file: optimized });
      onChange(file_url);
      toast.success("Image importée");
    } catch (err) {
      toast.error(uploadErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <div className="mt-1 flex items-center gap-3">
        <div className={`flex ${aspect} w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#E5E7EB] bg-[#F8F9FA]`}>
          {value ? (
            <Image src={value} alt="" fittingType="fill" className="h-full w-full" />
          ) : (
            <ImagePlus className="h-5 w-5 text-[#C7C7C7]" />
          )}
        </div>
        <div className="flex-1">
          <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#111]">
            {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="h-3.5 w-3.5" />}
            {value ? "Remplacer" : "Importer"}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => upload(e.target.files?.[0])} disabled={uploading} />
          </label>
          {value && (
            <button
              type="button"
              onClick={() => onChange("")}
              className="ml-2 min-h-9 rounded-lg px-2 text-xs font-medium text-muted-foreground hover:text-[#E5242A]"
            >
              Retirer
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

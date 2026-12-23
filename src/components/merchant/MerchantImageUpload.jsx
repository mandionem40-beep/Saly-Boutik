import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ImagePlus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Image } from "@/components/ui/image";
import { getMerchantUploadTicket, uploadMerchantPhoto } from "@/lib/server-fns";
import { uploadMerchantImage } from "@/lib/upload-image";

/**
 * Import d'image pour l'espace commerçant. L'envoi passe par le serveur
 * (lien d'accès vérifié côté serveur).
 */
export default function MerchantImageUpload({
  businessId,
  token,
  value,
  onChange,
  label = "Image",
  aspect = "h-24",
  max = 1200,
}) {
  const [uploading, setUploading] = useState(false);
  const upload = useServerFn(uploadMerchantPhoto);
  const ticket = useServerFn(getMerchantUploadTicket);

  const send = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadMerchantImage(file, { businessId, token, max: Math.max(max, 1600), getTicket: ticket, serverUpload: upload });
      onChange(url);
      toast.success("Image importée");
    } catch (err) {
      toast.error(err?.message || "Import impossible");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <div className="mt-1 flex items-center gap-3">
        <div
          className={`flex ${aspect} w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#E5E7EB] bg-[#F8F9FA]`}
        >
          {value ? (
            <Image src={value} alt="" fittingType="fit" className="h-full w-full" />
          ) : (
            <ImagePlus className="h-5 w-5 text-[#C7C7C7]" />
          )}
        </div>
        <div className="flex-1">
          <label className="btn-glass inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-full border border-[#E5E7EB] px-3 text-xs font-semibold text-[#111]">
            {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="h-3.5 w-3.5" />}
            {value ? "Remplacer" : "Importer"}
            <input
              type="file"
              accept="image/*,.heic,.heif,.tif,.tiff,.svg,.bmp,.ico,.avif,.jfif"
              className="hidden"
              onChange={(event) => {
                send(event.target.files?.[0]);
                event.target.value = "";
              }}
              disabled={uploading}
            />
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

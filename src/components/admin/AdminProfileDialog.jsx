import { useEffect, useRef, useState } from "react";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { compressImage } from "@/lib/image-compress";
import { useAuth } from "@/lib/AuthContext";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function AdminAvatar({ user, className = "h-9 w-9 text-xs" }) {
  const initial = (user?.full_name || user?.email || "A").trim().slice(0, 1).toUpperCase();
  if (user?.avatar_url) {
    return (
      <img
        src={user.avatar_url}
        alt=""
        referrerPolicy="no-referrer"
        className={`${className} shrink-0 rounded-full object-cover ring-2 ring-white`}
      />
    );
  }
  return (
    <span className={`${className} flex shrink-0 items-center justify-center rounded-full bg-[#111] font-bold text-white`}>
      {initial}
    </span>
  );
}

/** Profil de l'administrateur : photo et nom affiché. */
export default function AdminProfileDialog({ open, onOpenChange }) {
  const { user, refresh } = useAuth();
  const input = useRef(null);
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(user?.full_name || "");
    setAvatar(user?.avatar_url || "");
  }, [open, user]);

  const pick = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const ready = await compressImage(file, { max: 400, quality: 0.85 });
      const { file_url } = await base44.integrations.Core.UploadFile({ file: ready.file });
      setAvatar(file_url);
    } catch (err) {
      toast.error(err?.message || "Photo impossible à envoyer.");
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    if (!name.trim()) return toast.error("Indique ton nom.");
    setSaving(true);
    try {
      await base44.auth.updateMe({ full_name: name.trim(), avatar_url: avatar });
      await refresh?.();
      toast.success("Profil enregistré");
      onOpenChange(false);
    } catch (err) {
      toast.error(err?.message || "Enregistrement impossible.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Mon profil</DialogTitle>
          <DialogDescription>Photo et nom affichés dans l'espace administrateur.</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-3 py-2">
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="group relative"
            aria-label="Changer la photo de profil"
          >
            <AdminAvatar user={{ ...user, full_name: name, avatar_url: avatar }} className="h-24 w-24 text-2xl" />
            <span className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-[#E5242A] text-white shadow-md">
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
            </span>
          </button>
          <input ref={input} type="file" accept="image/*,.heic,.heif,.tif,.tiff,.svg,.bmp,.ico,.avif,.jfif" className="hidden" onChange={pick} />
          <div className="flex gap-3 text-[12px] font-semibold">
            <button type="button" onClick={() => input.current?.click()} className="text-[#E5242A]">
              {avatar ? "Changer la photo" : "Ajouter une photo"}
            </button>
            {avatar && (
              <button type="button" onClick={() => setAvatar("")} className="inline-flex items-center gap-1 text-muted-foreground">
                <Trash2 className="h-3.5 w-3.5" /> Retirer
              </button>
            )}
          </div>
        </div>

        <label className="block text-[12.5px] font-semibold text-[#111]">
          Nom affiché
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            className="mt-1 h-11 w-full rounded-lg border border-[#E5E7EB] px-3 text-[14px] font-normal outline-none focus:border-[#111]"
          />
        </label>
        <label className="block text-[12.5px] font-semibold text-[#111]">
          Email
          <input
            value={user?.email || ""}
            readOnly
            className="mt-1 h-11 w-full rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] px-3 text-[14px] font-normal text-muted-foreground"
          />
        </label>

        <button
          type="button"
          onClick={save}
          disabled={saving || uploading}
          className="mt-1 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#111] text-[14px] font-semibold text-white disabled:opacity-60"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />} Enregistrer
        </button>
      </DialogContent>
    </Dialog>
  );
}

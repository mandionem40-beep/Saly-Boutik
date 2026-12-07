import { useState } from "react";
import { Check, Link2, Share2 } from "lucide-react";
import { toast } from "sonner";
import { productUrlOf } from "@/lib/whatsapp-order";
import PlatformIcon from "./PlatformIcon";

/**
 * Partage d'un produit : feuille de partage native sur mobile, liens directs
 * sur ordinateur. Le lien partagé ouvre toujours la fiche du produit.
 */
export default function ProductShare({ business, product, theme }) {
  const url = productUrlOf(business, product);
  const title = `${product?.name || "Produit"} — ${business?.name || "Saly Boutik"}`;
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false);
  const primary = theme?.primary || "#E5242A";
  const text = theme?.text || "#111111";

  const copy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Lien du produit copié");
      setTimeout(() => setCopied(false), 2200);
    } catch {
      toast.error("Copie impossible : sélectionnez le lien manuellement.");
    }
  };

  const share = async () => {
    if (typeof navigator !== "undefined" && navigator.share && url) {
      try {
        await navigator.share({ title, text: `${product?.name || "Produit"} sur ${business?.name || "Saly Boutik"}`, url });
        return;
      } catch {
        /* partage annulé : on ne fait rien */
      }
      return;
    }
    setOpen((value) => !value);
  };

  const buttonClass =
    "flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-white px-3 text-[12.5px] font-bold";

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={share}
          className={buttonClass}
          style={{ border: `1px solid ${primary}2E`, color: text }}
        >
          <Share2 className="h-4 w-4" /> Partager ce produit
        </button>
        <button
          type="button"
          onClick={copy}
          className={buttonClass}
          style={{ border: `1px solid ${primary}2E`, color: text }}
        >
          {copied ? <Check className="h-4 w-4 text-[#166534]" /> : <Link2 className="h-4 w-4" />}
          {copied ? "Lien copié" : "Copier le lien"}
        </button>
      </div>

      {open && url ? (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`}
            target="_blank"
            rel="noreferrer"
            className={buttonClass}
            style={{ border: "1px solid #25D36666", color: "#128C7E" }}
          >
            <PlatformIcon name="whatsapp" className="h-4 w-4" /> WhatsApp
          </a>
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
            target="_blank"
            rel="noreferrer"
            className={buttonClass}
            style={{ border: "1px solid #1877F266", color: "#1877F2" }}
          >
            <PlatformIcon name="facebook" className="h-4 w-4" /> Facebook
          </a>
        </div>
      ) : null}
    </div>
  );
}

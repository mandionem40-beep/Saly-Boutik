import { useState } from "react";
import { Check, Link2, Share2 } from "lucide-react";
import { toast } from "sonner";
import { WhatsAppIcon } from "@/components/public/PlatformIcon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { buildPageUrl } from "@/lib/format";

/**
 * Partage d'un produit depuis l'espace marchand : partage natif du téléphone,
 * WhatsApp, Facebook ou copie du lien public stable.
 */
export default function ProductShareMenu({ slug, product, businessName }) {
  const [copied, setCopied] = useState(false);
  const url = slug && product?.id ? `${buildPageUrl(slug)}/p/${product.id}` : "";
  const title = `${product?.name || "Produit"} — ${businessName || "Saly Boutik"}`;

  const copy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Lien du produit copié");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Copie impossible : sélectionnez le lien manuellement.");
    }
  };

  const shareNative = async () => {
    if (!url) return;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        /* partage annulé */
      }
      return;
    }
    copy();
  };

  if (!url) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Partager ce produit"
          className="flex h-7 w-7 items-center justify-center rounded-md border border-[#E5E7EB] text-[#111]"
        >
          <Share2 className="h-3 w-3" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem onClick={shareNative} className="gap-2 text-[12.5px]">
          <Share2 className="h-3.5 w-3.5" /> Partager…
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`}
            target="_blank"
            rel="noreferrer"
            className="gap-2 text-[12.5px]"
          >
            <WhatsAppIcon className="h-3.5 w-3.5" /> WhatsApp
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
            target="_blank"
            rel="noreferrer"
            className="gap-2 text-[12.5px]"
          >
            <span className="h-3.5 w-3.5 rounded-full bg-[#1877F2]" /> Facebook
          </a>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={copy} className="gap-2 text-[12.5px]">
          {copied ? <Check className="h-3.5 w-3.5 text-[#166534]" /> : <Link2 className="h-3.5 w-3.5" />}
          {copied ? "Lien copié" : "Copier le lien"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

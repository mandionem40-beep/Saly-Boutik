import { useState } from "react";
import { Copy, Download, ExternalLink, QrCode, Share2 } from "lucide-react";
import { toast } from "sonner";
import BrandIcon from "@/components/site/BrandIcon";
import StoryStudio from "@/components/merchant/StoryStudio";
import { buildQrUrl } from "@/lib/format";
import { downloadQrPng } from "@/lib/qr-download";

/** Partage de la boutique : lien public, réseaux, QR Code et story. */
export default function SharePanel({ business, qr, pageUrl }) {
  const [copied, setCopied] = useState(false);
  const message = `Découvrez ma boutique en ligne ! Retrouvez mes produits, promotions et contactez-moi directement grâce à ma page Saly Boutik.\n\nVisitez ma boutique ici : ${pageUrl}`;
  const qrValue = qr?.code ? buildQrUrl(qr.code) : pageUrl;

  const copy = async (value = pageUrl, note = "Lien copié") => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(note);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      toast.error("Copie impossible sur cet appareil");
    }
  };

  const open = (url) => window.open(url, "_blank", "noopener");

  const nativeShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: business?.name || "Ma boutique", text: message, url: pageUrl });
        return;
      }
      await copy();
    } catch {
      /* partage annulé */
    }
  };

  const shareOrCopy = async (note) => {
    if (navigator.share) {
      try {
        await navigator.share({ title: business?.name || "Ma boutique", text: message, url: pageUrl });
        return;
      } catch {
        return;
      }
    }
    await copy(pageUrl, note);
  };

  const socials = [
    { key: "whatsapp", label: "WhatsApp", action: () => open(`https://wa.me/?text=${encodeURIComponent(message)}`) },
    {
      key: "facebook",
      label: "Facebook",
      action: () => open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}`),
    },
    {
      key: "messenger",
      label: "Messenger",
      action: async () => {
        await copy(pageUrl, "Lien copié, collez-le dans Messenger");
        open("https://www.messenger.com/new");
      },
    },
    { key: "instagram", label: "Instagram", action: () => shareOrCopy("Lien copié : collez-le dans votre story ou votre bio Instagram") },
    { key: "tiktok", label: "TikTok", action: () => shareOrCopy("Lien copié : partagez-le depuis TikTok") },
    { key: "snapchat", label: "Snapchat", action: () => shareOrCopy("Lien copié : partagez-le depuis Snapchat") },
  ];

  const btn =
    "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-[#E5E7EB] px-2 text-[12px] font-semibold text-[#111]";

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
        <p className="font-display text-[13px] font-bold text-[#111]">Le lien de ma boutique</p>
        <p className="mt-2 break-all rounded-lg bg-[#F8F9FA] px-3 py-2 font-mono text-[11.5px] text-[#111]">{pageUrl}</p>

        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <button type="button" onClick={() => copy()} className={btn}>
            <Copy className="h-3.5 w-3.5" /> {copied ? "Copié" : "Copier"}
          </button>
          <button type="button" onClick={nativeShare} className={btn}>
            <Share2 className="h-3.5 w-3.5" /> Partager
          </button>
          <a href={pageUrl} target="_blank" rel="noreferrer" className={btn}>
            <ExternalLink className="h-3.5 w-3.5" /> Ouvrir
          </a>
          <button type="button" onClick={() => downloadQrPng(qrValue, `qr-${business?.slug || "boutique"}.png`)} className={btn}>
            <QrCode className="h-3.5 w-3.5" /> QR Code
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
        <p className="font-display text-[13px] font-bold text-[#111]">Partager sur mes réseaux</p>
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {socials.map(({ key, label, action }) => (
            <button
              key={key}
              type="button"
              onClick={action}
              className="flex flex-col items-center gap-1.5 rounded-xl border border-[#E5E7EB] px-2 py-3 text-[10.5px] font-semibold text-[#111] transition-colors hover:border-[#E5242A]"
            >
              <BrandIcon name={key} className="h-8 w-8" />
              {label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[10.5px] leading-relaxed text-muted-foreground">
          Instagram, TikTok et Snapchat ne permettent pas de publier un lien directement : le partage passe par le menu
          de votre téléphone ou par la copie du lien.
        </p>
      </div>

      <StoryStudio business={business} qrValue={qrValue} pageUrl={pageUrl} />

      <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
        <p className="font-display text-[13px] font-bold text-[#111]">Mon QR Code</p>
        <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
          Ce QR Code pointe toujours vers votre page publique permanente : il ne change jamais, même si vous modifiez
          votre page.
        </p>
        <button
          type="button"
          onClick={() => downloadQrPng(qrValue, `qr-${business?.slug || "boutique"}.png`, 2048)}
          className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#E5242A] px-4 text-[12.5px] font-semibold text-white"
        >
          <Download className="h-3.5 w-3.5" /> Télécharger mon QR Code
        </button>
      </div>
    </div>
  );
}

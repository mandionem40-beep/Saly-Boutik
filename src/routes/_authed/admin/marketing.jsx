import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Copy, ExternalLink, Megaphone, QrCode, Share2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/admin/PageHeader";
import CampaignLinksPanel from "@/components/admin/CampaignLinksPanel";
import BrandKitPanel from "@/components/admin/BrandKitPanel";

export const Route = createFileRoute("/_authed/admin/marketing")({
  head: () => ({ meta: [{ title: "Marketing — Saly Boutik" }] }),
  component: MarketingPage,
});

function siteUrl() {
  const configured = import.meta.env.VITE_SITE_URL;
  if (configured) return String(configured).replace(/\/$/, "");
  return typeof window !== "undefined" ? window.location.origin : "";
}

function buildKit(site) {
  return [
    { key: "site", label: "Page d'accueil", hint: "À partager sur tes réseaux et en bio.", url: site },
    { key: "demo-tech", label: "Démo boutique high-tech", hint: "Montre un exemple de catalogue électronique.", url: `${site}/b/tech-store-dakar?demo=1` },
    { key: "demo-resto", label: "Démo restaurant", hint: "Idéal pour convaincre les restaurateurs.", url: `${site}/b/saveurs-du-terroir?demo=1` },
  ];
}

function buildTemplates(site) {
  return [
    {
      key: "tiktok",
      label: "TikTok / Instagram",
      text: "Ta boutique en une page : produits, prix et commande WhatsApp. Crée la tienne gratuitement sur Saly Boutik — lien en bio.",
    },
    {
      key: "whatsapp",
      label: "Message WhatsApp",
      text: `Salam 👋 Saly Boutik te permet d'avoir ta boutique en ligne en une page, avec ton QR code. Crée la tienne gratuitement : ${site}`,
    },
    {
      key: "prospection",
      label: "Prospection commerçant",
      text: "Bonjour, je vous propose une page en ligne pour votre commerce : vos produits, vos prix et un bouton WhatsApp, plus un QR code pour votre boutique. Mise en ligne gratuite sur Saly Boutik.",
    },
  ];
}

const smallBtn = "btn-glass inline-flex min-h-8 items-center gap-1 rounded-full border border-[#E5E7EB] px-2 text-[11px] font-semibold text-[#111]";
const leverLink =
  "flex items-center gap-2.5 rounded-lg border border-[#F0F1F3] bg-[#FAFBFC] p-2.5 text-[12px] font-semibold text-[#111] hover:border-[#E5242A]";

function MarketingPage() {
  const [copied, setCopied] = useState("");
  const site = siteUrl();
  const kit = buildKit(site);
  const templates = buildTemplates(site);

  const copy = async (key, value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      toast.success("Copié");
      setTimeout(() => setCopied(""), 1800);
    } catch {
      toast.error("Copie impossible");
    }
  };

  return (
    <>
      <PageHeader title="Marketing" description="Tous les outils pour faire connaître Saly Boutik et suivre l'origine de tes visiteurs." />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-[#E5E7EB] bg-white p-4">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FDECEC] text-[#E5242A]">
              <Share2 className="h-4 w-4" />
            </span>
            <div>
              <p className="font-display text-[14px] font-extrabold text-[#111]">Kit de partage</p>
              <p className="text-[11px] text-muted-foreground">Liens et textes prêts à publier.</p>
            </div>
          </div>

          <div className="mt-3 space-y-2">
            {kit.map((item) => (
              <div key={item.key} className="rounded-lg border border-[#F0F1F3] bg-[#FAFBFC] p-2.5">
                <p className="text-[12px] font-semibold text-[#111]">{item.label}</p>
                <p className="truncate text-[10.5px] text-muted-foreground">{item.url}</p>
                <p className="mt-0.5 text-[10.5px] text-muted-foreground">{item.hint}</p>
                <div className="mt-1.5 flex gap-1.5">
                  <button type="button" onClick={() => copy(item.key, item.url)} className={smallBtn}>
                    <Copy className="h-3 w-3" /> {copied === item.key ? "Copié" : "Copier"}
                  </button>
                  <a href={item.url} target="_blank" rel="noreferrer" className={smallBtn}>
                    <ExternalLink className="h-3 w-3" /> Ouvrir
                  </a>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-3 space-y-2">
            {templates.map((item) => (
              <div key={item.key} className="rounded-lg border border-[#F0F1F3] p-2.5">
                <p className="text-[11.5px] font-semibold text-[#111]">{item.label}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-[#4A4A4A]">{item.text}</p>
                <button type="button" onClick={() => copy(item.key, item.text)} className={`mt-1.5 ${smallBtn}`}>
                  <Copy className="h-3 w-3" /> {copied === item.key ? "Copié" : "Copier le texte"}
                </button>
              </div>
            ))}
          </div>
        </section>

        <div className="space-y-4">
          <section className="rounded-xl border border-[#E5E7EB] bg-white p-4">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FDECEC] text-[#E5242A]">
                <Megaphone className="h-4 w-4" />
              </span>
              <div>
                <p className="font-display text-[14px] font-extrabold text-[#111]">Liens de campagne</p>
                <p className="text-[11px] text-muted-foreground">Un lien par canal pour savoir d'où viennent tes visiteurs.</p>
              </div>
            </div>
            <div className="mt-3">
              <CampaignLinksPanel />
            </div>
          </section>

          <section className="rounded-xl border border-[#E5E7EB] bg-white p-4">
            <p className="font-display text-[14px] font-extrabold text-[#111]">Autres leviers</p>
            <div className="mt-2 space-y-2">
              <Link to="/admin/commerces" className={leverLink}>
                <QrCode className="h-4 w-4 shrink-0 text-[#E5242A]" />
                QR codes et flyers des commerçants
              </Link>
              <Link to="/admin/carte" className={leverLink}>
                <Sparkles className="h-4 w-4 shrink-0 text-[#E5242A]" />
                Zones les plus présentes à Dakar
              </Link>
              <Link to="/admin/analytiques" className={leverLink}>
                <Megaphone className="h-4 w-4 shrink-0 text-[#E5242A]" />
                Trafic par source et par campagne
              </Link>
            </div>
          </section>
        </div>
      </div>
      <BrandKitPanel />
    </>
  );
}

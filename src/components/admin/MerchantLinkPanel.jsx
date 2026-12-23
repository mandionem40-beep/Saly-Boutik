import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { BarChart3, Copy, Download, ExternalLink, Loader2, Lock, Share2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { useAsync, rowsOf } from "@/lib/use-async";
import { buildPageUrl, buildQrUrl } from "@/lib/format";
import { downloadQrPng } from "@/lib/qr-download";
import { createMerchantAccess } from "@/lib/server-fns";

const btn =
  "btn-glass inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full border border-[#E5E7EB] px-2 text-[11.5px] font-semibold text-[#111]";

export default function MerchantLinkPanel({ business }) {
  const [busy, setBusy] = useState(false);
  const [merchantLink, setMerchantLink] = useState("");
  const createAccess = useServerFn(createMerchantAccess);
  const pageUrl = buildPageUrl(business.slug);

  const { data } = useAsync(
    () => base44.entities.QrCode.filter({ business_id: business.id, status: "ACTIVE" }, { limit: 1 }),
    [business.id]
  );
  const activeQr = rowsOf(data)[0] || null;

  const copy = async (value, message) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(message);
    } catch {
      toast.error("Copie impossible sur cet appareil");
    }
  };

  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: business.name, text: "Un scan, toutes vos connexions.", url: pageUrl });
        return;
      }
      await copy(pageUrl, "Lien copié");
    } catch {
      /* partage annulé */
    }
  };

  const generateAccess = async (regenerate = false) => {
    setBusy(true);
    try {
      const result = await createAccess({ data: { businessId: business.id, regenerate } });
      if (!result?.token) throw new Error("Jeton indisponible");
      const link = `${window.location.origin}/merchant-analytics?b=${business.id}&t=${result.token}`;
      setMerchantLink(link);
      await copy(link, regenerate ? "Nouveau lien commerçant copié" : "Lien commerçant copié");
    } catch (err) {
      toast.error(err?.message || "Génération impossible");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
      <h2 className="font-display text-sm font-extrabold uppercase tracking-wide text-muted-foreground">Lien personnel du commerce</h2>

      <p className="mt-2 break-all rounded-lg bg-[#F8F9FA] px-3 py-2 font-mono text-[11.5px] text-[#111]">{pageUrl}</p>

      <div className="mt-3 grid grid-cols-2 gap-1.5">
        <button type="button" onClick={() => copy(pageUrl, "Lien de la page copié")} className={btn}>
          <Copy className="h-3.5 w-3.5" /> Copier
        </button>
        <a href={pageUrl} target="_blank" rel="noreferrer" className={btn}>
          <ExternalLink className="h-3.5 w-3.5" /> Ouvrir
        </a>
        <button type="button" onClick={share} className={btn}>
          <Share2 className="h-3.5 w-3.5" /> Partager
        </button>
        <button
          type="button"
          disabled={!activeQr}
          onClick={() => downloadQrPng(buildQrUrl(activeQr.code), `qr-${business.slug}.png`)}
          className={`${btn} disabled:opacity-40`}
        >
          <Download className="h-3.5 w-3.5" /> QR Code
        </button>
      </div>

      <Link
        to="/admin/commerces/$businessId/statistiques"
        params={{ businessId: business.id }}
        className="mt-2 flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-[#111] text-[12px] font-semibold text-white"
      >
        <BarChart3 className="h-3.5 w-3.5" /> Statistiques du commerce
      </Link>

      <div className="mt-4 rounded-lg border border-dashed border-[#E5E7EB] p-3">
        <p className="flex items-center gap-1.5 text-[11.5px] font-bold text-[#111]">
          <Lock className="h-3.5 w-3.5 text-[#E5242A]" /> Accès commerçant sécurisé
        </p>
        <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
          Lien privé donnant accès aux statistiques de ce commerce uniquement. Ne le publiez pas sur la page publique.
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => generateAccess(false)}
            disabled={busy}
            className="btn-brand inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-[11.5px] font-semibold text-white disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Lock className="h-3.5 w-3.5" />}
            Générer / copier le lien
          </button>
          <button
            type="button"
            onClick={() => generateAccess(true)}
            disabled={busy}
            className="btn-glass inline-flex min-h-9 items-center rounded-full border border-[#E5E7EB] px-3 text-[11.5px] font-semibold text-[#991B1B] disabled:opacity-50"
          >
            Régénérer
          </button>
        </div>
        {merchantLink && (
          <a href={merchantLink} target="_blank" rel="noreferrer" className="mt-2 block break-all text-[10.5px] font-medium text-[#1D4ED8]">
            {merchantLink}
          </a>
        )}
      </div>
    </div>
  );
}

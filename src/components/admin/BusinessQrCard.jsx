import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Copy, Download, ExternalLink, Loader2, Plus, Power } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import QrCode from "@/components/QrCode";
import StatusBadge from "@/components/admin/StatusBadge";
import { buildPageUrl, buildQrUrl, formatDate } from "@/lib/format";
import { downloadQrPng, downloadQrSvg } from "@/lib/qr-download";

const STATUS = {
  PUBLISHED: { label: "Publié", tone: "bg-[#DCFCE7] text-[#166534]" },
  DRAFT: { label: "Brouillon", tone: "bg-[#F1F2F4] text-[#111]" },
  INACTIVE: { label: "Inactif", tone: "bg-[#FEE2E2] text-[#991B1B]" },
  SUSPENDED: { label: "Suspendu", tone: "bg-[#FEE2E2] text-[#991B1B]" },
};

const btn = "btn-glass inline-flex min-h-8 items-center gap-1 rounded-full border border-[#E5E7EB] px-2 text-[11px] font-semibold text-[#111]";

/**
 * Une boutique et son QR Code : le lien public, le QR dynamique et les
 * actions d'impression. Toute boutique créée apparaît ici, même en brouillon.
 */
export default function BusinessQrCard({ business, qr, onChanged }) {
  const [busy, setBusy] = useState(false);
  const status = STATUS[business.status] || STATUS.DRAFT;
  const pageUrl = buildPageUrl(business.slug);
  const qrUrl = qr ? buildQrUrl(qr.code) : "";

  const generate = async () => {
    setBusy(true);
    try {
      await base44.entities.QrCode.create({
        business_id: business.id,
        business_name: business.name,
        code: `${(business.slug || "page").slice(0, 10)}-${Math.random().toString(36).slice(2, 8)}`,
        label: business.name,
        destination_path: `/b/${business.slug}`,
        status: "ACTIVE",
        scans: 0,
      });
      toast.success("QR Code généré");
      await onChanged?.();
    } catch (err) {
      toast.error(err?.message || "Génération impossible");
    } finally {
      setBusy(false);
    }
  };

  const toggle = async () => {
    setBusy(true);
    try {
      await base44.entities.QrCode.update(qr.id, { status: qr.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" });
      await onChanged?.();
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pageUrl);
      toast.success("Lien de la boutique copié");
    } catch {
      toast.error("Copie impossible");
    }
  };

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-display text-[15px] font-extrabold text-[#111]">{business.name}</p>
          <p className="truncate font-mono text-[10.5px] text-muted-foreground">/b/{business.slug}</p>
        </div>
        <StatusBadge label={status.label} tone={status.tone} />
      </div>

      {qr ? (
        <div className="mt-3 flex items-start gap-3">
          <div className="w-20 shrink-0 rounded-md border border-[#E5E7EB] p-1">
            <QrCode value={qrUrl} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-mono text-[11px] text-[#111]">/q/{qr.code}</p>
            <p className="text-[11px] text-muted-foreground">
              {qr.scans || 0} scan(s) · {qr.last_scan_at ? formatDate(qr.last_scan_at, true) : "jamais scanné"}
            </p>
            <div className="mt-1.5">
              <StatusBadge
                label={qr.status === "ACTIVE" ? "Actif" : "Désactivé"}
                tone={qr.status === "ACTIVE" ? "bg-[#DCFCE7] text-[#166534]" : "bg-[#F1F2F4] text-[#111]"}
              />
            </div>
          </div>
        </div>
      ) : (
        <p className="mt-3 rounded-lg bg-[#F8F9FA] px-3 py-2 text-[11.5px] leading-relaxed text-muted-foreground">
          Aucun QR Code pour cette boutique. Générez-le pour l'imprimer sur l'autocollant.
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-1.5">
        {qr ? (
          <>
            <button type="button" onClick={() => downloadQrPng(qrUrl, `qr-${business.slug}.png`)} className={btn}>
              <Download className="h-3 w-3" /> PNG
            </button>
            <button type="button" onClick={() => downloadQrSvg(qrUrl, `qr-${business.slug}.svg`)} className={btn}>
              <Download className="h-3 w-3" /> SVG
            </button>
            <a href={`/q/${qr.code}`} target="_blank" rel="noreferrer" className={btn}>
              <ExternalLink className="h-3 w-3" /> Tester
            </a>
            <button
              type="button"
              onClick={toggle}
              disabled={busy}
              className="btn-glass inline-flex min-h-8 items-center gap-1 rounded-full border border-[#E5E7EB] px-2 text-[11px] font-semibold text-[#991B1B] disabled:opacity-40"
            >
              <Power className="h-3 w-3" /> {qr.status === "ACTIVE" ? "Désactiver" : "Activer"}
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={generate}
            disabled={busy}
            className="btn-brand inline-flex min-h-8 items-center gap-1 rounded-full px-2 text-[11px] font-semibold text-white disabled:opacity-40"
          >
            {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />} Générer le QR
          </button>
        )}
        <button type="button" onClick={copy} className={btn}>
          <Copy className="h-3 w-3" /> Lien
        </button>
      </div>

      <div className="mt-2 flex flex-wrap gap-3 text-[11px] font-semibold">
        <Link to="/admin/commerces/$businessId" params={{ businessId: business.id }} className="text-[#E5242A]">
          Configurer la page
        </Link>
        <a href={`/b/${business.slug}`} target="_blank" rel="noreferrer" className="text-[#111] underline">
          Ouvrir la boutique
        </a>
      </div>
    </div>
  );
}

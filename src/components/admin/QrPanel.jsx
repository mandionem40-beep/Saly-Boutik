import { useState } from "react";
import { Download, ExternalLink, Loader2, Plus, Power } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import QrCode from "@/components/QrCode";
import { useAsync, rowsOf } from "@/lib/use-async";
import { buildQrUrl, formatDate } from "@/lib/format";
import { downloadQrPng, downloadQrSvg } from "@/lib/qr-download";

const btn = "btn-glass inline-flex min-h-8 items-center gap-1 rounded-full border border-[#E5E7EB] px-2 text-[11px] font-semibold text-[#111]";

function randomCode(slug) {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${(slug || "page").slice(0, 10)}-${rand}`;
}

export default function QrPanel({ business }) {
  const [busy, setBusy] = useState(false);
  const { data, loading, reload } = useAsync(async () => {
    const page = await base44.entities.QrCode.filter({ business_id: business.id }, { sort: "-created_date", limit: 20 });
    return rowsOf(page);
  }, [business.id]);

  const qrList = data || [];

  const generate = async () => {
    setBusy(true);
    try {
      await base44.entities.QrCode.create({
        business_id: business.id,
        business_name: business.name,
        code: randomCode(business.slug),
        label: business.name,
        destination_path: `/b/${business.slug}`,
        status: "ACTIVE",
        scans: 0,
      });
      toast.success("QR Code généré");
      await reload();
    } catch (err) {
      toast.error(err?.message || "Génération impossible");
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (qr) => {
    await base44.entities.QrCode.update(qr.id, { status: qr.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" });
    await reload();
  };

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-sm font-extrabold uppercase tracking-wide text-muted-foreground">QR Code dynamique</h2>
        <button
          type="button"
          onClick={generate}
          disabled={busy || business.status !== "PUBLISHED"}
          className="btn-brand inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-white disabled:opacity-40"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />} Générer
        </button>
      </div>

      {business.status !== "PUBLISHED" && <p className="mt-2 text-[11px] text-muted-foreground">Publiez la page avant de générer son QR Code.</p>}

      {loading ? (
        <div className="flex justify-center py-6 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
        </div>
      ) : qrList.length === 0 ? (
        <p className="mt-3 text-[13px] text-muted-foreground">Aucun QR Code pour ce commerce.</p>
      ) : (
        <div className="mt-3 space-y-3">
          {qrList.map((qr) => {
            const url = buildQrUrl(qr.code);
            return (
              <div key={qr.id} className="rounded-lg border border-[#EFEFEF] p-3">
                <div className="flex items-start gap-3">
                  <div className="w-20 shrink-0 rounded-md border border-[#E5E7EB] p-1">
                    <QrCode value={url} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-[11px] text-[#111]">/q/{qr.code}</p>
                    <p className="text-[11px] text-muted-foreground">Destination : {qr.destination_path}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {qr.scans || 0} scan(s) · {qr.last_scan_at ? formatDate(qr.last_scan_at, true) : "jamais scanné"}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <button type="button" onClick={() => downloadQrPng(url, `qr-${qr.code}.png`)} className={btn}>
                        <Download className="h-3 w-3" /> PNG
                      </button>
                      <button type="button" onClick={() => downloadQrSvg(url, `qr-${qr.code}.svg`)} className={btn}>
                        <Download className="h-3 w-3" /> SVG
                      </button>
                      <a href={`/q/${qr.code}`} target="_blank" rel="noreferrer" className={btn}>
                        <ExternalLink className="h-3 w-3" /> Tester
                      </a>
                      <button
                        type="button"
                        onClick={() => toggle(qr)}
                        className="btn-glass inline-flex min-h-8 items-center gap-1 rounded-full border border-[#E5E7EB] px-2 text-[11px] font-semibold text-[#991B1B]"
                      >
                        <Power className="h-3 w-3" /> {qr.status === "ACTIVE" ? "Désactiver" : "Réactiver"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

import { Link } from "@tanstack/react-router";
import { Download, Eye, FileImage, Loader2, RefreshCw } from "lucide-react";
import FlyerScaled from "@/components/flyer/FlyerScaled";
import StatusBadge from "@/components/admin/StatusBadge";
import { PRINT_STATUSES, formatDate, printInfo } from "@/lib/format";
import { flyerData } from "@/lib/flyer-data";

/**
 * One merchant line of the Flyers dashboard: same official design, its own QR.
 */
export default function FlyerRow({ row, settings, busy, onPreview, onExport, onStatus, onRegenerate, onGenerateQr }) {
  const { business, qr, job, offer } = row;
  const data = flyerData({ business, qr, settings });
  const status = printInfo(job?.status || "TO_PREPARE");
  const isBusy = busy?.businessId === business.id;

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="shrink-0 overflow-hidden rounded-lg border border-[#EFEFEF] shadow-sm">
          <FlyerScaled width={96} qrResolution={320} {...data} />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-bold text-[#111]">
            {business.name}
            <span className="ml-2 text-[11px] font-medium text-muted-foreground">
              {offer ? `Forfait ${offer}` : "Forfait —"}
            </span>
          </p>

          <div className="mt-1 space-y-0.5 text-[11px] text-muted-foreground">
            <p>
              QR unique :{" "}
              {qr ? (
                <Link to="/q/$code" params={{ code: qr.code }} target="_blank" className="font-mono text-[#E5242A]">
                  /q/{qr.code}
                </Link>
              ) : (
                <span className="text-[#991B1B]">à générer</span>
              )}
            </p>
            <p>
              Page publique :{" "}
              <Link to="/b/$slug" params={{ slug: business.slug }} target="_blank" className="text-[#E5242A]">
                /b/{business.slug}
              </Link>
            </p>
            <p>
              Généré le {job ? formatDate(job.created_date) : "—"} · Livraison : {status.label}
            </p>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onPreview(row)}
              className="btn-glass inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#E5E7EB] px-3 text-[12px] font-semibold text-[#111]"
            >
              <Eye className="h-3.5 w-3.5" /> Aperçu
            </button>
            <button
              type="button"
              onClick={() => onExport(row, "pdf")}
              disabled={isBusy || !qr}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#111] px-3 text-[12px] font-semibold text-white disabled:opacity-40"
            >
              {isBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />} PDF
            </button>
            <button
              type="button"
              onClick={() => onExport(row, "png")}
              disabled={isBusy || !qr}
              className="btn-glass inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#E5E7EB] px-3 text-[12px] font-semibold text-[#111] disabled:opacity-40"
            >
              <FileImage className="h-3.5 w-3.5" /> PNG
            </button>
            <button
              type="button"
              onClick={() => onRegenerate(row)}
              disabled={isBusy}
              title="Régénérer le flyer avec le QR actuel"
              className="btn-glass inline-flex min-h-9 w-9 items-center justify-center rounded-full border border-[#E5E7EB] text-[#111] disabled:opacity-40"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
            {!qr && business.status === "PUBLISHED" && (
              <button
                type="button"
                onClick={() => onGenerateQr(row)}
                disabled={isBusy}
                className="btn-brand inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold text-white disabled:opacity-40"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Générer le QR
              </button>
            )}
            <select
              value={job?.status || "TO_PREPARE"}
              onChange={(e) => onStatus(row, e.target.value)}
              className="min-h-9 rounded-lg border border-[#E5E7EB] bg-white px-2 text-[12px] font-medium text-[#111]"
            >
              {PRINT_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="sm:self-start">
          <StatusBadge label={status.label} tone="bg-[#F1F2F4] text-[#111]" />
        </div>
      </div>
    </div>
  );
}

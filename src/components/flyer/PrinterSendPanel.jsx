import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, Loader2, Printer, Send, Settings2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import FlyerBatchExporter from "@/components/flyer/FlyerBatchExporter";
import { flyerData } from "@/lib/flyer-data";
import { printInfo, waLink } from "@/lib/format";
import { cn } from "@/lib/utils";

// Flyers déjà imprimés : ils ne font plus partie des envois groupés.
const ALREADY_PRINTED = ["PRINTED", "TO_COLLECT", "DELIVERING", "DELIVERED"];

function buildMessage({ printerName, lines, filename, total }) {
  return [
    `Bonjour ${printerName || "l'imprimeur"},`,
    "",
    "Voici les flyers Saly Boutik à imprimer (format A6, une page par commerce) :",
    "",
    ...lines,
    "",
    `Total : ${total} flyer${total > 1 ? "s" : ""}.`,
    `Le fichier PDF « ${filename} » est joint à ce message.`,
    "",
    "Merci !",
  ].join("\n");
}

/**
 * Envoi groupé à l'imprimeur : tous les flyers pas encore imprimés réunis dans
 * un seul PDF, message WhatsApp prêt pour l'imprimeur configuré, statuts mis à
 * jour automatiquement.
 */
export default function PrinterSendPanel({ rows, settings, onSent }) {
  const [deselected, setDeselected] = useState([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [request, setRequest] = useState(null);

  const printerNumber = settings?.printer_whatsapp || "";
  const printerName = settings?.printer_name || "";

  const eligible = rows.filter((row) => row.qr && !ALREADY_PRINTED.includes(row.job?.status));
  const selected = eligible.filter((row) => !deselected.includes(row.business.id));
  const totalCopies = selected.reduce((n, row) => n + (row.job?.quantity || 1), 0);

  const toggle = (id) => {
    setDeselected((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));
  };

  const start = () => {
    if (!printerNumber) {
      toast.error("Renseignez le WhatsApp de l'imprimeur dans les paramètres.");
      return;
    }
    if (!selected.length) {
      toast.error("Sélectionnez au moins un flyer.");
      return;
    }

    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const filename = `flyers-saly-qr-${stamp}.pdf`;
    const lines = selected.map((row, i) => `${i + 1}. ${row.business.name} — ${row.job?.quantity || 1} ex.`);

    // Onglet ouvert pendant le clic : WhatsApp s'ouvre sans blocage de popup.
    const win = window.open("", "_blank");
    setBusy(true);
    setProgress({ done: 0, total: selected.length });
    setRequest({
      filename,
      format: "a6",
      scale: 2,
      win,
      message: buildMessage({ printerName, lines, filename, total: totalCopies }),
      items: selected.map((row) => flyerData({ business: row.business, qr: row.qr, settings })),
    });
  };

  const finish = async (count) => {
    const job = request;
    setRequest(null);

    if (!count || !job) {
      if (job?.win) job.win.close();
      setBusy(false);
      setProgress(null);
      return;
    }

    try {
      const now = new Date().toISOString();
      await Promise.all(
        selected.map((row) =>
          row.job
            ? base44.entities.PrintJob.update(row.job.id, { status: "SENT_TO_PRINTER", sent_at: now })
            : base44.entities.PrintJob.create({
                business_id: row.business.id,
                business_name: row.business.name,
                support_type: "FLYER",
                format: "A6",
                quantity: 1,
                status: "SENT_TO_PRINTER",
                sent_at: now,
              })
        )
      );

      const url = waLink(printerNumber, job.message);
      if (job.win) job.win.location.href = url;
      else window.open(url, "_blank", "noopener");

      toast.success(`${count} flyers envoyés à l'imprimeur`);
      setDeselected([]);
      onSent?.();
    } catch (err) {
      if (job.win) job.win.close();
      toast.error(err?.message || "Mise à jour des statuts impossible");
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FDECEC] text-[#E5242A]">
            <Printer className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[14px] font-bold text-[#111]">Envoi groupé à l'imprimeur</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {printerNumber
                ? `${printerName || "Imprimeur"} · ${printerNumber}`
                : "Aucun imprimeur configuré pour le moment."}
            </p>
          </div>
        </div>
        <Link
          to="/admin/parametres"
          className="btn-glass inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#E5E7EB] px-3 text-[12px] font-semibold text-[#111]"
        >
          <Settings2 className="h-3.5 w-3.5" /> Configurer
        </Link>
      </div>

      {eligible.length === 0 ? (
        <p className="mt-4 rounded-lg bg-[#F6F7F9] px-3 py-3 text-[12px] text-muted-foreground">
          Tous les flyers ont déjà été imprimés. Rien à envoyer pour le moment.
        </p>
      ) : (
        <>
          <div className="mt-4 max-h-[248px] divide-y divide-[#F1F2F4] overflow-y-auto rounded-lg border border-[#E5E7EB]">
            {eligible.map((row) => {
              const checked = !deselected.includes(row.business.id);
              return (
                <button
                  key={row.business.id}
                  type="button"
                  onClick={() => toggle(row.business.id)}
                  disabled={busy}
                  className="flex w-full items-center gap-3 px-3 py-2.5 text-left disabled:opacity-60"
                >
                  <span
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border",
                      checked ? "border-[#E5242A] bg-[#E5242A] text-white" : "border-[#D1D5DB] bg-white"
                    )}
                  >
                    {checked && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-[#111]">
                    {row.business.name}
                  </span>
                  <span className="shrink-0 text-[11px] text-muted-foreground">
                    {printInfo(row.job?.status || "TO_PREPARE").label}
                  </span>
                  <span className="shrink-0 rounded-md bg-[#F1F2F4] px-2 py-0.5 text-[11px] font-bold text-[#111]">
                    ×{row.job?.quantity || 1}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-muted-foreground">
              {selected.length} commerce{selected.length > 1 ? "s" : ""} · {totalCopies} flyer
              {totalCopies > 1 ? "s" : ""} · un seul PDF
            </p>
            <button
              type="button"
              onClick={start}
              disabled={busy || !selected.length}
              className="btn-brand inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-[13px] font-semibold text-white disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              {busy && progress ? `Préparation ${progress.done}/${progress.total}` : "Envoyer à l'imprimeur"}
            </button>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
            Le PDF de tous les flyers est téléchargé, le message est prêt dans WhatsApp et les statuts passent
            automatiquement à « Envoyé à l'imprimeur ». WhatsApp n'autorise pas l'envoi de fichier par lien : il
            reste à joindre le PDF téléchargé dans la conversation ouverte.
          </p>
        </>
      )}

      <FlyerBatchExporter
        request={request}
        onProgress={(done, total) => setProgress({ done, total })}
        onDone={finish}
      />
    </div>
  );
}

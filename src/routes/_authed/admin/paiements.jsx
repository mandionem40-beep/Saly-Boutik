import { useMemo, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, Loader2, RotateCcw, XCircle } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import PaymentMetrics from "@/components/admin/payments/PaymentMetrics";
import EmptyState from "@/components/admin/EmptyState";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAsync, rowsOf } from "@/lib/use-async";
import { PAYMENT_FILTERS, formatDate, formatFcfa, paymentInfo, paymentProviderLabel } from "@/lib/format";
import { adminResolvePayment } from "@/lib/paytech-fns";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/admin/paiements")({
  head: () => ({ meta: [{ title: "Paiements — Saly Boutik" }] }),
  component: PaymentsPage,
});

const MODES = {
  confirm: {
    title: "Confirmer le paiement",
    hint: "Confirmez uniquement après vérification réelle de la transaction. La référence et le motif sont conservés dans l'historique.",
    status: "CONFIRMED",
    tone: "bg-[#166534]",
  },
  refund: {
    title: "Enregistrer un remboursement",
    hint: "Le remboursement est journalisé sur la commande et le paiement.",
    status: "REFUNDED",
    tone: "bg-[#5B21B6]",
  },
  reject: {
    title: "Rejeter le paiement",
    hint: "Le rejet est journalisé. Le client pourra relancer un paiement.",
    status: "REJECTED",
    tone: "bg-[#991B1B]",
  },
};

function PaymentsPage() {
  const [filter, setFilter] = useState("ALL");
  const [busy, setBusy] = useState("");
  const [detail, setDetail] = useState(null);
  const [target, setTarget] = useState(null);
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");

  const { data, loading, reload } = useAsync(async () => {
    const page = await base44.entities.Payment.list({ sort: "-created_date", limit: 300 });
    return { payments: rowsOf(page) };
  }, []);

  const payments = data?.payments || [];
  const filtered = useMemo(() => (filter === "ALL" ? payments : payments.filter((p) => p.status === filter)), [payments, filter]);

  const openResolve = (payment, mode) => {
    setTarget({ payment, mode });
    setReference(payment.reference || payment.provider_reference || "");
    setNote("");
  };

  const run = async (status) => {
    if (!target) return;
    setBusy(target.payment.id);
    try {
      await adminResolvePayment({
        data: {
          orderNumber: target.payment.order_number,
          status,
          reference: reference.trim(),
          note: note.trim(),
        },
      });
      toast.success(status === "CONFIRMED" ? "Paiement confirmé" : status === "REFUNDED" ? "Remboursement enregistré" : "Paiement rejeté");
      setTarget(null);
      setReference("");
      setNote("");
      await reload();
    } catch (err) {
      toast.error(err?.message || "Action impossible");
    } finally {
      setBusy("");
    }
  };

  const mode = target ? MODES[target.mode] : null;

  return (
    <>
      <PageHeader
        title="Paiements"
        description="Les paiements vérifiés par le prestataire sont confirmés automatiquement. Toute action manuelle est journalisée avec référence et motif."
      />

      <PaymentMetrics />

      <div className="no-scrollbar mb-4 mt-6 flex gap-2 overflow-x-auto pb-1">
        {PAYMENT_FILTERS.map((s) => (
          <button
            key={s.value}
            type="button"
            onClick={() => setFilter(s.value)}
            className={cn(
              "min-h-9 shrink-0 rounded-full border px-3 text-xs font-semibold",
              filter === s.value ? "border-[#111] bg-[#111] text-white" : "border-[#E5E7EB] bg-white text-[#4A4A4A]"
            )}
          >
            {s.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState title="Aucun paiement" description="Les tentatives de paiement en ligne et les règlements manuels apparaissent ici." />
      ) : (
        <div className="space-y-3">
          {filtered.map((p) => {
            const info = paymentInfo(p.status);
            return (
              <div key={p.id} className="flex flex-col gap-3 rounded-xl border border-[#E5E7EB] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-[14px] font-bold text-[#111]">
                    {p.order_number} · {formatFcfa(p.amount)}
                  </p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12px] text-muted-foreground">
                    <span className="font-semibold text-[#111]">{paymentProviderLabel(p.provider)}</span>
                    {p.provider_env && (
                      <span
                        className={cn(
                          "rounded px-1.5 py-0.5 text-[10px] font-bold uppercase",
                          p.provider_env === "prod" ? "bg-[#DCFCE7] text-[#166534]" : "bg-[#FEF3C7] text-[#92400E]"
                        )}
                      >
                        {p.provider_env}
                      </span>
                    )}
                    {p.provider_method && <span>· {p.provider_method}</span>}
                  </p>
                  <p className="mt-0.5 truncate text-[12px] text-muted-foreground">
                    Réf. <span className="font-mono">{p.provider_reference || p.reference || "—"}</span>
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {p.customer_name || "—"} · Créé le {formatDate(p.created_date, true)}
                    {p.confirmed_at ? ` · Confirmé le ${formatDate(p.confirmed_at, true)}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge label={info.label} tone={info.tone} />
                  <button
                    type="button"
                    onClick={() => setDetail(p)}
                    className="inline-flex min-h-9 items-center rounded-lg border border-[#E5E7EB] px-3 text-[12px] font-semibold text-[#111]"
                  >
                    Détails
                  </button>
                  <Link
                    to="/admin/commandes/$orderId"
                    params={{ orderId: p.order_id }}
                    className="inline-flex min-h-9 items-center rounded-lg border border-[#E5E7EB] px-3 text-[12px] font-semibold text-[#111]"
                  >
                    Commande
                  </Link>
                  {p.status !== "CONFIRMED" && p.status !== "REFUNDED" && (
                    <button
                      type="button"
                      onClick={() => openResolve(p, "confirm")}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#166534] px-3 text-[12px] font-semibold text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Confirmer
                    </button>
                  )}
                  {p.status === "CONFIRMED" && (
                    <button
                      type="button"
                      onClick={() => openResolve(p, "refund")}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#E5E7EB] px-3 text-[12px] font-semibold text-[#5B21B6]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Rembourser
                    </button>
                  )}
                  {p.status === "PENDING" && (
                    <button
                      type="button"
                      onClick={() => openResolve(p, "reject")}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#E5E7EB] px-3 text-[12px] font-semibold text-[#991B1B]"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Rejeter
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={Boolean(detail)} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Paiement {detail?.order_number}</DialogTitle>
          </DialogHeader>
          {detail && (
            <div className="space-y-3 text-sm">
              <dl className="grid gap-2 sm:grid-cols-2">
                <Field label="Fournisseur" value={paymentProviderLabel(detail.provider)} />
                <Field label="Environnement" value={detail.provider_env || "—"} />
                <Field label="Statut" value={paymentInfo(detail.status).label} />
                <Field label="Montant" value={formatFcfa(detail.amount)} />
                <Field label="Client" value={detail.customer_name || "—"} />
                <Field label="Moyen" value={detail.provider_method || detail.method || "—"} />
                <Field label="Référence fournisseur" value={detail.provider_reference || "—"} mono />
                <Field label="Référence vérifiée" value={detail.reference || "—"} mono />
                <Field label="Créé le" value={formatDate(detail.created_date, true)} />
                <Field label="Confirmé le" value={detail.confirmed_at ? formatDate(detail.confirmed_at, true) : "—"} />
              </dl>

              {detail.note && <p className="rounded-lg bg-[#F8F9FA] p-3 text-[12px] text-[#111]">{detail.note}</p>}

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Historique des événements</p>
                {detail.events?.length ? (
                  <ol className="mt-2 space-y-2">
                    {[...detail.events].reverse().map((e, i) => (
                      <li key={`${e.key || e.at}-${i}`} className="flex gap-2">
                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#E5242A]" />
                        <div>
                          <p className="text-[12px] font-semibold text-[#111]">{e.label || e.type}</p>
                          <p className="text-[11px] text-muted-foreground">{formatDate(e.at, true)}</p>
                          {e.note && <p className="text-[11px] text-muted-foreground">{e.note}</p>}
                        </div>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="mt-2 text-[12px] text-muted-foreground">Aucun événement enregistré.</p>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(target)} onOpenChange={(open) => !open && setTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{mode?.title}</DialogTitle>
          </DialogHeader>
          <p className="text-[12px] leading-relaxed text-muted-foreground">{mode?.hint}</p>

          <div className="mt-3 space-y-3">
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Référence vérifiée</label>
              <input
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="Ex. TX123456789"
                className="mt-1 min-h-11 w-full rounded-lg border border-[#E5E7EB] px-3 text-base outline-none focus:border-[#E5242A] sm:text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Motif</label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                placeholder="Ex. virement confirmé sur le relevé Wave"
                className="mt-1 w-full rounded-lg border border-[#E5E7EB] p-3 text-base outline-none focus:border-[#E5242A] sm:text-sm"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => mode && run(mode.status)}
            disabled={busy === target?.payment?.id || reference.trim().length < 3 || note.trim().length < 3}
            className={cn(
              "mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold text-white disabled:opacity-50",
              mode?.tone
            )}
          >
            {busy === target?.payment?.id && <Loader2 className="h-4 w-4 animate-spin" />}
            Confirmer l'action
          </button>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Field({ label, value, mono }) {
  return (
    <div className="rounded-lg border border-[#EFEFEF] p-2.5">
      <dt className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className={cn("mt-0.5 break-all text-[12px] font-semibold text-[#111]", mono && "font-mono font-normal")}>{value}</dd>
    </div>
  );
}

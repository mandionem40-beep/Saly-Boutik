import { useState } from "react";
import { Link, createFileRoute, notFound, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ExternalLink,
  Loader2,
  Phone,
  Plus,
  Printer,
  Save,
  Store,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { WhatsAppIcon } from "@/components/public/PlatformIcon";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import { useAsync, rowsOf } from "@/lib/use-async";
import {
  ORDER_STATUSES,
  formatDate,
  formatFcfa,
  paymentInfo,
  paymentProviderLabel,
  slugify,
  statusInfo,
  waLink,
} from "@/lib/format";
import { adminResolvePayment } from "@/lib/paytech-fns";
import { createBusinessForOrder } from "@/lib/fulfillment-fns";

export const Route = createFileRoute("/_authed/admin/commandes_/$orderId")({
  head: () => ({ meta: [{ title: "Commande — Saly Boutik" }] }),
  component: OrderDetailPage,
});

function OrderDetailPage() {
  const { orderId } = Route.useParams();
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");
  const [payReference, setPayReference] = useState("");
  const [payNote, setPayNote] = useState("");
  const [fulfilled, setFulfilled] = useState(null);
  const [nextStatus, setNextStatus] = useState("");
  const navigate = useNavigate();

  const { data, loading, reload } = useAsync(async () => {
    const order = await base44.entities.Order.get(orderId);
    const [payments, logs, customer, offer] = await Promise.all([
      base44.entities.Payment.filter({ order_id: orderId }, { sort: "-created_date", limit: 50 }),
      base44.entities.ContactLog.filter({ order_id: orderId }, { sort: "-created_date", limit: 50 }),
      order.customer_id ? base44.entities.Customer.get(order.customer_id).catch(() => null) : null,
      order.offer_id ? base44.entities.Offer.get(order.offer_id).catch(() => null) : null,
    ]);
    let business = null;
    if (order.business_id) business = await base44.entities.Business.get(order.business_id).catch(() => null);
    return { order, payments: rowsOf(payments), logs: rowsOf(logs), customer, offer, business };
  }, [orderId]);

  const order = data?.order;

  if (loading) {
    return (
      <div className="flex justify-center py-20 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }
  if (!order) throw notFound();

  const status = statusInfo(order.status);
  const payment = paymentInfo(order.payment_status);
  const timeline = order.timeline || [];

  const pushTimeline = (list, entry) => [...list, { ...entry, at: new Date().toISOString() }];

  const changeStatus = async (value) => {
    if (!value) return;
    setBusy("status");
    try {
      await base44.entities.Order.update(order.id, {
        status: value,
        timeline: pushTimeline(timeline, { status: value, label: statusInfo(value).label }),
      });
      setNextStatus("");
      toast.success("Statut mis à jour");
      await reload();
    } catch (err) {
      toast.error(err?.message || "Mise à jour impossible");
    } finally {
      setBusy("");
    }
  };

  const resolvePayment = async (status) => {
    if (payReference.trim().length < 3 || payNote.trim().length < 3) {
      toast.error("Renseignez la référence vérifiée et un motif.");
      return;
    }
    setBusy("payment");
    try {
      await adminResolvePayment({
        data: {
          orderNumber: order.order_number,
          status,
          reference: payReference.trim(),
          note: payNote.trim(),
        },
      });
      toast.success(
        status === "CONFIRMED"
          ? "Paiement confirmé"
          : status === "REFUNDED"
            ? "Remboursement enregistré"
            : "Paiement rejeté"
      );
      setPayReference("");
      setPayNote("");
      await reload();
    } catch (err) {
      toast.error(err?.message || "Action impossible");
    } finally {
      setBusy("");
    }
  };

  const saveNote = async () => {
    if (!note.trim()) return;
    setBusy("note");
    try {
      await base44.entities.Order.update(order.id, {
        notes: `${order.notes ? `${order.notes}\n` : ""}${new Date().toLocaleString("fr-FR")} — ${note.trim()}`,
      });
      await base44.entities.ContactLog.create({
        customer_id: order.customer_id || "",
        customer_name: order.customer_name,
        order_id: order.id,
        order_number: order.order_number,
        type: "NOTE",
        note: note.trim(),
      });
      setNote("");
      toast.success("Note enregistrée");
      await reload();
    } finally {
      setBusy("");
    }
  };

  // La vitrine (page, QR permanent, lien d'accès commerçant, autocollant) est
  // créée par le serveur, de façon idempotente : un second clic ne duplique rien.
  const createBusiness = async () => {
    setBusy("business");
    try {
      const res = await createBusinessForOrder({ data: { orderId: order.id } });
      setFulfilled(res);
      toast.success(res.created ? "Vitrine créée automatiquement" : "Vitrine déjà existante");
      await reload();
    } catch (err) {
      toast.error(err?.message || "Création impossible");
    } finally {
      setBusy("");
    }
  };

  const createPrintJob = async () => {
    setBusy("print");
    try {
      await base44.entities.PrintJob.create({
        order_id: order.id,
        order_number: order.order_number,
        business_id: order.business_id || "",
        business_name: data.business?.name || order.customer_name,
        customer_name: order.customer_name,
        support_type: "FLYER",
        format: "A6",
        quantity: 1,
        status: "TO_PREPARE",
      });
      toast.success("Support d'impression ajouté");
      await reload();
    } catch (err) {
      toast.error(err?.message || "Ajout impossible");
    } finally {
      setBusy("");
    }
  };

  return (
    <>
      <Link to="/admin/commandes" className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-[#111]">
        <ArrowLeft className="h-3.5 w-3.5" /> Retour aux commandes
      </Link>

      <PageHeader
        title={order.order_number}
        description={`Commande reçue le ${formatDate(order.created_date, true)}`}
        actions={
          <>
            <StatusBadge label={status.label} tone={status.tone} />
            <StatusBadge label={payment.label} tone={payment.tone} />
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
            <h2 className="font-display text-sm font-extrabold uppercase tracking-wide text-muted-foreground">Client</h2>
            <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              <p className="text-[#111]">
                <span className="text-muted-foreground">Nom : </span>
                {order.customer_name}
              </p>
              <p className="text-[#111]">
                <span className="text-muted-foreground">Téléphone : </span>
                {order.customer_phone}
              </p>
              <p className="text-[#111]">
                <span className="text-muted-foreground">Offre : </span>
                {order.offer_name}
              </p>
              <p className="text-[#111]">
                <span className="text-muted-foreground">Montant : </span>
                {formatFcfa(order.amount)}
              </p>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href={`tel:${order.customer_phone}`}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#E5E7EB] px-3 text-[13px] font-semibold text-[#111] hover:bg-[#F8F9FA]"
              >
                <Phone className="h-3.5 w-3.5" /> Appeler
              </a>
              <a
                href={waLink(order.customer_phone, `Bonjour ${order.customer_name}, nous vous contactons au sujet de votre commande ${order.order_number}.`)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#E5E7EB] px-3 text-[13px] font-semibold text-[#111] hover:bg-[#F8F9FA]"
              >
                <WhatsAppIcon className="h-3.5 w-3.5" /> WhatsApp
              </a>
              {data.customer && (
                <Link
                  to="/admin/clients/$customerId"
                  params={{ customerId: data.customer.id }}
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#E5E7EB] px-3 text-[13px] font-semibold text-[#111] hover:bg-[#F8F9FA]"
                >
                  Fiche client
                </Link>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
            <h2 className="font-display text-sm font-extrabold uppercase tracking-wide text-muted-foreground">Avancement</h2>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
                className="min-h-11 flex-1 rounded-lg border border-[#E5E7EB] bg-white px-3 text-base text-[#111] outline-none focus:border-[#E5242A] sm:text-sm"
              >
                <option value="">Changer le statut…</option>
                {ORDER_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!nextStatus || busy === "status"}
                onClick={() => changeStatus(nextStatus)}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#111] px-4 text-sm font-semibold text-white disabled:opacity-40"
              >
                {busy === "status" && <Loader2 className="h-4 w-4 animate-spin" />} Mettre à jour
              </button>
            </div>

            <ol className="mt-5 space-y-3 border-t border-[#F5F5F5] pt-4">
              {timeline.length === 0 && <li className="text-sm text-muted-foreground">Aucun événement enregistré.</li>}
              {[...timeline].reverse().map((t, i) => (
                <li key={`${t.at}-${i}`} className="flex gap-3">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#E5242A]" />
                  <div>
                    <p className="text-[13px] font-semibold text-[#111]">{t.label || statusInfo(t.status).label}</p>
                    <p className="text-[11px] text-muted-foreground">{formatDate(t.at, true)}</p>
                    {t.note && <p className="text-[11px] text-muted-foreground">{t.note}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
            <h2 className="font-display text-sm font-extrabold uppercase tracking-wide text-muted-foreground">
              Notes internes
            </h2>
            {order.notes && <p className="mt-3 whitespace-pre-line rounded-lg bg-[#F8F9FA] p-3 text-[13px] text-[#111]">{order.notes}</p>}
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              placeholder="Ajouter une note (appel, informations récupérées, prochaine action…)"
              className="mt-3 w-full rounded-lg border border-[#E5E7EB] p-3 text-base text-[#111] outline-none focus:border-[#E5242A] sm:text-sm"
            />
            <button
              type="button"
              onClick={saveNote}
              disabled={busy === "note" || !note.trim()}
              className="mt-2 inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#E5242A] px-4 text-[13px] font-semibold text-white disabled:opacity-40"
            >
              {busy === "note" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              Enregistrer la note
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
            <h2 className="flex items-center gap-2 font-display text-sm font-extrabold uppercase tracking-wide text-muted-foreground">
              <Wallet className="h-4 w-4" /> Paiement
            </h2>
            <p className="mt-3 font-display text-xl font-extrabold text-[#111]">{formatFcfa(order.amount)}</p>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground">
              <span className="font-semibold text-[#111]">
                {paymentProviderLabel(order.payment_provider || data.payments[0]?.provider)}
              </span>
              <StatusBadge label={paymentInfo(order.payment_status).label} tone={paymentInfo(order.payment_status).tone} />
              {data.payments[0]?.provider_env && (
                <span className="rounded bg-[#F1F2F4] px-1.5 py-0.5 text-[10px] font-bold uppercase">
                  {data.payments[0].provider_env}
                </span>
              )}
            </p>

            {data.payments.length === 0 ? (
              <p className="mt-2 text-[13px] text-muted-foreground">Aucune tentative de paiement enregistrée.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {data.payments.map((p) => {
                  const info = paymentInfo(p.status);
                  const lastEvent = [...(p.events || [])].reverse()[0];
                  return (
                    <li key={p.id} className="rounded-lg border border-[#EFEFEF] p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-semibold text-[#111]">
                          {paymentProviderLabel(p.provider)}
                          {p.provider_method ? ` · ${p.provider_method}` : ""}
                        </span>
                        <StatusBadge label={info.label} tone={info.tone} />
                      </div>
                      <p className="mt-1 break-all font-mono text-[11px] text-muted-foreground">
                        {p.provider_reference || p.reference || "—"}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Créé le {formatDate(p.created_date, true)}
                        {p.confirmed_at ? ` · Confirmé le ${formatDate(p.confirmed_at, true)}` : ""}
                      </p>
                      {lastEvent && (
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          {lastEvent.label} · {formatDate(lastEvent.at, true)}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            <p className="mt-3 rounded-lg bg-[#F8F9FA] px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
              Les paiements PayTech sont confirmés automatiquement par notification serveur vérifiée (HMAC-SHA256). Une
              confirmation manuelle exige une référence et un motif, conservés dans l'historique.
            </p>

            <div className="mt-3 space-y-2">
              <input
                value={payReference}
                onChange={(e) => setPayReference(e.target.value)}
                placeholder="Référence vérifiée (ex. TX123456789)"
                className="min-h-10 w-full rounded-lg border border-[#E5E7EB] px-3 text-[13px] outline-none focus:border-[#E5242A]"
              />
              <input
                value={payNote}
                onChange={(e) => setPayNote(e.target.value)}
                placeholder="Motif (ex. relevé Wave vérifié)"
                className="min-h-10 w-full rounded-lg border border-[#E5E7EB] px-3 text-[13px] outline-none focus:border-[#E5242A]"
              />
            </div>

            <div className="mt-3 flex flex-col gap-2">
              {!["CONFIRMED", "REFUNDED"].includes(order.payment_status) && (
                <button
                  type="button"
                  onClick={() => resolvePayment("CONFIRMED")}
                  disabled={busy === "payment"}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#166534] px-4 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {busy === "payment" && <Loader2 className="h-4 w-4 animate-spin" />} Confirmer le paiement
                </button>
              )}
              {order.payment_status === "CONFIRMED" && (
                <button
                  type="button"
                  onClick={() => resolvePayment("REFUNDED")}
                  disabled={busy === "payment"}
                  className="inline-flex min-h-10 items-center justify-center rounded-lg border border-[#E5E7EB] px-4 text-[13px] font-semibold text-[#5B21B6] disabled:opacity-50"
                >
                  Enregistrer un remboursement
                </button>
              )}
              {data.payments.some((p) => p.status === "PENDING") && (
                <button
                  type="button"
                  onClick={() => resolvePayment("REJECTED")}
                  disabled={busy === "payment"}
                  className="inline-flex min-h-10 items-center justify-center rounded-lg border border-[#E5E7EB] px-4 text-[13px] font-semibold text-[#991B1B] disabled:opacity-50"
                >
                  Rejeter le paiement
                </button>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
            <h2 className="flex items-center gap-2 font-display text-sm font-extrabold uppercase tracking-wide text-muted-foreground">
              <Store className="h-4 w-4" /> Page commerciale
            </h2>
            {data.business ? (
              <div className="mt-3">
                <p className="text-sm font-semibold text-[#111]">{data.business.name}</p>
                <p className="text-xs text-muted-foreground">/b/{data.business.slug}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link
                    to="/admin/commerces/$businessId"
                    params={{ businessId: data.business.id }}
                    className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#111] px-4 text-[13px] font-semibold text-white"
                  >
                    Configurer la page
                  </Link>
                  <a
                    href={`/b/${data.business.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#E5E7EB] px-4 text-[13px] font-semibold text-[#111] hover:bg-[#F8F9FA]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Voir la page
                  </a>
                </div>
              </div>
            ) : (
              <div className="mt-3">
                {fulfilled ? (
                  <div className="space-y-2">
                    <p className="rounded-lg bg-[#F0FDF4] px-3 py-2 text-[12px] font-semibold text-[#166534]">
                      Vitrine créée : /b/{fulfilled.slug}
                    </p>
                    {fulfilled.accessLink && (
                      <div className="rounded-lg border border-[#E5E7EB] p-2.5">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                          Lien d'accès commerçant (affiché une seule fois)
                        </p>
                        <p className="mt-1 break-all font-mono text-[10.5px] text-[#111]">{fulfilled.accessLink}</p>
                      </div>
                    )}
                    <Link
                      to="/admin/commerces/$businessId"
                      params={{ businessId: fulfilled.businessId }}
                      className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#111] px-4 text-[13px] font-semibold text-white"
                    >
                      Configurer la vitrine
                    </Link>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={createBusiness}
                      disabled={busy === "business"}
                      className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#E5242A] px-4 text-[13px] font-semibold text-white disabled:opacity-50"
                    >
                      {busy === "business" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                      Créer la vitrine automatiquement
                    </button>
                    <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                      La page publique, le QR Code permanent, le lien d'accès commerçant et{" "}
                      {Number(data.offer?.stickers) || 1} autocollant(s) sont générés en une fois.
                    </p>
                  </>
                )}
              </div>
            )}

            <hr className="my-4 border-[#F5F5F5]" />
            <button
              type="button"
              onClick={createPrintJob}
              disabled={busy === "print"}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#E5E7EB] px-4 text-[13px] font-semibold text-[#111] hover:bg-[#F8F9FA] disabled:opacity-50"
            >
              <Printer className="h-3.5 w-3.5" /> Ajouter un support d'impression
            </button>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
            <h2 className="font-display text-sm font-extrabold uppercase tracking-wide text-muted-foreground">Historique contacts</h2>
            {data.logs.length === 0 ? (
              <p className="mt-2 text-[13px] text-muted-foreground">Aucun contact enregistré.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {data.logs.map((l) => (
                  <li key={l.id} className="rounded-lg border border-[#EFEFEF] p-3">
                    <p className="text-[13px] font-semibold text-[#111]">{l.type === "NOTE" ? "Note" : l.type}</p>
                    {l.note && <p className="text-xs text-muted-foreground">{l.note}</p>}
                    <p className="text-[11px] text-muted-foreground">{formatDate(l.created_date, true)}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

    </>
  );
}

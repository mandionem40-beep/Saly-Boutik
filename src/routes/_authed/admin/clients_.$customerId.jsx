import { useState } from "react";
import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { ArrowLeft, Loader2, Phone, Save } from "lucide-react";
import { toast } from "sonner";
import { WhatsAppIcon } from "@/components/public/PlatformIcon";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import { useAsync, rowsOf } from "@/lib/use-async";
import { formatDate, formatFcfa, statusInfo, waLink } from "@/lib/format";

export const Route = createFileRoute("/_authed/admin/clients_/$customerId")({
  head: () => ({ meta: [{ title: "Fiche client — Saly Boutik" }] }),
  component: CustomerDetailPage,
});

const sectionTitle = "font-display text-sm font-extrabold uppercase tracking-wide text-muted-foreground";
const labelClass = "text-[11px] font-semibold uppercase tracking-wide text-muted-foreground";

function CustomerDetailPage() {
  const { customerId } = Route.useParams();
  const [form, setForm] = useState(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const { data, loading, reload } = useAsync(async () => {
    const customer = await base44.entities.Customer.get(customerId);
    const [orders, businesses, logs] = await Promise.all([
      base44.entities.Order.filter({ customer_id: customerId }, { sort: "-created_date", limit: 50 }),
      base44.entities.Business.filter({ customer_id: customerId }, { limit: 20 }),
      base44.entities.ContactLog.filter({ customer_id: customerId }, { sort: "-created_date", limit: 50 }),
    ]);
    return { customer, orders: rowsOf(orders), businesses: rowsOf(businesses), logs: rowsOf(logs) };
  }, [customerId]);

  if (loading) {
    return (
      <div className="flex justify-center py-20 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }
  const customer = data?.customer;
  if (!customer) throw notFound();

  const current = form || {
    first_name: customer.first_name || "",
    last_name: customer.last_name || "",
    phone: customer.phone || "",
    email: customer.email || "",
    city: customer.city || "",
    notes: customer.notes || "",
    status: customer.status || "ACTIVE",
  };

  const save = async () => {
    setBusy(true);
    try {
      await base44.entities.Customer.update(customer.id, current);
      toast.success("Client mis à jour");
      setForm(null);
      await reload();
    } catch (err) {
      toast.error(err?.message || "Mise à jour impossible");
    } finally {
      setBusy(false);
    }
  };

  const addLog = async (type) => {
    if (type === "NOTE" && !note.trim()) return;
    setBusy(true);
    try {
      await base44.entities.ContactLog.create({
        customer_id: customer.id,
        customer_name: `${customer.first_name} ${customer.last_name}`,
        type,
        note: note.trim(),
      });
      setNote("");
      toast.success("Contact enregistré");
      await reload();
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Link to="/admin/commandes" className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-[#111]">
        <ArrowLeft className="h-3.5 w-3.5" /> Retour
      </Link>

      <PageHeader
        title={`${customer.first_name} ${customer.last_name}`}
        description={`Client depuis le ${formatDate(customer.created_date)}`}
        actions={
          <>
            <a
              href={`tel:${customer.phone}`}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 text-[13px] font-semibold text-[#111]"
            >
              <Phone className="h-3.5 w-3.5" /> Appeler
            </a>
            <a
              href={waLink(customer.phone, `Bonjour ${customer.first_name}, `)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 text-[13px] font-semibold text-[#111]"
            >
              <WhatsAppIcon className="h-3.5 w-3.5" /> WhatsApp
            </a>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <h2 className={sectionTitle}>Informations</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {[
              ["first_name", "Prénom"],
              ["last_name", "Nom"],
              ["phone", "Téléphone"],
              ["email", "Email"],
              ["city", "Ville"],
            ].map(([key, label]) => (
              <div key={key}>
                <label className={labelClass}>{label}</label>
                <input
                  value={current[key]}
                  onChange={(e) => setForm({ ...current, [key]: e.target.value })}
                  className="mt-1 min-h-11 w-full rounded-lg border border-[#E5E7EB] px-3 text-base outline-none focus:border-[#E5242A] sm:text-sm"
                />
              </div>
            ))}
            <div>
              <label className={labelClass}>Statut</label>
              <select
                value={current.status}
                onChange={(e) => setForm({ ...current, status: e.target.value })}
                className="mt-1 min-h-11 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-base outline-none focus:border-[#E5242A] sm:text-sm"
              >
                <option value="ACTIVE">Actif</option>
                <option value="ARCHIVED">Archivé</option>
              </select>
            </div>
          </div>
          <div className="mt-3">
            <label className={labelClass}>Notes</label>
            <textarea
              value={current.notes}
              onChange={(e) => setForm({ ...current, notes: e.target.value })}
              rows={3}
              className="mt-1 w-full rounded-lg border border-[#E5E7EB] p-3 text-base outline-none focus:border-[#E5242A] sm:text-sm"
            />
          </div>
          <button
            type="button"
            onClick={save}
            disabled={busy}
            className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#E5242A] px-4 text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Enregistrer
          </button>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
            <h2 className={sectionTitle}>Commandes</h2>
            {data.orders.length === 0 ? (
              <p className="mt-2 text-[13px] text-muted-foreground">Aucune commande.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {data.orders.map((o) => {
                  const s = statusInfo(o.status);
                  return (
                    <li key={o.id} className="flex items-center justify-between gap-2 rounded-lg border border-[#EFEFEF] p-3">
                      <div>
                        <Link to="/admin/commandes/$orderId" params={{ orderId: o.id }} className="text-[13px] font-semibold text-[#E5242A] hover:underline">
                          {o.order_number}
                        </Link>
                        <p className="text-[11px] text-muted-foreground">
                          {o.offer_name} · {formatFcfa(o.amount)} · {formatDate(o.created_date)}
                        </p>
                      </div>
                      <StatusBadge label={s.label} tone={s.tone} />
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
            <h2 className={sectionTitle}>Commerces</h2>
            {data.businesses.length === 0 ? (
              <p className="mt-2 text-[13px] text-muted-foreground">Aucun commerce associé.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {data.businesses.map((b) => (
                  <li key={b.id} className="flex items-center justify-between gap-2 rounded-lg border border-[#EFEFEF] p-3">
                    <div>
                      <Link to="/admin/commerces/$businessId" params={{ businessId: b.id }} className="text-[13px] font-semibold text-[#E5242A] hover:underline">
                        {b.name}
                      </Link>
                      <p className="text-[11px] text-muted-foreground">/b/{b.slug}</p>
                    </div>
                    <StatusBadge
                      label={b.status === "PUBLISHED" ? "Publié" : b.status === "DRAFT" ? "Brouillon" : "Inactif"}
                      tone={b.status === "PUBLISHED" ? "bg-[#DCFCE7] text-[#166534]" : "bg-[#F1F2F4] text-[#111]"}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
            <h2 className={sectionTitle}>Historique des contacts</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => addLog("CALL")}
                disabled={busy}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#E5E7EB] px-3 text-xs font-semibold text-[#111]"
              >
                <Phone className="h-3 w-3" /> Appel effectué
              </button>
              <button
                type="button"
                onClick={() => addLog("WHATSAPP")}
                disabled={busy}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#E5E7EB] px-3 text-xs font-semibold text-[#111]"
              >
                <WhatsAppIcon className="h-3 w-3" /> WhatsApp envoyé
              </button>
            </div>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder="Note de contact"
              className="mt-3 w-full rounded-lg border border-[#E5E7EB] p-3 text-base outline-none focus:border-[#E5242A] sm:text-sm"
            />
            <button
              type="button"
              onClick={() => addLog("NOTE")}
              disabled={busy || !note.trim()}
              className="mt-2 inline-flex min-h-9 items-center rounded-lg bg-[#111] px-3 text-xs font-semibold text-white disabled:opacity-40"
            >
              Ajouter la note
            </button>

            {data.logs.length > 0 && (
              <ul className="mt-4 space-y-2 border-t border-[#F5F5F5] pt-3">
                {data.logs.map((l) => (
                  <li key={l.id} className="text-[13px]">
                    <span className="font-semibold text-[#111]">{l.type}</span>
                    <span className="text-muted-foreground"> · {formatDate(l.created_date, true)}</span>
                    {l.note && <p className="text-xs text-muted-foreground">{l.note}</p>}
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

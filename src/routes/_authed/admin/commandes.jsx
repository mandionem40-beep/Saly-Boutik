import { useMemo, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Loader2, Search } from "lucide-react";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import EmptyState from "@/components/admin/EmptyState";
import KpiSection from "@/components/admin/KpiSection";
import ExportButton from "@/components/admin/ExportButton";
import { useAsync, rowsOf } from "@/lib/use-async";
import { formatDate, formatFcfa, paymentInfo, statusInfo } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/admin/commandes")({
  head: () => ({ meta: [{ title: "Commandes — Saly Boutik" }] }),
  component: OrdersPage,
});

const DAY = 86400000;
const PAGE_SIZE = 25;

const PERIODS = [
  { value: "today", label: "Aujourd'hui" },
  { value: "7d", label: "7 jours" },
  { value: "30d", label: "30 jours" },
  { value: "all", label: "Tout" },
];

const STATUS_FILTERS = [
  { value: "ALL", label: "Toutes" },
  { value: "pending", label: "En attente" },
  { value: "confirmed", label: "Confirmées" },
  { value: "cancelled", label: "Annulées" },
  { value: "abandoned", label: "Abandonnées" },
];

const num = (value) => Number(value || 0).toLocaleString("fr-FR");
const sum = (list) => list.reduce((total, o) => total + (Number(o.amount) || 0), 0);

function periodStart(key) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  if (key === "today") return start.getTime();
  if (key === "7d") return start.getTime() - 6 * DAY;
  if (key === "30d") return start.getTime() - 29 * DAY;
  return 0;
}

function isAbandoned(order) {
  if (["CONFIRMED", "CANCELLED", "REJECTED"].includes(order.payment_status)) return false;
  return Date.now() - new Date(order.created_date).getTime() > 48 * 3600000;
}

function OrdersPage() {
  const [period, setPeriod] = useState("30d");
  const [status, setStatus] = useState("ALL");
  const [businessId, setBusinessId] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);

  const { data, loading } = useAsync(async () => {
    const [ordersPage, businessesPage] = await Promise.all([
      base44.entities.Order.list({ sort: "-created_date", limit: 500 }),
      base44.entities.Business.list({ sort: "name", limit: 500 }),
    ]);
    return { orders: rowsOf(ordersPage), businesses: rowsOf(businessesPage) };
  }, []);

  const businesses = data?.businesses || [];
  const businessName = (id) => businesses.find((b) => b.id === id)?.name || "";

  const inPeriod = useMemo(() => {
    const from = periodStart(period);
    return (data?.orders || []).filter((order) => new Date(order.created_date).getTime() >= from);
  }, [data, period]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inPeriod.filter((order) => {
      if (businessId && order.business_id !== businessId) return false;
      if (status === "pending" && !["PENDING", "UNPAID"].includes(order.payment_status)) return false;
      if (status === "confirmed" && order.payment_status !== "CONFIRMED") return false;
      if (status === "cancelled" && order.payment_status !== "CANCELLED") return false;
      if (status === "abandoned" && !isAbandoned(order)) return false;
      if (!q) return true;
      return [order.order_number, order.customer_name, order.customer_phone, order.offer_name]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q));
    });
  }, [inPeriod, status, businessId, search]);

  const confirmed = inPeriod.filter((order) => order.payment_status === "CONFIRMED");
  const pending = inPeriod.filter((order) => ["PENDING", "UNPAID"].includes(order.payment_status));
  const cancelled = inPeriod.filter((order) => order.payment_status === "CANCELLED");
  const abandoned = inPeriod.filter(isAbandoned);

  const topBusinesses = useMemo(() => {
    const map = new Map();
    inPeriod.forEach((order) => {
      const key = order.business_id || "direct";
      const row = map.get(key) || { key, label: businessName(key) || order.customer_name || "Commande directe", value: 0 };
      row.value += 1;
      map.set(key, row);
    });
    return [...map.values()].sort((a, b) => b.value - a.value).slice(0, 6);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inPeriod, businesses]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const visible = filtered.slice(current * PAGE_SIZE, current * PAGE_SIZE + PAGE_SIZE);

  const csvRows = filtered.map((order) => ({
    Numéro: order.order_number,
    Date: order.created_date ? new Date(order.created_date).toISOString().slice(0, 16).replace("T", " ") : "",
    Boutique: businessName(order.business_id),
    Client: order.customer_name || "",
    Téléphone: order.customer_phone || "",
    Forfait: order.offer_name || "",
    Montant: Number(order.amount) || 0,
    Paiement: paymentInfo(order.payment_status).label,
    Statut: statusInfo(order.status).label,
  }));

  return (
    <>
      <PageHeader
        title="Commandes"
        description="Commandes reçues, paiements en attente, confirmés, annulés et abandons réels."
        actions={<ExportButton filename="saly-boutik-commandes.csv" rows={csvRows} />}
      />

      <KpiSection
        columns={4}
        items={[
          { label: "Commandes (période)", value: num(inPeriod.length) },
          { label: "Confirmées", value: num(confirmed.length), hint: "Paiement vérifié côté serveur." },
          { label: "En attente", value: num(pending.length) },
          { label: "Abandonnées", value: num(abandoned.length), hint: "Sans paiement depuis plus de 48 h." },
          { label: "Annulées", value: num(cancelled.length) },
          { label: "Valeur des commandes", value: formatFcfa(sum(inPeriod)) },
          { label: "Valeur confirmée", value: formatFcfa(sum(confirmed)) },
          { label: "Boutiques commandées", value: num(new Set(inPeriod.map((o) => o.business_id).filter(Boolean)).size) },
        ]}
      />

      <div className="mt-6 flex flex-col gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            placeholder="Rechercher un numéro, un client, un téléphone…"
            className="min-h-11 w-full rounded-lg border border-[#E5E7EB] bg-white pl-9 pr-3 text-base text-[#111] outline-none focus:border-[#E5242A] sm:text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 rounded-lg border border-[#E5E7EB] bg-white p-1">
            {PERIODS.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => {
                  setPeriod(item.value);
                  setPage(0);
                }}
                className={cn("min-h-8 rounded-md px-2.5 text-[12px] font-semibold", period === item.value ? "bg-[#111] text-white" : "text-[#4A4A4A]")}
              >
                {item.label}
              </button>
            ))}
          </div>
          <select
            value={businessId}
            onChange={(e) => {
              setBusinessId(e.target.value);
              setPage(0);
            }}
            className="min-h-10 rounded-lg border border-[#E5E7EB] bg-white px-3 text-[13px] font-medium text-[#111]"
          >
            <option value="">Toutes les boutiques</option>
            {businesses.map((business) => (
              <option key={business.id} value={business.id}>
                {business.name}
              </option>
            ))}
          </select>
        </div>

        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {STATUS_FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => {
                setStatus(item.value);
                setPage(0);
              }}
              className={cn(
                "min-h-9 shrink-0 rounded-full border px-3 text-xs font-semibold",
                status === item.value ? "border-[#111] bg-[#111] text-white" : "border-[#E5E7EB] bg-white text-[#4A4A4A]"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-4">
          <EmptyState title="Aucune commande" description="Aucune commande ne correspond à ces filtres pour le moment." />
        </div>
      ) : (
        <>
          <div className="mt-4 overflow-hidden rounded-xl border border-[#E5E7EB] bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-left text-sm">
                <thead className="border-b border-[#EFEFEF] bg-[#F8F9FA] text-[11px] uppercase tracking-wide text-muted-foreground">
                  <tr>
                    {["Numéro", "Date", "Boutique", "Client", "Téléphone", "Forfait", "Montant", "Paiement", "Statut"].map((h) => (
                      <th key={h} className="px-4 py-3 font-semibold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visible.map((order) => {
                    const payment = paymentInfo(order.payment_status);
                    const state = statusInfo(order.status);
                    return (
                      <tr key={order.id} className="border-b border-[#F5F5F5] last:border-0 hover:bg-[#FCFCFC]">
                        <td className="px-4 py-3">
                          <Link to="/admin/commandes/$orderId" params={{ orderId: order.id }} className="font-semibold text-[#E5242A] hover:underline">
                            {order.order_number}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{formatDate(order.created_date)}</td>
                        <td className="px-4 py-3 text-[#111]">{businessName(order.business_id) || "—"}</td>
                        <td className="px-4 py-3 text-[#111]">{order.customer_name}</td>
                        <td className="px-4 py-3 text-muted-foreground">{order.customer_phone}</td>
                        <td className="px-4 py-3 text-muted-foreground">{order.offer_name}</td>
                        <td className="px-4 py-3 font-medium text-[#111]">{formatFcfa(order.amount)}</td>
                        <td className="px-4 py-3">
                          <StatusBadge label={payment.label} tone={payment.tone} />
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge label={state.label} tone={state.tone} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[12px] text-muted-foreground">
            <span>
              {filtered.length} commande(s) · page {current + 1} / {pages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPage(Math.max(0, current - 1))}
                disabled={current === 0}
                className="min-h-9 rounded-lg border border-[#E5E7EB] bg-white px-3 font-semibold text-[#111] disabled:opacity-40"
              >
                Précédent
              </button>
              <button
                type="button"
                onClick={() => setPage(Math.min(pages - 1, current + 1))}
                disabled={current >= pages - 1}
                className="min-h-9 rounded-lg border border-[#E5E7EB] bg-white px-3 font-semibold text-[#111] disabled:opacity-40"
              >
                Suivant
              </button>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-[#E5E7EB] bg-white p-4">
            <p className="font-display text-[13px] font-bold text-[#111]">Boutiques qui reçoivent le plus de commandes</p>
            {topBusinesses.length === 0 ? (
              <p className="mt-2 text-[12.5px] text-muted-foreground">Aucune commande sur la période.</p>
            ) : (
              <ul className="mt-3 divide-y divide-[#F5F5F5]">
                {topBusinesses.map((row) => (
                  <li key={row.key} className="flex items-center justify-between py-2 text-[13px]">
                    <span className="font-medium text-[#111]">{row.label}</span>
                    <span className="text-muted-foreground">{num(row.value)} commande(s)</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </>
  );
}

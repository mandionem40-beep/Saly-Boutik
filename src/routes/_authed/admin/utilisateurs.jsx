import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Search, UserPlus, Users } from "lucide-react";
import PageHeader from "@/components/admin/PageHeader";
import KpiSection from "@/components/admin/KpiSection";
import EmptyState from "@/components/admin/EmptyState";
import StatusBadge from "@/components/admin/StatusBadge";
import ExportButton from "@/components/admin/ExportButton";
import { getAdminUsers } from "@/lib/admin-fns";
import { useAsync } from "@/lib/use-async";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/admin/utilisateurs")({
  head: () => ({ meta: [{ title: "Utilisateurs — Saly Boutik" }] }),
  component: UsersPage,
});

const PAGE_SIZE = 25;

const BUSINESS_STATUS = {
  PUBLISHED: { label: "Publiée", tone: "bg-[#DCFCE7] text-[#166534]" },
  DRAFT: { label: "Brouillon", tone: "bg-[#F1F2F4] text-[#111]" },
  INACTIVE: { label: "Inactive", tone: "bg-[#FEE2E2] text-[#991B1B]" },
  SUSPENDED: { label: "Suspendue", tone: "bg-[#FEE2E2] text-[#991B1B]" },
};

const FILTERS = [
  { value: "all", label: "Tous" },
  { value: "withShop", label: "Avec boutique" },
  { value: "published", label: "Publiée" },
  { value: "admins", label: "Administrateurs" },
];

const num = (value) => Number(value || 0).toLocaleString("fr-FR");

function UsersPage() {
  const fetchUsers = useServerFn(getAdminUsers);
  const { data, loading } = useAsync(() => fetchUsers(), []);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(0);

  const users = data?.users || [];
  const totals = data?.totals || {};

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((user) => {
      if (filter === "withShop" && !user.business) return false;
      if (filter === "published" && user.business?.status !== "PUBLISHED") return false;
      if (filter === "admins" && user.role !== "admin") return false;
      if (!q) return true;
      return [user.email, user.full_name, user.business?.name]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q));
    });
  }, [users, search, filter]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const visible = filtered.slice(current * PAGE_SIZE, current * PAGE_SIZE + PAGE_SIZE);

  const csvRows = filtered.map((user) => ({
    Email: user.email,
    Nom: user.full_name,
    Rôle: user.role,
    Inscription: user.created_date ? new Date(user.created_date).toISOString().slice(0, 10) : "",
    Boutique: user.business?.name || "",
    "Statut boutique": user.business ? BUSINESS_STATUS[user.business.status]?.label || user.business.status || "" : "",
    Visites: user.visits,
  }));

  return (
    <>
      <PageHeader
        title="Utilisateurs"
        description="Inscriptions, comptes, boutiques rattachées et activité réelle sur la plateforme."
        actions={<ExportButton filename="saly-boutik-utilisateurs.csv" rows={csvRows} />}
      />

      {loading && !data ? (
        <div className="flex justify-center py-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : (
        <>
          <KpiSection
            columns={4}
            items={[
              { label: "Total inscrits", value: num(totals.total), icon: Users, tone: "primary" },
              { label: "Aujourd'hui", value: num(totals.today), icon: UserPlus },
              { label: "7 derniers jours", value: num(totals.last7) },
              { label: "30 derniers jours", value: num(totals.last30) },
              { label: "Inscriptions commencées", value: num(totals.started), hint: "Formulaire ouvert." },
              { label: "Inscriptions terminées", value: num(totals.completed) },
              { label: "Inscriptions abandonnées", value: num(totals.abandoned) },
              { label: "Avec boutique", value: num(totals.withShop) },
              { label: "Boutique publiée", value: num(totals.published) },
              { label: "Administrateurs", value: num(totals.admins) },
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
                placeholder="Rechercher un email, un nom ou une boutique…"
                className="min-h-11 w-full rounded-lg border border-[#E5E7EB] bg-white pl-9 pr-3 text-base text-[#111] outline-none focus:border-[#E5242A] sm:text-sm"
              />
            </div>
            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
              {FILTERS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => {
                    setFilter(item.value);
                    setPage(0);
                  }}
                  className={cn(
                    "min-h-9 shrink-0 rounded-full border px-3 text-xs font-semibold",
                    filter === item.value
                      ? "border-[#111] bg-[#111] text-white"
                      : "border-[#E5E7EB] bg-white text-[#4A4A4A]"
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="Aucun utilisateur"
                description="Aucun compte ne correspond à cette recherche pour le moment."
              />
            </div>
          ) : (
            <>
              <div className="mt-4 overflow-hidden rounded-xl border border-[#E5E7EB] bg-white">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[820px] text-left text-sm">
                    <thead className="border-b border-[#EFEFEF] bg-[#F8F9FA] text-[11px] uppercase tracking-wide text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Utilisateur</th>
                        <th className="px-4 py-3 font-semibold">Inscription</th>
                        <th className="px-4 py-3 font-semibold">Rôle</th>
                        <th className="px-4 py-3 font-semibold">Boutique</th>
                        <th className="px-4 py-3 font-semibold">Statut</th>
                        <th className="px-4 py-3 text-right font-semibold">Visiteurs</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visible.map((user) => {
                        const status = user.business ? BUSINESS_STATUS[user.business.status] : null;
                        return (
                          <tr key={user.id} className="border-b border-[#F5F5F5] last:border-0">
                            <td className="px-4 py-3">
                              <p className="font-semibold text-[#111]">{user.full_name || "Sans nom"}</p>
                              <p className="truncate text-[11.5px] text-muted-foreground">{user.email}</p>
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">{formatDate(user.created_date)}</td>
                            <td className="px-4 py-3">
                              <span
                                className={cn(
                                  "rounded px-1.5 py-0.5 text-[10px] font-bold uppercase",
                                  user.role === "admin" ? "bg-[#111] text-white" : "bg-[#F1F2F4] text-[#111]"
                                )}
                              >
                                {user.role}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              {user.business ? (
                                <span className="font-medium text-[#111]">{user.business.name}</span>
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              {status ? (
                                <StatusBadge label={status.label} tone={status.tone} />
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right font-medium text-[#111]">{num(user.visits)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between text-[12px] text-muted-foreground">
                <span>
                  {filtered.length} utilisateur(s) · page {current + 1} / {pages}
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
            </>
          )}
        </>
      )}
    </>
  );
}

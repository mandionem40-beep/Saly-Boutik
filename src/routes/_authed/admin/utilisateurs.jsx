import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Clock, Crown, Loader2, MessageCircle, Phone, Search, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { setVipAccess } from "@/lib/vip-fns";
import PageHeader from "@/components/admin/PageHeader";
import KpiSection from "@/components/admin/KpiSection";
import EmptyState from "@/components/admin/EmptyState";
import StatusBadge from "@/components/admin/StatusBadge";
import ExportButton from "@/components/admin/ExportButton";
import { getAdminUsers } from "@/lib/admin-fns";
import { useAsync } from "@/lib/use-async";
import { formatDate, waLink } from "@/lib/format";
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
  { value: "active", label: "Actifs (7 j)" },
  { value: "idle", label: "Peu actifs (8–30 j)" },
  { value: "inactive", label: "Inactifs (+30 j)" },
  { value: "noShop", label: "Sans boutique" },
  { value: "blocked", label: "Hors ligne / à renouveler" },
  { value: "vip", label: "Accès offert" },
  { value: "withShop", label: "Avec boutique" },
  { value: "noPhone", label: "Sans numéro" },
  { value: "admins", label: "Administrateurs" },
];

// Vue « Relances » : seulement les commerçants à recontacter.
const RELANCE_FILTERS = [
  { value: "toRelance", label: "À relancer" },
  { value: "inactive", label: "Inactifs (+30 j)" },
  { value: "idle", label: "Peu actifs (8–30 j)" },
  { value: "blocked", label: "Hors ligne / à renouveler" },
  { value: "noShop", label: "Sans boutique" },
  { value: "noPhone", label: "Sans numéro" },
];

const ACTIVITY = {
  active: { label: "Actif", tone: "bg-[#DCFCE7] text-[#166534]" },
  idle: { label: "Peu actif", tone: "bg-[#FEF3C7] text-[#92400E]" },
  inactive: { label: "Inactif", tone: "bg-[#FEE2E2] text-[#991B1B]" },
  never: { label: "Jamais revenu", tone: "bg-[#F1F2F4] text-[#4A4A4A]" },
};

function idleLabel(user) {
  if (user.days_idle === null || user.days_idle === undefined) return "Aucune activité";
  if (user.days_idle === 0) return "Aujourd'hui";
  if (user.days_idle === 1) return "Hier";
  return `Il y a ${user.days_idle} jours`;
}

// Message de relance WhatsApp adapté à la situation du commerçant.
function relanceMessage(user) {
  const first = String(user.full_name || "").split(" ")[0] || "";
  const hello = `Bonjour${first ? ` ${first}` : ""} 👋, c'est l'équipe Saly Boutik.`;
  if (user.access?.reason === "expired") {
    return `${hello} Ton abonnement ${user.access.plan_name || ""} est arrivé à échéance et ta boutique est hors ligne. Tu peux la remettre en ligne depuis ton espace (Publier). As-tu besoin d'aide pour le paiement ?`;
  }
  if (user.access?.reason === "free_ended") {
    return `${hello} Ta période gratuite est terminée et ta boutique est hors ligne. Tes produits sont conservés : choisis un forfait pour la remettre en ligne. Je peux t'aider à choisir ?`;
  }
  if (!user.business) {
    return `${hello} Tu as créé ton compte mais pas encore ta boutique. As-tu rencontré un blocage ? Je peux t'aider à la mettre en ligne en quelques minutes.`;
  }
  if (user.activity === "inactive" || user.activity === "never") {
    return `${hello} Ça fait un moment qu'on ne t'a pas vu sur ta boutique ${user.business.name}. Tout se passe bien ? As-tu besoin d'aide pour ajouter tes produits ou partager ton QR Code ?`;
  }
  return `${hello} Je prends des nouvelles de ta boutique ${user.business.name}. As-tu des questions ou un blocage ?`;
}

const num = (value) => Number(value || 0).toLocaleString("fr-FR");

export function UsersPage({ mode = "users" }) {
  const relances = mode === "relances";
  const fetchUsers = useServerFn(getAdminUsers);
  const { data, loading, reload } = useAsync(() => fetchUsers(), []);
  const saveVip = useServerFn(setVipAccess);
  const [vipBusy, setVipBusy] = useState("");
  const toggleVip = async (user) => {
    if (!user.vip && !window.confirm(`Offrir l'accès illimité (Premium gratuit, sans facturation) à ${user.business?.name || user.email} ?`)) return;
    setVipBusy(user.id);
    try {
      await saveVip({ data: { email: user.email, enabled: !user.vip } });
      toast.success(user.vip ? "Accès offert retiré." : "Accès illimité offert.");
      reload();
    } catch (err) {
      toast.error(err?.message || "Modification impossible.");
    } finally {
      setVipBusy("");
    }
  };
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState(relances ? "toRelance" : "all");
  const [page, setPage] = useState(0);

  const users = data?.users || [];
  const totals = data?.totals || {};

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((user) => {
      if (relances && user.role === "admin") return false;
      if (
        filter === "toRelance" &&
        !(["idle", "inactive", "never"].includes(user.activity) || user.access?.blocked || !user.business)
      )
        return false;
      if (filter === "withShop" && !user.business) return false;
      if (filter === "noShop" && user.business) return false;
      if (filter === "published" && user.business?.status !== "PUBLISHED") return false;
      if (filter === "admins" && user.role !== "admin") return false;
      if (filter === "active" && user.activity !== "active") return false;
      if (filter === "idle" && user.activity !== "idle") return false;
      if (filter === "inactive" && !["inactive", "never"].includes(user.activity)) return false;
      if (filter === "blocked" && !user.access?.blocked) return false;
      if (filter === "vip" && !user.vip) return false;
      if (filter === "noPhone" && user.phone) return false;
      if (!q) return true;
      return [user.email, user.full_name, user.business?.name, user.phone]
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
    Téléphone: user.phone || "",
    "Dernière activité": user.last_active_at ? new Date(user.last_active_at).toISOString().slice(0, 10) : "",
    Rôle: user.role,
    Inscription: user.created_date ? new Date(user.created_date).toISOString().slice(0, 10) : "",
    Boutique: user.business?.name || "",
    "Statut boutique": user.business ? BUSINESS_STATUS[user.business.status]?.label || user.business.status || "" : "",
    Visites: user.visits,
  }));

  return (
    <>
      <PageHeader
        title={relances ? "Relances" : "Utilisateurs"}
        description={
          relances
            ? "Commerçants peu actifs, inactifs, hors ligne ou sans boutique : relance-les en un clic sur WhatsApp."
            : "Numéros, activité et relances WhatsApp des commerçants. Filtre les inactifs pour les relancer."
        }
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
              { label: "Actifs (7 jours)", value: num(totals.active7) },
              { label: "Inactifs (+30 jours)", value: num(totals.inactive30) },
              { label: "Boutiques hors ligne", value: num(totals.blocked), hint: "Abonnement ou période gratuite terminés." },
              { label: "Avec numéro", value: num(totals.withPhone), icon: Phone },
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
              {(relances ? RELANCE_FILTERS : FILTERS).map((item) => (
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
                  <table className="w-full min-w-[1100px] text-left text-sm">
                    <thead className="border-b border-[#EFEFEF] bg-[#F8F9FA] text-[11px] uppercase tracking-wide text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Utilisateur</th>
                        <th className="px-4 py-3 font-semibold">Contact</th>
                        <th className="px-4 py-3 font-semibold">Activité</th>
                        <th className="px-4 py-3 font-semibold">Inscription</th>
                        <th className="px-4 py-3 font-semibold">Rôle</th>
                        <th className="px-4 py-3 font-semibold">Boutique</th>
                        <th className="px-4 py-3 font-semibold">Statut</th>
                        <th className="px-4 py-3 font-semibold">Accès offert</th>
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
                            <td className="px-4 py-3">
                              {user.phone ? (
                                <div className="flex flex-col gap-1">
                                  <span className="text-[12px] font-medium text-[#111]">{user.phone}</span>
                                  <a
                                    href={waLink(user.phone, relanceMessage(user))}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex min-h-8 w-fit items-center gap-1.5 rounded-lg bg-[#16A34A] px-2.5 text-[11.5px] font-semibold text-white hover:bg-[#15803D]"
                                  >
                                    <MessageCircle className="h-3.5 w-3.5" /> Relancer sur WhatsApp
                                  </a>
                                </div>
                              ) : (
                                <span className="text-[11.5px] text-muted-foreground">Pas de numéro</span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <StatusBadge
                                label={(ACTIVITY[user.activity] || ACTIVITY.never).label}
                                tone={(ACTIVITY[user.activity] || ACTIVITY.never).tone}
                              />
                              <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                                <Clock className="h-3 w-3" /> {idleLabel(user)}
                              </p>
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
                              {user.access?.blocked ? (
                                <StatusBadge
                                  label={user.access.reason === "expired" ? "À renouveler" : user.access.reason === "free_ended" ? "Gratuit terminé" : "Suspendue"}
                                  tone="bg-[#FEE2E2] text-[#991B1B]"
                                />
                              ) : status ? (
                                <StatusBadge label={status.label} tone={status.tone} />
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <button
                                type="button"
                                onClick={() => toggleVip(user)}
                                disabled={vipBusy === user.id}
                                title={user.vip_note || ""}
                                className={cn(
                                  "inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 text-[11.5px] font-bold disabled:opacity-50",
                                  user.vip ? "bg-[#111] text-[#F7D774]" : "border border-[#E5E7EB] bg-white text-[#4A4A4A] hover:border-[#111]"
                                )}
                              >
                                {vipBusy === user.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Crown className="h-3.5 w-3.5" />}
                                {user.vip ? "Illimité" : "Offrir"}
                              </button>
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

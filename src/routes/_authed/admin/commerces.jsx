import { useMemo, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ExternalLink, Loader2, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import EmptyState from "@/components/admin/EmptyState";
import { useAsync, rowsOf } from "@/lib/use-async";
import { formatDate, slugify } from "@/lib/format";
import { ACTIVITIES, activityByKey } from "@/lib/activity-config";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const STATUS = {
  PUBLISHED: { label: "Publié", tone: "bg-[#DCFCE7] text-[#166534]" },
  DRAFT: { label: "Brouillon", tone: "bg-[#F1F2F4] text-[#111]" },
  INACTIVE: { label: "Inactif", tone: "bg-[#FEE2E2] text-[#991B1B]" },
  SUSPENDED: { label: "Suspendu", tone: "bg-[#FEE2E2] text-[#991B1B]" },
};

export const Route = createFileRoute("/_authed/admin/commerces")({
  head: () => ({ meta: [{ title: "Boutiques — Saly Boutik" }] }),
  component: BusinessesPage,
});

function BusinessesPage() {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", slug: "", customer_id: "", activity_category: "" });

  const { data, loading, reload } = useAsync(async () => {
    const [businesses, customers] = await Promise.all([
      base44.entities.Business.list({ sort: "-created_date", limit: 200 }),
      base44.entities.Customer.list({ sort: "-created_date", limit: 300 }),
    ]);
    return { businesses: rowsOf(businesses), customers: rowsOf(customers) };
  }, []);

  const businesses = data?.businesses || [];
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return businesses;
    return businesses.filter((b) =>
      [b.name, b.slug, b.category, b.phone].filter(Boolean).some((v) => String(v).toLowerCase().includes(q))
    );
  }, [businesses, search]);

  const create = async () => {
    if (!form.name.trim()) return toast.error("Indiquez le nom du commerce");
    setSaving(true);
    try {
      const slug = slugify(form.slug || form.name);
      // La catégorie d'activité adapte automatiquement la vitrine : section,
      // bouton, type de contenu, affichage et catégories proposées.
      const activity = activityByKey(form.activity_category);
      const business = await base44.entities.Business.create({
        name: form.name.trim(),
        slug,
        customer_id: form.customer_id || null,
        status: "DRAFT",
        activity_category: form.activity_category || "",
        item_type: activity.item_type,
        display_mode: activity.display,
        categories: activity.categories,
        category: form.activity_category ? activity.label : "",
      });
      // Chaque boutique créée reçoit son QR Code : elle est retrouvable
      // immédiatement dans la page QR Codes.
      await base44.entities.QrCode.create({
        business_id: business.id,
        business_name: business.name,
        code: `${slug.slice(0, 10)}-${Math.random().toString(36).slice(2, 8)}`,
        label: business.name,
        destination_path: `/b/${slug}`,
        status: "ACTIVE",
        scans: 0,
      });
      setForm({ name: "", slug: "", customer_id: "", activity_category: "" });
      setOpen(false);
      toast.success("Commerce créé");
      await reload();
    } catch (err) {
      toast.error(err?.message || "Création impossible (adresse déjà utilisée ?)");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Boutiques"
        description="Fiches commerces, pages commerciales et QR Codes."
        actions={
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#E5242A] px-4 text-[13px] font-semibold text-white hover:bg-[#C81D23]"
          >
            <Plus className="h-3.5 w-3.5" /> Nouveau commerce
          </button>
        }
      />

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher un commerce…"
          className="min-h-11 w-full rounded-lg border border-[#E5E7EB] bg-white pl-9 pr-3 text-base text-[#111] outline-none focus:border-[#E5242A] sm:text-sm"
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="Aucun commerce"
          description="Créez une fiche commerce depuis une commande payée, ou directement ici."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((b) => {
            const s = STATUS[b.status] || STATUS.DRAFT;
            return (
              <div key={b.id} className="rounded-xl border border-[#E5E7EB] bg-white p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      to="/admin/commerces/$businessId"
                      params={{ businessId: b.id }}
                      className="truncate font-display text-[15px] font-extrabold text-[#111] hover:text-[#E5242A]"
                    >
                      {b.name}
                    </Link>
                    <p className="truncate text-[11px] text-muted-foreground">/b/{b.slug}</p>
                  </div>
                  <StatusBadge label={s.label} tone={s.tone} />
                </div>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  {b.category || "Catégorie non renseignée"} · créé le {formatDate(b.created_date)}
                </p>
                <div className="mt-3 flex gap-2">
                  <Link
                    to="/admin/commerces/$businessId"
                    params={{ businessId: b.id }}
                    className="inline-flex min-h-9 flex-1 items-center justify-center rounded-lg bg-[#111] text-[12px] font-semibold text-white"
                  >
                    Configurer
                  </Link>
                  {b.status === "PUBLISHED" && (
                    <a
                      href={`/b/${b.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#E5E7EB] px-2 text-[12px] font-semibold text-[#111]"
                    >
                      <ExternalLink className="h-3 w-3" /> Voir
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nouveau commerce</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value, slug: slugify(e.target.value) }))}
              placeholder="Nom du commerce"
              className="min-h-11 w-full rounded-lg border border-[#E5E7EB] px-3 text-base outline-none focus:border-[#E5242A] sm:text-sm"
            />
            <div className="flex items-center gap-1.5">
              <span className="text-sm text-muted-foreground">/b/</span>
              <input
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: slugify(e.target.value) }))}
                placeholder="nom-du-commerce"
                className="min-h-11 flex-1 rounded-lg border border-[#E5E7EB] px-3 text-base outline-none focus:border-[#E5242A] sm:text-sm"
              />
            </div>
            <select
              value={form.activity_category}
              onChange={(e) => setForm((f) => ({ ...f, activity_category: e.target.value }))}
              className="min-h-11 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-base outline-none focus:border-[#E5242A] sm:text-sm"
            >
              <option value="">Catégorie d'activité (commerce général)</option>
              {ACTIVITIES.map((a) => (
                <option key={a.key} value={a.key}>
                  {a.label}
                </option>
              ))}
            </select>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Section « {activityByKey(form.activity_category).section_label} » · bouton «{" "}
              {activityByKey(form.activity_category).cta_label} »
            </p>
            <select
              value={form.customer_id}
              onChange={(e) => setForm((f) => ({ ...f, customer_id: e.target.value }))}
              className="min-h-11 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-base outline-none focus:border-[#E5242A] sm:text-sm"
            >
              <option value="">Client associé (optionnel)</option>
              {(data?.customers || []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.first_name} {c.last_name} — {c.phone}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={create}
              disabled={saving}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#E5242A] text-sm font-semibold text-white disabled:opacity-50"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />} Créer
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

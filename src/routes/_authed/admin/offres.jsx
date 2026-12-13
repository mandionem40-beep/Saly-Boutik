import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/admin/PageHeader";
import EmptyState from "@/components/admin/EmptyState";
import { useAsync, rowsOf } from "@/lib/use-async";
import { formatFcfa, slugify } from "@/lib/format";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import OfferPlanEditor from "@/components/admin/OfferPlanEditor";

export const Route = createFileRoute("/_authed/admin/offres")({
  head: () => ({ meta: [{ title: "Offres — Saly Boutik" }] }),
  component: OffersAdminPage,
});

const LIMIT_FIELDS = [
  ["max_links", "Boutons"],
  ["max_products", "Produits"],
  ["max_promotions", "Promos"],
];

const inputCls =
  "mt-1 min-h-10 w-full rounded-lg border border-[#E5E7EB] px-3 text-base outline-none focus:border-[#E5242A] sm:text-sm";
const dialogInputCls =
  "min-h-11 w-full rounded-lg border border-[#E5E7EB] px-3 text-base outline-none focus:border-[#E5242A] sm:text-sm";
const labelCls = "text-[11px] font-semibold uppercase tracking-wide text-muted-foreground";

function OffersAdminPage() {
  const [drafts, setDrafts] = useState({});
  const [busy, setBusy] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", price: "", description: "" });

  const { data, loading, reload } = useAsync(async () => {
    const page = await base44.entities.Offer.list({ sort: "sort_order", limit: 50 });
    return rowsOf(page);
  }, []);

  const offers = data || [];

  const draftOf = (o) =>
    drafts[o.id] || {
      name: o.name || "",
      price: o.price ?? "",
      description: o.description || "",
      features: (o.features || []).join("\n"),
      is_active: o.is_active !== false,
      is_featured: !!o.is_featured,
      sort_order: o.sort_order || 0,
      max_links: o.max_links ?? 12,
      max_products: o.max_products ?? 30,
      max_categories: o.max_categories ?? 5,
      max_promotions: o.max_promotions ?? 5,
      max_stories: o.max_stories ?? 0,
      story_types: o.story_types || ["FLASH", "PRODUCT", "VIDEO", "NEW", "STATUS", "TIPS"],
      story_durations: o.story_durations || ["24h", "48h", "7d", "unlimited"],
      allow_videos: o.allow_videos !== false,
      allow_flash_promotions: o.allow_flash_promotions !== false,
      max_story_video_mb: o.max_story_video_mb ?? 500,
      max_video_seconds: o.max_video_seconds ?? 300,
      max_image_mb: o.max_image_mb ?? 5,
      card_layout: o.card_layout || "standard",
      category_layout: o.category_layout || "band",
      custom_theme: o.custom_theme !== false,
      catalog_enabled: o.catalog_enabled !== false,
      chariow_product_id: o.chariow_product_id || "",
      monthly_price: o.monthly_price ?? 1500,
      chariow_monthly_product_id: o.chariow_monthly_product_id || "",
    };

  const setDraft = (id, patch) =>
    setDrafts((d) => ({ ...d, [id]: { ...(d[id] || draftOf(offers.find((o) => o.id === id))), ...patch } }));

  const save = async (o) => {
    const d = draftOf(o);
    setBusy(o.id);
    try {
      await base44.entities.Offer.update(o.id, {
        name: d.name,
        price: Number(d.price) || 0,
        description: d.description,
        features: d.features.split("\n").map((f) => f.trim()).filter(Boolean),
        is_active: d.is_active,
        is_featured: d.is_featured,
        sort_order: Number(d.sort_order) || 0,
        max_links: Number(d.max_links) || 0,
        max_products: Number(d.max_products) || 0,
        max_categories: Number(d.max_categories) || 0,
        max_promotions: Number(d.max_promotions) || 0,
        max_stories: Number(d.max_stories) || 0,
        story_types: d.story_types,
        story_durations: d.story_durations,
        allow_videos: d.allow_videos,
        allow_flash_promotions: d.allow_flash_promotions,
        max_story_video_mb: Number(d.max_story_video_mb) || 0,
        max_video_seconds: Number(d.max_video_seconds) || 0,
        max_image_mb: Number(d.max_image_mb) || 0,
        card_layout: d.card_layout,
        category_layout: d.category_layout,
        custom_theme: d.custom_theme,
        catalog_enabled: d.catalog_enabled,
        chariow_product_id: String(d.chariow_product_id || "").trim(),
        monthly_price: Number(d.monthly_price) || 0,
        chariow_monthly_product_id: String(d.chariow_monthly_product_id || "").trim(),
      });
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[o.id];
        return next;
      });
      toast.success("Offre enregistrée");
      await reload();
    } catch (err) {
      toast.error(err?.message || "Enregistrement impossible");
    } finally {
      setBusy("");
    }
  };

  const create = async () => {
    if (!form.name.trim()) return toast.error("Nom obligatoire");
    setBusy("new");
    try {
      await base44.entities.Offer.create({
        name: form.name.trim(),
        slug: slugify(form.name),
        price: Number(form.price) || 0,
        description: form.description.trim(),
        features: [],
        is_active: true,
        is_featured: false,
        sort_order: offers.length + 1,
      });
      setForm({ name: "", price: "", description: "" });
      setOpen(false);
      toast.success("Offre créée");
      await reload();
    } catch (err) {
      toast.error(err?.message || "Création impossible");
    } finally {
      setBusy("");
    }
  };

  const remove = async (o) => {
    try {
      await base44.entities.Offer.delete(o.id);
      toast.success("Offre supprimée");
      await reload();
    } catch (err) {
      toast.error(err?.message || "Suppression impossible");
    }
  };

  return (
    <>
      <PageHeader
        title="Offres"
        description="Tarifs et prestations affichés sur le site. Les prix ne sont jamais figés dans le code."
        actions={
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#E5242A] px-4 text-[13px] font-semibold text-white hover:bg-[#C81D23]"
          >
            <Plus className="h-3.5 w-3.5" /> Nouvelle offre
          </button>
        }
      />

      {loading ? (
        <div className="flex justify-center py-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : offers.length === 0 ? (
        <EmptyState title="Aucune offre" description="Créez au moins une offre pour permettre les commandes." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {offers.map((o) => {
            const d = draftOf(o);
            return (
              <div key={o.id} className="rounded-xl border border-[#E5E7EB] bg-white p-5">
                <div className="flex items-center justify-between">
                  <p className="font-display text-sm font-extrabold text-[#111]">
                    {o.name}{" "}
                    <span className="text-[#E5242A]">
                      · {formatFcfa(o.price)} puis {formatFcfa(o.monthly_price ?? 1500)} / mois
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() => remove(o)}
                    aria-label="Supprimer l'offre"
                    className="text-muted-foreground hover:text-[#E5242A]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>Nom</label>
                    <input value={d.name} onChange={(e) => setDraft(o.id, { name: e.target.value })} className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>Prix du forfait, 31 jours (FCFA)</label>
                    <input
                      value={d.price}
                      onChange={(e) => setDraft(o.id, { price: e.target.value })}
                      inputMode="numeric"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Abonnement (FCFA / mois)</label>
                    <input
                      value={d.monthly_price}
                      onChange={(e) => setDraft(o.id, { monthly_price: e.target.value })}
                      inputMode="numeric"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Produit Chariow mensualité</label>
                    <input
                      value={d.chariow_monthly_product_id}
                      onChange={(e) => setDraft(o.id, { chariow_monthly_product_id: e.target.value })}
                      placeholder="prd_… au prix de la mensualité"
                      className={inputCls}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelCls}>Description</label>
                    <input
                      value={d.description}
                      onChange={(e) => setDraft(o.id, { description: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelCls}>Prestations (une par ligne)</label>
                    <textarea
                      value={d.features}
                      onChange={(e) => setDraft(o.id, { features: e.target.value })}
                      rows={4}
                      className="mt-1 w-full rounded-lg border border-[#E5E7EB] p-3 text-base outline-none focus:border-[#E5242A] sm:text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelCls}>Produit Chariow intégration (ID ou slug)</label>
                    <input
                      value={d.chariow_product_id}
                      onChange={(e) => setDraft(o.id, { chariow_product_id: e.target.value })}
                      placeholder="prd_… — même prix que l'intégration"
                      className={inputCls}
                    />
                    <p className="mt-1 text-[10.5px] text-muted-foreground">
                      Nécessaire seulement si Chariow est le moyen de paiement actif.
                    </p>
                  </div>
                  <div>
                    <label className={labelCls}>Ordre</label>
                    <input
                      value={d.sort_order}
                      onChange={(e) => setDraft(o.id, { sort_order: e.target.value })}
                      inputMode="numeric"
                      className={inputCls}
                    />
                  </div>
                  <div className="flex items-end gap-3">
                    <label className="flex items-center gap-2 text-[12px] font-medium text-[#111]">
                      <input
                        type="checkbox"
                        checked={d.is_active}
                        onChange={(e) => setDraft(o.id, { is_active: e.target.checked })}
                        className="h-4 w-4 accent-[#E5242A]"
                      />
                      Active
                    </label>
                    <label className="flex items-center gap-2 text-[12px] font-medium text-[#111]">
                      <input
                        type="checkbox"
                        checked={d.is_featured}
                        onChange={(e) => setDraft(o.id, { is_featured: e.target.checked })}
                        className="h-4 w-4 accent-[#E5242A]"
                      />
                      Recommandée
                    </label>
                  </div>
                </div>

                <div className="mt-4 rounded-lg bg-[#F8F9FA] p-3">
                  <p className={labelCls}>Limites de personnalisation</p>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {LIMIT_FIELDS.map(([key, label]) => (
                      <div key={key}>
                        <label className="text-[10px] font-medium text-muted-foreground">{label}</label>
                        <input
                          value={d[key]}
                          onChange={(e) => setDraft(o.id, { [key]: e.target.value })}
                          inputMode="numeric"
                          className="mt-0.5 min-h-9 w-full rounded-md border border-[#E5E7EB] px-2 text-base outline-none focus:border-[#E5242A] sm:text-[12px]"
                        />
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-3">
                    <label className="flex items-center gap-2 text-[11px] font-medium text-[#111]">
                      <input
                        type="checkbox"
                        checked={d.custom_theme}
                        onChange={(e) => setDraft(o.id, { custom_theme: e.target.checked })}
                        className="h-4 w-4 accent-[#E5242A]"
                      />
                      Couleurs personnalisables
                    </label>
                    <label className="flex items-center gap-2 text-[11px] font-medium text-[#111]">
                      <input
                        type="checkbox"
                        checked={d.catalog_enabled}
                        onChange={(e) => setDraft(o.id, { catalog_enabled: e.target.checked })}
                        className="h-4 w-4 accent-[#E5242A]"
                      />
                      Catalogue complet
                    </label>
                  </div>
                </div>

                <OfferPlanEditor draft={d} onChange={(patch) => setDraft(o.id, patch)} />

                <button
                  type="button"
                  onClick={() => save(o)}
                  disabled={busy === o.id}
                  className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#111] px-4 text-[13px] font-semibold text-white disabled:opacity-50"
                >
                  {busy === o.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                  Enregistrer
                </button>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nouvelle offre</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Nom de l'offre"
              className={dialogInputCls}
            />
            <input
              value={form.price}
              onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
              placeholder="Prix en FCFA"
              inputMode="numeric"
              className={dialogInputCls}
            />
            <input
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Description courte"
              className={dialogInputCls}
            />
            <button
              type="button"
              onClick={create}
              disabled={busy === "new"}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#E5242A] text-sm font-semibold text-white disabled:opacity-50"
            >
              {busy === "new" && <Loader2 className="h-4 w-4 animate-spin" />} Créer l'offre
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

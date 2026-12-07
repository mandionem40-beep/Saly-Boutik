import { useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { useAsync, rowsOf } from "@/lib/use-async";
import ProductsPanel from "./ProductsPanel";
import PromotionsPanel from "./PromotionsPanel";
import { cn } from "@/lib/utils";

export default function BusinessCatalog({ business }) {
  const [tab, setTab] = useState("products");
  const [busy, setBusy] = useState(false);
  const [update, setUpdate] = useState({ title: "", body: "" });

  const { data, loading, reload } = useAsync(async () => {
    const [products, promotions, updates] = await Promise.all([
      base44.entities.BusinessProduct.filter({ business_id: business.id }, { sort: "sort_order", limit: 100 }),
      base44.entities.BusinessPromotion.filter({ business_id: business.id }, { sort: "-created_date", limit: 100 }),
      base44.entities.BusinessUpdate.filter({ business_id: business.id }, { sort: "-created_date", limit: 100 }),
    ]);
    return { products: rowsOf(products), promotions: rowsOf(promotions), updates: rowsOf(updates) };
  }, [business.id]);

  const addUpdate = async () => {
    if (!update.title.trim()) return toast.error("Titre obligatoire");
    setBusy(true);
    try {
      await base44.entities.BusinessUpdate.create({
        business_id: business.id,
        title: update.title.trim(),
        body: update.body.trim(),
        is_published: true,
      });
      setUpdate({ title: "", body: "" });
      toast.success("Nouveauté publiée");
      await reload();
    } finally {
      setBusy(false);
    }
  };

  const remove = async (entity, id) => {
    await base44.entities[entity].delete(id);
    toast.success("Supprimé");
    await reload();
  };

  const TABS = [
    { key: "products", label: `Produits (${data?.products?.length || 0})` },
    { key: "promotions", label: `Promotions (${data?.promotions?.length || 0})` },
    { key: "updates", label: `Nouveautés (${data?.updates?.length || 0})` },
  ];

  return (
    <div className="space-y-4">
      <div className="no-scrollbar flex gap-2 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={cn(
              "min-h-9 shrink-0 rounded-full px-3 text-[12px] font-semibold",
              tab === t.key ? "bg-[#111] text-white" : "bg-[#F5F6F8] text-[#4A4A4A]"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-8 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
        </div>
      ) : (
        <>
          {tab === "products" && <ProductsPanel business={business} products={data?.products || []} onChanged={reload} />}
          {tab === "promotions" && (
            <PromotionsPanel
              business={business}
              promotions={data?.promotions || []}
              products={data?.products || []}
              onChanged={reload}
            />
          )}
          {tab === "updates" && (
            <div className="space-y-3">
              <div className="grid gap-2">
                <input
                  value={update.title}
                  onChange={(e) => setUpdate((u) => ({ ...u, title: e.target.value }))}
                  placeholder="Titre de la nouveauté"
                  className="min-h-10 rounded-lg border border-[#E5E7EB] px-3 text-base outline-none focus:border-[#E5242A] sm:text-[13px]"
                />
                <textarea
                  value={update.body}
                  onChange={(e) => setUpdate((u) => ({ ...u, body: e.target.value }))}
                  rows={2}
                  placeholder="Message (optionnel)"
                  className="rounded-lg border border-[#E5E7EB] p-3 text-base outline-none focus:border-[#E5242A] sm:text-[13px]"
                />
                <button
                  type="button"
                  onClick={addUpdate}
                  disabled={busy}
                  className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-[#E5242A] px-4 text-[13px] font-semibold text-white disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" /> Publier
                </button>
              </div>
              <ul className="divide-y divide-[#F5F5F5]">
                {(data?.updates || []).map((u) => (
                  <li key={u.id} className="flex items-center gap-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-[#111]">{u.title}</p>
                      <p className="truncate text-[11px] text-muted-foreground">{u.body || "—"}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => remove("BusinessUpdate", u.id)}
                      aria-label="Supprimer"
                      className="text-muted-foreground hover:text-[#E5242A]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
                {(data?.updates || []).length === 0 && (
                  <li className="py-4 text-[13px] text-muted-foreground">Aucune nouveauté publiée.</li>
                )}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}

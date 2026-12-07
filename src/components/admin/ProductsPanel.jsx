import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Image } from "@/components/ui/image";
import { formatFcfa } from "@/lib/format";
import DragRow from "@/components/admin/page-editor/DragRow";
import ProductDialog from "./ProductDialog";

const iconBtn = "p-1 text-muted-foreground hover:text-[#111]";

export default function ProductsPanel({ business, products = [], onChanged, maxProducts }) {
  const [dialog, setDialog] = useState(null);
  const limitReached = Number(maxProducts) > 0 && products.length >= Number(maxProducts);

  const categories = useMemo(() => {
    const set = new Set(business?.categories || []);
    products.forEach((p) => p.category && set.add(p.category));
    return Array.from(set);
  }, [business, products]);

  const reorder = async (from, to) => {
    const next = [...products];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    await base44.entities.BusinessProduct.bulkUpdate(next.map((product, index) => ({ id: product.id, sort_order: index })));
    await onChanged?.();
  };

  const move = async (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= products.length) return;
    await reorder(index, target);
  };

  const toggleHidden = async (product) => {
    await base44.entities.BusinessProduct.update(product.id, { is_hidden: !product.is_hidden });
    await onChanged?.();
  };

  const remove = async (product) => {
    await base44.entities.BusinessProduct.delete(product.id);
    toast.success("Produit supprimé");
    await onChanged?.();
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[13px] font-bold text-[#111]">Produits ({products.length})</p>
          <p className="text-[11px] text-muted-foreground">Ajout rapide, catégories, disponibilité et ordre d'affichage.</p>
        </div>
        <button
          type="button"
          onClick={() => setDialog({ product: null })}
          disabled={limitReached}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[#E5242A] px-3 text-[12.5px] font-semibold text-white disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" /> Ajouter un produit
        </button>
      </div>

      {limitReached && (
        <p className="rounded-lg bg-[#FDECEC] px-3 py-2 text-[11.5px] font-semibold text-[#991B1B]">
          Limite de votre forfait atteinte : {products.length}/{maxProducts} produits. Passez au forfait supérieur pour en
          ajouter d'autres.
        </p>
      )}

      {products.length === 0 ? (
        <p className="rounded-lg border border-dashed border-[#E5E7EB] p-5 text-center text-[12px] text-muted-foreground">
          Aucun produit. Cliquez sur « Ajouter un produit » pour commencer.
        </p>
      ) : (
        <ul className="space-y-2">
          {products.map((product, index) => (
            <DragRow key={product.id} index={index} onReorder={reorder}>
              <div className="flex items-center gap-2">
                <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-[#E5E7EB] bg-[#F8F9FA]">
                  {product.image && <Image src={product.image} alt="" fittingType="fill" className="h-full w-full" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-semibold text-[#111]">{product.name}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {product.price ? formatFcfa(product.price) : "Prix libre"}
                    {product.category ? ` · ${product.category}` : ""}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {product.stock_status === "out_of_stock" && (
                      <span className="rounded-full bg-[#FEE2E2] px-1.5 py-0.5 text-[9.5px] font-bold text-[#991B1B]">Rupture</span>
                    )}
                    {product.is_new && <span className="rounded-full bg-[#111] px-1.5 py-0.5 text-[9.5px] font-bold text-white">Nouveau</span>}
                    {product.is_promotion && (
                      <span className="rounded-full bg-[#E5242A] px-1.5 py-0.5 text-[9.5px] font-bold text-white">Promo</span>
                    )}
                    {product.is_featured && (
                      <span className="rounded-full bg-[#FEF3C7] px-1.5 py-0.5 text-[9.5px] font-bold text-[#92400E]">Vedette</span>
                    )}
                    {product.is_hidden && (
                      <span className="rounded-full bg-[#F1F2F4] px-1.5 py-0.5 text-[9.5px] font-bold text-[#4A4A4A]">Masqué</span>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                  <button type="button" onClick={() => setDialog({ product })} aria-label="Modifier" className={iconBtn}>
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => toggleHidden(product)} aria-label="Masquer" className={iconBtn}>
                    {product.is_hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                  <button type="button" onClick={() => move(index, -1)} aria-label="Monter" className={iconBtn}>
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => move(index, 1)} aria-label="Descendre" className={iconBtn}>
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => remove(product)} aria-label="Supprimer" className="p-1 text-muted-foreground hover:text-[#E5242A]">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </DragRow>
          ))}
        </ul>
      )}

      <p className="text-[11px] leading-relaxed text-muted-foreground">
        Glissez une ligne pour réordonner. Les produits masqués ou en rupture restent visibles ici mais pas sur la page
        publique lorsqu'ils sont masqués.
      </p>

      {dialog && (
        <ProductDialog
          open
          business={business}
          product={dialog.product}
          categories={categories}
          nextOrder={products.length}
          onClose={() => setDialog(null)}
          onSaved={onChanged}
        />
      )}
    </div>
  );
}

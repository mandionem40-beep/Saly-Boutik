import { useEffect, useState } from "react";
import { Copy, Eye, EyeOff, ImagePlus, Loader2, PackageCheck, PackageX, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { Image } from "@/components/ui/image";
import { deleteMerchantProduct, saveMerchantProduct } from "@/lib/server-fns";
import { activityFor } from "@/lib/activity-config";
import { currencySymbol } from "@/lib/currencies";
import { cn } from "@/lib/utils";
import QuickAddSheet from "./QuickAddSheet";
import ProductShareMenu from "./ProductShareMenu";

const COPY_FIELDS = [
  "description",
  "image",
  "images",
  "price",
  "old_price",
  "category",
  "content_type",
  "price_unit",
  "price_from",
  "on_quote",
  "location",
  "details",
  "duration",
  "conditions",
  "deposit",
  "stock_status",
];

function InlinePrice({ product, busy, onCommit, currency }) {
  const [value, setValue] = useState(product.price ?? "");
  useEffect(() => setValue(product.price ?? ""), [product.price]);

  const commit = () => {
    const next = value === "" ? null : Number(value);
    if (Number(next || 0) === Number(product.price || 0)) return;
    onCommit({ price: next });
  };

  return (
    <span className="inline-flex items-center gap-1">
      <input
        value={value}
        onChange={(e) => setValue(e.target.value.replace(/[^\d]/g, ""))}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        inputMode="numeric"
        disabled={busy}
        aria-label="Prix"
        className="h-8 w-[74px] rounded-md border border-[#E5E7EB] px-1.5 text-[12px] font-semibold text-[#111] outline-none focus:border-[#E5242A] disabled:opacity-50"
      />
      <span className="text-[10px] text-muted-foreground">{currencySymbol(currency)}</span>
    </span>
  );
}

const iconBtn = "flex h-7 w-7 items-center justify-center rounded-md border border-[#E5E7EB] text-[#111]";

export default function MerchantProducts({
  businessId,
  token,
  products = [],
  plan,
  categories = [],
  activity,
  slug,
  businessName,
  currency,
  onChanged,
}) {
  const save = useServerFn(saveMerchantProduct);
  const remove = useServerFn(deleteMerchantProduct);
  const [sheet, setSheet] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [confirmId, setConfirmId] = useState(null);

  const act = activity || activityFor({});
  const max = Number(plan?.max_products) || 0;
  const limitReached = max > 0 && products.length >= max;

  const patch = async (product, changes) => {
    setBusyId(product.id);
    try {
      await save({ data: { businessId, token, id: product.id, product: changes } });
      await onChanged?.();
    } catch (err) {
      toast.error(err?.message || "Modification impossible");
    } finally {
      setBusyId(null);
    }
  };

  const duplicate = async (product) => {
    setBusyId(product.id);
    try {
      const copy = { name: `${product.name} (copie)` };
      COPY_FIELDS.forEach((key) => {
        if (product[key] !== undefined) copy[key] = product[key];
      });
      await save({ data: { businessId, token, product: copy } });
      await onChanged?.();
      toast.success("Contenu dupliqué");
    } catch (err) {
      toast.error(err?.message || "Duplication impossible");
    } finally {
      setBusyId(null);
    }
  };

  const removeProduct = async (product) => {
    setBusyId(product.id);
    try {
      await remove({ data: { businessId, token, id: product.id } });
      setConfirmId(null);
      await onChanged?.();
      toast.success("Supprimé");
    } catch (err) {
      toast.error(err?.message || "Suppression impossible");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="rounded-xl border border-[#E5E7EB] bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-display text-sm font-extrabold text-[#111]">
            {act.manager_title} ({products.length}
            {max > 0 ? `/${max}` : ""})
          </p>
          <p className="mt-0.5 text-[11.5px] text-muted-foreground">
            Photo, nom, prix : c'est en ligne en quelques secondes.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSheet({ product: null, mode: "single" })}
            disabled={limitReached}
            className="btn-brand inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold text-white disabled:opacity-40"
          >
            <Plus className="h-4 w-4" /> Ajouter
          </button>
          <button
            type="button"
            onClick={() => setSheet({ product: null, mode: "batch" })}
            disabled={limitReached}
            className="btn-glass inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[#E5E7EB] px-3 text-[12px] font-semibold text-[#111] disabled:opacity-40"
          >
            <ImagePlus className="h-3.5 w-3.5" /> Plusieurs
          </button>
        </div>
      </div>

      {limitReached && (
        <p className="mt-3 rounded-lg bg-[#FDECEC] px-3 py-2 text-[11.5px] font-semibold text-[#991B1B]">
          Limite de votre forfait atteinte ({products.length}/{max}). Vos contenus restent en ligne : contactez Saly Boutik
          pour passer au forfait supérieur et en ajouter d'autres.
        </p>
      )}

      {products.length === 0 ? (
        <button
          type="button"
          onClick={() => setSheet({ product: null, mode: "single" })}
          className="mt-3 flex w-full flex-col items-center gap-1.5 rounded-xl border border-dashed border-[#E5E7EB] p-6 text-center"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FDECEC] text-[#E5242A]">
            <Plus className="h-5 w-5" />
          </span>
          <span className="text-[13px] font-semibold text-[#111]">Ajouter votre premier contenu</span>
          <span className="text-[11.5px] text-muted-foreground">Une photo, un nom, un prix. C'est tout.</span>
        </button>
      ) : (
        <ul className="mt-3 divide-y divide-[#F5F5F5]">
          {products.map((product) => {
            const out = product.stock_status === "out_of_stock";
            const busy = busyId === product.id;
            return (
              <li key={product.id} className="flex items-start gap-2.5 py-2.5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#EFEFEF] bg-[#F8F9FA]">
                  {product.image ? (
                    <Image src={product.image} alt="" fittingType="fit" loading="lazy" className="h-full w-full" />
                  ) : (
                    <ImagePlus className="h-4 w-4 text-[#C7C7C7]" />
                  )}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-[#111]">{product.name}</p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                    <InlinePrice
                      product={product}
                      busy={busy}
                      currency={currency}
                      onCommit={(changes) => patch(product, changes)}
                    />
                    {product.on_quote && <span className="text-[10.5px] text-muted-foreground">Sur devis</span>}
                    {product.category && <span className="text-[10.5px] text-muted-foreground">· {product.category}</span>}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <button
                      type="button"
                      onClick={() => patch(product, { stock_status: out ? "in_stock" : "out_of_stock" })}
                      disabled={busy}
                      className={cn(
                        "inline-flex min-h-6 items-center gap-1 rounded-full px-1.5 text-[10px] font-bold disabled:opacity-50",
                        out ? "bg-[#FEE2E2] text-[#991B1B]" : "bg-[#DCFCE7] text-[#166534]"
                      )}
                    >
                      {out ? <PackageCheck className="h-3 w-3" /> : <PackageX className="h-3 w-3" />}
                      {out ? "Indisponible" : "Disponible"}
                    </button>
                    {product.is_hidden && (
                      <span className="rounded-full bg-[#F1F2F4] px-1.5 py-0.5 text-[10px] font-bold text-[#4A4A4A]">Masqué</span>
                    )}
                    {product.is_promotion && (
                      <span className="rounded-full bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-bold text-[#92400E]">Promo</span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-0.5">
                  {busy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                  ) : confirmId === product.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => removeProduct(product)}
                        className="min-h-7 rounded-md bg-[#991B1B] px-2 text-[10.5px] font-bold text-white"
                      >
                        Confirmer
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmId(null)}
                        className="min-h-7 rounded-md border border-[#E5E7EB] px-1.5 text-[10.5px] font-semibold text-[#111]"
                      >
                        Non
                      </button>
                    </>
                  ) : (
                    <>
                      <ProductShareMenu slug={slug} product={product} businessName={businessName} />
                      <button type="button" onClick={() => setSheet({ product, mode: "single" })} aria-label="Modifier" className={iconBtn}>
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button type="button" onClick={() => duplicate(product)} aria-label="Dupliquer" className={iconBtn}>
                        <Copy className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => patch(product, { is_hidden: !product.is_hidden })}
                        aria-label={product.is_hidden ? "Afficher" : "Masquer"}
                        className={iconBtn}
                      >
                        {product.is_hidden ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmId(product.id)}
                        aria-label="Supprimer"
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-[#E5E7EB] text-[#991B1B]"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
        Modifiez le prix directement dans la liste, touchez la pastille pour la disponibilité. Un contenu indisponible
        reste visible mais ne peut pas être commandé.
      </p>

      {sheet && (
        <QuickAddSheet
          businessId={businessId}
          token={token}
          product={sheet.product}
          activity={act}
          plan={plan}
          categories={categories}
          currency={currency}
          mode={sheet.mode}
          onClose={() => setSheet(null)}
          onSaved={async () => {
            await onChanged?.();
          }}
        />
      )}
    </section>
  );
}

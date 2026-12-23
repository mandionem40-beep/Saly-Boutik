import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, ImagePlus, Layers, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Image } from "@/components/ui/image";
import { getMerchantUploadTicket, saveMerchantProduct, uploadMerchantPhoto } from "@/lib/server-fns";
import { uploadMerchantImage } from "@/lib/upload-image";
import PhotoGalleryField from "./PhotoGalleryField";
import VariantsEditor from "./variants/VariantsEditor";
import { PRICE_UNITS } from "@/lib/activity-config";
import { currencySymbol } from "@/lib/currencies";
import { cn } from "@/lib/utils";

const inputClass =
  "min-h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-base outline-none focus:border-[#E5242A] sm:text-[13.5px]";

const draftKey = (businessId) => `salyqr:draft:${businessId}`;

const emptyForm = (activity) => ({
  name: "",
  price: "",
  image: "",
  images: [],
  stock_status: "in_stock",
  category: "",
  description: "",
  old_price: "",
  price_unit: activity?.unit || "unit",
  price_from: false,
  on_quote: false,
  location: "",
  details: [],
  duration: "",
  conditions: "",
  deposit: "",
  variants_enabled: false,
  variant_options: [],
  variant_combinations: [],
  customization: { enabled: false, label: "Personnalisation", required: false },
});

/**
 * Ajout rapide d'un contenu : photo, nom, prix, disponibilité.
 * Tout le reste est facultatif, replié dans « Plus d'informations ».
 */
export default function QuickAddSheet({
  businessId,
  token,
  product,
  activity,
  currency,
  plan,
  categories = [],
  mode: initialMode = "single",
  onClose,
  onSaved,
}) {
  const save = useServerFn(saveMerchantProduct);
  const upload = useServerFn(uploadMerchantPhoto);
  const ticket = useServerFn(getMerchantUploadTicket);
  const editing = Boolean(product?.id);

  const [mode, setMode] = useState(initialMode);
  const [form, setForm] = useState(() =>
    editing
      ? { ...emptyForm(activity), ...product, price: product.price ?? "", old_price: product.old_price ?? "", deposit: product.deposit ?? "" }
      : emptyForm(activity)
  );
  const [more, setMore] = useState(false);
  const [variantsOpen, setVariantsOpen] = useState(Boolean(product?.variants_enabled && product?.variant_options?.length));
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [draftFound, setDraftFound] = useState(false);
  const [galleryBusy, setGalleryBusy] = useState(false);
  const [rows, setRows] = useState([]);
  const batchRef = useRef(null);

  // Brouillon : le commerçant retrouve sa saisie s'il quitte avant de valider.
  useEffect(() => {
    if (editing || mode !== "single") return;
    try {
      const raw = window.localStorage.getItem(draftKey(businessId));
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed?.name || parsed?.image || parsed?.price) {
        setForm((prev) => ({ ...prev, ...parsed }));
        setDraftFound(true);
      }
    } catch {
      /* brouillon illisible : ignoré */
    }
  }, [businessId, editing, mode]);

  useEffect(() => {
    if (editing || mode !== "single") return;
    const timer = setTimeout(() => {
      try {
        const { name, price, image, images, category, description, location } = form;
        if (name || price || image) {
          window.localStorage.setItem(
            draftKey(businessId),
            JSON.stringify({ name, price, image, images, category, description, location })
          );
        }
      } catch {
        /* stockage indisponible */
      }
    }, 700);
    return () => clearTimeout(timer);
  }, [form, businessId, editing, mode]);

  const set = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));
  const detailValue = (label) => (form.details || []).find((d) => d.label === label)?.value || "";
  const setDetail = (label, value) =>
    setForm((prev) => {
      const next = [...(prev.details || [])];
      const index = next.findIndex((d) => d.label === label);
      if (index >= 0) next[index] = { label, value };
      else next.push({ label, value });
      return { ...prev, details: next.filter((d) => d.value) };
    });

  const uploadFile = async (file) => {
    return uploadMerchantImage(file, { businessId, token, getTicket: ticket, serverUpload: upload });
  };

  const addFiles = async (files, target = "single") => {
    const list = Array.from(files || []);
    if (!list.length) return;
    setUploading(true);
    try {
      if (target === "batch") {
        const created = [];
        for (const file of list) {
          try {
            const url = await uploadFile(file);
            created.push({ key: `${Date.now()}-${Math.random()}`, image: url, name: "", price: "" });
          } catch (err) {
            toast.error(err?.message || "Photo impossible à envoyer");
          }
        }
        setRows((prev) => [...prev, ...created]);
      } else {
        const first = await uploadFile(list[0]);
        setForm((prev) => ({ ...prev, image: prev.image || first }));
        const rest = list.slice(1);
        const max = Number(plan?.max_gallery) || 0;
        for (const file of rest) {
          if (max > 0 && (form.images?.length || 0) >= max) break;
          try {
            const url = await uploadFile(file);
            setForm((prev) => ({ ...prev, images: [...prev.images, url] }));
          } catch (err) {
            toast.error(err?.message || "Photo impossible à envoyer");
          }
        }
      }
    } finally {
      setUploading(false);
    }
  };

  const payloadFrom = (source) => ({
    ...source,
    name: String(source.name || "").trim(),
    price: source.price === "" ? null : Number(source.price),
    old_price: source.old_price === "" ? null : Number(source.old_price),
    deposit: source.deposit === "" ? null : Number(source.deposit),
    content_type: activity?.item_type || "product",
    images: source.images || [],
    details: (source.details || []).filter((d) => d.value),
    variants_enabled: Boolean(variantsOpen && (source.variant_options || []).length),
    variant_options: variantsOpen ? source.variant_options || [] : [],
    variant_combinations: variantsOpen ? source.variant_combinations || [] : [],
    customization: source.customization || { enabled: false, label: "Personnalisation", required: false },
  });

  const persist = async (source, keepOpen) => {
    const payload = payloadFrom(source);
    if (!payload.name) {
      toast.error("Indiquez le nom.");
      return false;
    }
    if (activity?.price_required && !payload.on_quote && (payload.price === null || Number.isNaN(payload.price))) {
      toast.error("Indiquez le prix, ou cochez « Sur devis ».");
      return false;
    }
    setBusy(true);
    try {
      await save({ data: { businessId, token, id: editing ? product.id : undefined, product: payload } });
      try {
        window.localStorage.removeItem(draftKey(businessId));
      } catch {
        /* ignoré */
      }
      setDraftFound(false);
      await onSaved?.();
      if (keepOpen) {
        setForm(emptyForm(activity));
        toast.success("Enregistré. Ajoutez le suivant.");
      } else {
        onClose?.();
      }
      return true;
    } catch (err) {
      toast.error(err?.message || "Enregistrement impossible");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const saveBatch = async () => {
    const filled = rows.filter((row) => String(row.name || "").trim());
    if (!filled.length) {
      toast.error("Ajoutez au moins un nom.");
      return;
    }
    setBusy(true);
    let done = 0;
    try {
      for (const row of filled) {
        await save({
          data: {
            businessId,
            token,
            product: { name: row.name.trim(), price: row.price === "" ? null : Number(row.price), image: row.image, content_type: activity?.item_type || "product" },
          },
        });
        done += 1;
      }
      toast.success(`${done} contenu(s) ajouté(s)`);
      await onSaved?.();
      onClose?.();
    } catch (err) {
      toast.error(err?.message || `Enregistrement interrompu après ${done} contenu(s)`);
      await onSaved?.();
    } finally {
      setBusy(false);
    }
  };

  const detailLabels = activity?.detail_labels || [];
  const showUnit = activity?.item_type === "rental" || activity?.item_type === "vehicle";

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="h-[92dvh] max-h-[92dvh] w-full overflow-y-auto overscroll-contain p-0 data-[state=open]:animate-none data-[state=closed]:animate-none sm:max-w-lg">
        <DialogHeader className="sticky top-0 z-20 border-b border-[#F1F2F4] bg-white px-4 pb-3 pr-12 pt-4">
          <DialogTitle className="text-[15px]">
            {editing ? "Modifier" : mode === "batch" ? "Ajouter plusieurs contenus" : "Ajouter rapidement"}
          </DialogTitle>
          {!editing && (
            <div className="mt-2 flex gap-1.5">
              {[
                { key: "single", label: "Un contenu" },
                { key: "batch", label: "Plusieurs" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setMode(tab.key)}
                  className={cn(
                    "min-h-8 rounded-full px-3 text-[11.5px] font-semibold",
                    mode === tab.key ? "bg-[#E5242A] text-white" : "bg-[#F1F2F4] text-[#111]"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </DialogHeader>

        {mode === "batch" && !editing ? (
          <div className="space-y-3 px-4 py-3">
            <input
              ref={batchRef}
              type="file"
              accept="image/*,.heic,.heif,.tif,.tiff,.svg,.bmp,.ico,.avif,.jfif"
              multiple
              className="hidden"
              onChange={(e) => {
                addFiles(e.target.files, "batch");
                e.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => batchRef.current?.click()}
              className="flex min-h-24 w-full flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-[#D1D5DB] bg-[#F8F9FA] text-[12.5px] font-semibold text-[#4A4A4A]"
            >
              {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
              Choisir plusieurs photos
            </button>

            {rows.length === 0 ? (
              <p className="text-center text-[11.5px] text-muted-foreground">
                Chaque photo crée une fiche. Renseignez les noms et les prix, puis enregistrez tout d'un coup.
              </p>
            ) : (
              <ul className="space-y-2">
                {rows.map((row, index) => (
                  <li key={row.key} className="flex items-center gap-2 rounded-xl border border-[#E5E7EB] p-2">
                    <span className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[#F5F5F5]">
                      {row.image ? <Image src={row.image} alt="" fittingType="fit" className="h-full w-full" /> : null}
                    </span>
                    <input
                      value={row.name}
                      onChange={(e) => setRows((prev) => prev.map((r, i) => (i === index ? { ...r, name: e.target.value } : r)))}
                      placeholder="Nom"
                      className="min-h-9 min-w-0 flex-1 rounded-lg border border-[#E5E7EB] px-2 text-[13px] outline-none focus:border-[#E5242A]"
                    />
                    <input
                      value={row.price}
                      onChange={(e) =>
                        setRows((prev) =>
                          prev.map((r, i) => (i === index ? { ...r, price: e.target.value.replace(/[^\d]/g, "") } : r))
                        )
                      }
                      inputMode="numeric"
                      placeholder="Prix"
                      className="min-h-9 w-20 rounded-lg border border-[#E5E7EB] px-2 text-[13px] outline-none focus:border-[#E5242A]"
                    />
                    <button
                      type="button"
                      onClick={() => setRows((prev) => prev.filter((_, i) => i !== index))}
                      aria-label="Retirer"
                      className="p-1 text-[#991B1B]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex gap-2 pb-1">
              <button type="button" onClick={onClose} className="min-h-11 flex-1 rounded-xl border border-[#E5E7EB] text-[13px] font-semibold">
                Annuler
              </button>
              <button
                type="button"
                onClick={saveBatch}
                disabled={busy || !rows.length}
                className="btn-brand inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold text-white disabled:opacity-50"
              >
                {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Enregistrer tout
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3 px-4 py-3">
            {draftFound && (
              <p className="flex items-center justify-between gap-2 rounded-lg bg-[#FEF3C7] px-2.5 py-1.5 text-[11px] font-semibold text-[#92400E]">
                Brouillon restauré
                <button
                  type="button"
                  onClick={() => {
                    setForm(emptyForm(activity));
                    setDraftFound(false);
                    try {
                      window.localStorage.removeItem(draftKey(businessId));
                    } catch {
                      /* ignoré */
                    }
                  }}
                  className="underline"
                >
                  Effacer
                </button>
              </p>
            )}

            <PhotoGalleryField
              image={form.image}
              images={form.images || []}
              limit={Number(plan?.max_gallery) || 5}
              onChange={({ image, images }) =>
                setForm((prev) => ({ ...prev, image, images }))
              }
              onUpload={uploadFile}
              onBusyChange={setGalleryBusy}
            />

            <input
              value={form.name}
              onChange={(e) => set("name")(e.target.value)}
              placeholder={activity?.item_type === "dish" ? "Nom du plat" : "Nom"}
              className={inputClass}
            />

            <div className="grid grid-cols-2 gap-2">
              <div className="relative">
                <input
                  value={form.price}
                  onChange={(e) => set("price")(e.target.value.replace(/[^\d]/g, ""))}
                  inputMode="numeric"
                  placeholder="Prix"
                  className={inputClass}
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-muted-foreground">
                  {currencySymbol(currency)}
                </span>
              </div>
              {showUnit ? (
                <select
                  value={form.price_unit}
                  onChange={(e) => set("price_unit")(e.target.value)}
                  className={cn(inputClass, "bg-white")}
                >
                  {PRICE_UNITS.map((unit) => (
                    <option key={unit.value} value={unit.value}>
                      {unit.label}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="flex gap-1.5">
                  {[
                    { key: "in_stock", label: "Disponible" },
                    { key: "out_of_stock", label: "Indispo." },
                  ].map((option) => (
                    <button
                      key={option.key}
                      type="button"
                      onClick={() => set("stock_status")(option.key)}
                      className={cn(
                        "min-h-11 flex-1 rounded-xl border text-[12px] font-semibold",
                        form.stock_status === option.key
                          ? "border-[#E5242A] bg-[#FDECEC] text-[#111]"
                          : "border-[#E5E7EB] bg-white text-[#4A4A4A]"
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {showUnit && (
              <div className="flex gap-1.5">
                {[
                  { key: "in_stock", label: "Disponible" },
                  { key: "out_of_stock", label: "Indisponible" },
                ].map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => set("stock_status")(option.key)}
                    className={cn(
                      "min-h-9 flex-1 rounded-lg border text-[12px] font-semibold",
                      form.stock_status === option.key
                        ? "border-[#E5242A] bg-[#FDECEC] text-[#111]"
                        : "border-[#E5E7EB] bg-white text-[#4A4A4A]"
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            )}

            {categories.length > 0 && Number(plan?.max_categories) > 0 && (
              <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1">
                {categories.map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => set("category")(form.category === category ? "" : category)}
                    className={cn(
                      "min-h-8 shrink-0 rounded-full px-2.5 text-[11.5px] font-semibold",
                      form.category === category ? "bg-[#111] text-white" : "bg-[#F1F2F4] text-[#111]"
                    )}
                  >
                    {category}
                  </button>
                ))}
              </div>
            )}

            {(

              <div className="rounded-xl border border-[#E5E7EB] p-2.5">
                <label className="flex items-center justify-between gap-2 text-[12.5px] font-bold text-[#111]">
                  <span className="flex items-center gap-1.5">
                    <Layers className="h-4 w-4 text-[#E5242A]" /> Variantes (tailles, couleurs, pointures…)
                  </span>
                  <input
                    type="checkbox"
                    checked={variantsOpen}
                    onChange={(e) => setVariantsOpen(e.target.checked)}
                    className="h-4 w-4 accent-[#E5242A]"
                  />
                </label>
                {variantsOpen ? (
                  <div className="mt-2">
                    <VariantsEditor
                      value={{
                        options: form.variant_options || [],
                        combinations: form.variant_combinations || [],
                        customization: form.customization,
                      }}
                      onChange={(next) =>
                        setForm((prev) => ({
                          ...prev,
                          variant_options: next.options,
                          variant_combinations: next.combinations,
                          customization: next.customization,
                        }))
                      }
                      context={{
                        name: form.name,
                        category: form.category,
                        description: form.description,
                        image: form.image || (form.images || [])[0] || "",
                        activity: activity?.key || "",
                      }}
                    />
                  </div>
                ) : (
                  <p className="mt-0.5 text-[10.5px] leading-snug text-muted-foreground">
                    Active pour proposer plusieurs tailles, couleurs ou formats : Saly Boutik te suggère les bonnes options.
                  </p>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setMore((v) => !v)}
              className="flex min-h-9 w-full items-center justify-between rounded-lg bg-[#F8F9FA] px-3 text-[12px] font-semibold text-[#111]"
            >
              Plus d'informations
              <ChevronDown className={cn("h-4 w-4 transition-transform", more && "rotate-180")} />
            </button>

            {more && (
              <div className="space-y-2">
                <textarea
                  value={form.description}
                  onChange={(e) => set("description")(e.target.value)}
                  rows={2}
                  placeholder="Description (facultatif)"
                  className="w-full rounded-xl border border-[#E5E7EB] p-3 text-base outline-none focus:border-[#E5242A] sm:text-[13px]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={form.old_price}
                    onChange={(e) => set("old_price")(e.target.value.replace(/[^\d]/g, ""))}
                    inputMode="numeric"
                    placeholder="Ancien prix"
                    className={inputClass}
                  />
                  <input
                    value={form.location}
                    onChange={(e) => set("location")(e.target.value)}
                    placeholder={activity?.item_type === "service" ? "Zone d'intervention" : "Localisation"}
                    className={inputClass}
                  />
                </div>
                {detailLabels.map((label) => (
                  <input
                    key={label}
                    value={detailValue(label)}
                    onChange={(e) => setDetail(label, e.target.value)}
                    placeholder={label}
                    className={inputClass}
                  />
                ))}
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={form.duration}
                    onChange={(e) => set("duration")(e.target.value)}
                    placeholder="Durée (ex. 45 min)"
                    className={inputClass}
                  />
                  <input
                    value={form.deposit}
                    onChange={(e) => set("deposit")(e.target.value.replace(/[^\d]/g, ""))}
                    inputMode="numeric"
                    placeholder={`Caution (${currencySymbol(currency)})`}
                    className={inputClass}
                  />
                </div>
                <textarea
                  value={form.conditions}
                  onChange={(e) => set("conditions")(e.target.value)}
                  rows={2}
                  placeholder="Conditions (facultatif)"
                  className="w-full rounded-xl border border-[#E5E7EB] p-3 text-base outline-none focus:border-[#E5242A] sm:text-[13px]"
                />
                <label className="flex items-center gap-1.5 text-[12px] font-medium text-[#111]">
                  <input
                    type="checkbox"
                    checked={form.on_quote}
                    onChange={(e) => set("on_quote")(e.target.checked)}
                    className="h-4 w-4 accent-[#E5242A]"
                  />
                  Proposé sur devis
                </label>
                <label className="flex items-center gap-1.5 text-[12px] font-medium text-[#111]">
                  <input
                    type="checkbox"
                    checked={form.price_from}
                    onChange={(e) => set("price_from")(e.target.checked)}
                    className="h-4 w-4 accent-[#E5242A]"
                  />
                  Afficher « À partir de »
                </label>
              </div>
            )}

            <div className="sticky bottom-0 z-20 -mx-4 flex gap-2 border-t border-[#F1F2F4] bg-white px-4 py-2.5">
              <button
                type="button"
                onClick={() => persist(form, false)}
                disabled={busy || uploading || galleryBusy}
                className="btn-brand inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold text-white disabled:opacity-50"
              >
                {busy || galleryBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                {galleryBusy ? "Envoi des photos…" : "Enregistrer"}
              </button>
              {!editing && (
                <button
                  type="button"
                  onClick={() => persist(form, true)}
                  disabled={busy || uploading || galleryBusy}
                  className="btn-glass inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-[#E5E7EB] px-3 text-[12.5px] font-semibold text-[#111] disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" /> Un autre
                </button>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

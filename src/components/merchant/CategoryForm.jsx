import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, X } from "lucide-react";
import { saveMyCategory } from "@/lib/category-fns";
import MerchantImageUpload from "./MerchantImageUpload";

const inputClass =
  "mt-1 min-h-11 w-full rounded-lg border border-[#E5E7EB] px-3 text-base outline-none focus:border-[#E5242A] sm:text-[13px]";

/** Création / modification d'une catégorie de la vitrine. */
export default function CategoryForm({ businessId, category, onClose, onSaved }) {
  const save = useServerFn(saveMyCategory);
  const [form, setForm] = useState({
    name: category?.name || "",
    image: category?.image || "",
    active: category ? category.active !== false : true,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    setError("");
    if (!form.name.trim()) {
      setError("Donnez un nom à la catégorie.");
      return;
    }
    setBusy(true);
    try {
      await save({ data: { original: category?.name || "", category: form } });
      await onSaved?.();
    } catch (err) {
      setError(err?.message || "Enregistrement impossible.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-4 sm:rounded-2xl">
        <div className="flex items-center justify-between">
          <p className="font-display text-[14px] font-extrabold text-[#111]">
            {category ? "Modifier la catégorie" : "Nouvelle catégorie"}
          </p>
          <button type="button" onClick={onClose} aria-label="Fermer" className="text-[#6B7280]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 space-y-3">
          <div>
            <label className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">Nom</label>
            <input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Ex. Chaussures"
              maxLength={40}
              className={inputClass}
            />
          </div>

          <MerchantImageUpload
            businessId={businessId}
            label="Image de la catégorie"
            value={form.image}
            onChange={(url) => setForm((f) => ({ ...f, image: url }))}
            max={900}
          />
          <p className="text-[10.5px] leading-relaxed text-muted-foreground">
            Sans image, une icône adaptée au nom de la catégorie est affichée sur votre page.
          </p>

          <label className="flex items-center justify-between rounded-lg border border-[#E5E7EB] px-3 py-2.5">
            <span className="text-[12.5px] font-semibold text-[#111]">Visible sur ma page</span>
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
              className="h-4 w-4 accent-[#E5242A]"
            />
          </label>

          {error ? <p className="text-[11.5px] font-semibold text-[#991B1B]">{error}</p> : null}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={submit}
              disabled={busy}
              className="btn-brand inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full text-[13px] font-semibold text-white disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              Enregistrer
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn-glass inline-flex min-h-11 items-center justify-center rounded-full border border-[#E5E7EB] px-4 text-[13px] font-semibold text-[#111]"
            >
              Annuler
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

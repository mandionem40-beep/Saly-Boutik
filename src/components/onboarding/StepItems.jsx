import { useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { Image } from "@/components/ui/image";
import ImageField from "./ImageField";
import { formatFcfa } from "@/lib/format";
import { PRICE_UNIT_MAP } from "@/lib/activity-config";
import { itemAllowsQuote, itemLabels, itemNeedsUnit, itemTypeFor } from "@/lib/onboarding";
import { cn } from "@/lib/utils";

const EMPTY = { name: "", image: "", price: "", price_unit: "unit", on_quote: false, category: "" };

// Étape 7 : contenus adaptés à l'activité (produit, plat, location, prestation…).
export default function StepItems({ activityKey, items, onAdd, onRemove }) {
  const labels = itemLabels(activityKey);
  const needsUnit = itemNeedsUnit(activityKey);
  const allowsQuote = itemAllowsQuote(activityKey);
  const [draft, setDraft] = useState({ ...EMPTY });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const add = async () => {
    if (draft.name.trim().length < 2) {
      setError("Donne un nom à ton contenu.");
      return;
    }
    if (!draft.on_quote && !String(draft.price).trim()) {
      setError("Indique un prix, ou coche « Sur devis ».");
      return;
    }
    setError("");
    setBusy(true);
    const ok = await onAdd({
      ...draft,
      name: draft.name.trim(),
      content_type: itemTypeFor(activityKey),
      price_unit: needsUnit ? draft.price_unit : "unit",
    });
    setBusy(false);
    if (ok) setDraft({ ...EMPTY });
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
        <p className="text-[12.5px] font-bold text-[#111]">{labels.section}</p>

        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <div className="col-span-2">
            <ImageField
              label="Photo"
              value={draft.image}
              onChange={(url) => setDraft((d) => ({ ...d, image: url }))}
              ratio="aspect-square"
              max={1200}
            />
          </div>

          <div className="col-span-2">
            <label htmlFor="i-name" className="text-[11.5px] font-bold text-[#111]">
              {labels.name}
            </label>
            <input
              id="i-name"
              value={draft.name}
              onChange={(event) => setDraft((d) => ({ ...d, name: event.target.value }))}
              placeholder="Ex. Robe wax"
              className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-[13.5px] font-medium text-[#111] outline-none focus:border-[#E5242A]"
            />
          </div>

          <div>
            <label htmlFor="i-price" className="text-[11.5px] font-bold text-[#111]">
              {labels.price} (FCFA)
            </label>
            <input
              id="i-price"
              value={draft.price}
              onChange={(event) => setDraft((d) => ({ ...d, price: event.target.value }))}
              inputMode="numeric"
              placeholder="15 000"
              disabled={draft.on_quote}
              className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-[13.5px] font-medium text-[#111] outline-none focus:border-[#E5242A] disabled:bg-[#F7F8FA] disabled:text-muted-foreground"
            />
          </div>

          {needsUnit ? (
            <div>
              <label htmlFor="i-unit" className="text-[11.5px] font-bold text-[#111]">
                Unité
              </label>
              <select
                id="i-unit"
                value={draft.price_unit}
                onChange={(event) => setDraft((d) => ({ ...d, price_unit: event.target.value }))}
                className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-2 text-[13px] font-medium text-[#111] outline-none focus:border-[#E5242A]"
              >
                {Object.values(PRICE_UNIT_MAP).map((unit) => (
                  <option key={unit.value} value={unit.value}>
                    {unit.label}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label htmlFor="i-cat" className="text-[11.5px] font-bold text-[#111]">
                Catégorie <span className="font-normal text-muted-foreground">(facultatif)</span>
              </label>
              <input
                id="i-cat"
                value={draft.category}
                onChange={(event) => setDraft((d) => ({ ...d, category: event.target.value }))}
                placeholder="Ex. Femme"
                className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-[13.5px] font-medium text-[#111] outline-none focus:border-[#E5242A]"
              />
            </div>
          )}

          {allowsQuote ? (
            <label className="col-span-2 flex items-center gap-2 text-[11.5px] font-semibold text-[#111]">
              <input
                type="checkbox"
                checked={draft.on_quote}
                onChange={(event) => setDraft((d) => ({ ...d, on_quote: event.target.checked }))}
                className="h-4 w-4 accent-[#E5242A]"
              />
              Sur devis (aucun prix affiché)
            </label>
          ) : null}
        </div>

        {error ? <p className="mt-2 text-[11.5px] font-semibold text-[#E5242A]">{error}</p> : null}

        <button
          type="button"
          onClick={add}
          disabled={busy}
          className="mt-3 inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[#111] text-[13px] font-bold text-white disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Ajouter ce contenu
        </button>
      </div>

      {items.length ? (
        <div className="space-y-2">
          <p className="text-[11.5px] font-bold text-[#111]">
            {items.length} contenu{items.length > 1 ? "s" : ""} ajouté{items.length > 1 ? "s" : ""}
          </p>
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-2.5 rounded-xl border border-[#E5E7EB] bg-white p-2"
            >
              <span className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[#F1F2F4]">
                {item.image ? (
                  <Image src={item.image} alt="" fittingType="fill" className="h-full w-full" />
                ) : null}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12.5px] font-bold text-[#111]">{item.name}</span>
                <span className="block text-[11px] text-muted-foreground">
                  {item.on_quote
                    ? "Sur devis"
                    : item.price !== null && item.price !== undefined
                      ? `${formatFcfa(item.price)}${needsUnit ? ` / ${PRICE_UNIT_MAP[item.price_unit]?.label || ""}` : ""}`
                      : "Prix non renseigné"}
                </span>
              </span>
              <button
                type="button"
                onClick={() => onRemove(item.id)}
                aria-label={`Supprimer ${item.name}`}
                className={cn("inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:text-[#E5242A]")}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

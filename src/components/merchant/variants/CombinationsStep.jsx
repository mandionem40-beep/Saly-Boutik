import { useState } from "react";
import { Search } from "lucide-react";
import { VARIANT_STATUSES } from "@/lib/variants";

/** Étape 3 : prix et disponibilité par combinaison, avec actions en masse. */
export default function CombinationsStep({ options, combinations, setCombinations }) {
  const [search, setSearch] = useState("");
  const [bulkPrice, setBulkPrice] = useState("");

  const patchAll = (patch) => setCombinations(combinations.map((combo) => ({ ...combo, ...patch })));

  const update = (key, patch) =>
    setCombinations(combinations.map((combo) => (combo.key === key ? { ...combo, ...patch } : combo)));

  const visible = combinations.filter((combo) => combo.label.toLowerCase().includes(search.trim().toLowerCase()));

  if (!combinations.length) {
    return (
      <p className="rounded-lg bg-white px-3 py-6 text-center text-[12px] text-muted-foreground">
        Ajoute des valeurs à tes options : les combinaisons apparaîtront ici automatiquement.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-[11px] leading-snug text-muted-foreground">
        {combinations.length} combinaison{combinations.length > 1 ? "s" : ""} générée
        {combinations.length > 1 ? "s" : ""} automatiquement. Ne modifie que les exceptions.
      </p>

      <div className="flex flex-wrap gap-1">
        <button
          type="button"
          onClick={() => patchAll({ status: "in_stock" })}
          className="rounded-full bg-[#DCFCE7] px-2.5 py-1 text-[10.5px] font-bold text-[#166534]"
        >
          Tout disponible
        </button>
        <button
          type="button"
          onClick={() => patchAll({ status: "out_of_stock" })}
          className="rounded-full bg-[#F1F2F4] px-2.5 py-1 text-[10.5px] font-bold text-[#4A4A4A]"
        >
          Tout indisponible
        </button>
        <button
          type="button"
          onClick={() => patchAll({ active: true })}
          className="rounded-full bg-white px-2.5 py-1 text-[10.5px] font-bold text-[#111] ring-1 ring-[#E5E7EB]"
        >
          Tout réactiver
        </button>
      </div>

      <div className="flex items-center gap-1.5">
        <input
          value={bulkPrice}
          onChange={(e) => setBulkPrice(e.target.value.replace(/[^\d]/g, ""))}
          inputMode="numeric"
          placeholder="Prix pour toutes (FCFA)"
          className="min-h-9 min-w-0 flex-1 rounded-lg border border-[#E5E7EB] px-2 text-[12.5px] outline-none focus:border-[#E5242A]"
        />
        <button
          type="button"
          onClick={() => {
            if (bulkPrice === "") return;
            patchAll({ price: Number(bulkPrice) });
            setBulkPrice("");
          }}
          className="min-h-9 shrink-0 rounded-lg bg-[#111] px-3 text-[11.5px] font-bold text-white"
        >
          Appliquer
        </button>
      </div>

      {combinations.length > 6 && (
        <div className="flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-2">
          <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher une combinaison"
            className="min-h-9 min-w-0 flex-1 bg-transparent text-[12.5px] outline-none"
          />
        </div>
      )}

      <ul className="max-h-64 space-y-1 overflow-y-auto pr-0.5">
        {visible.map((combo) => (
          <li
            key={combo.key}
            className={`rounded-lg border border-[#E5E7EB] bg-white p-1.5 ${combo.active === false ? "opacity-60" : ""}`}
          >
            <div className="flex items-center gap-1.5">
              <span className="min-w-0 flex-1 truncate text-[12px] font-semibold text-[#111]">{combo.label}</span>
              <button
                type="button"
                onClick={() => update(combo.key, { active: combo.active === false })}
                className={`shrink-0 rounded-lg px-1.5 py-1 text-[10px] font-bold ${
                  combo.active === false ? "bg-[#F1F2F4] text-[#4A4A4A]" : "bg-[#FDECEC] text-[#E5242A]"
                }`}
              >
                {combo.active === false ? "Activer" : "Désactiver"}
              </button>
            </div>
            <div className="mt-1 flex items-center gap-1.5">
              <select
                value={combo.status || ""}
                onChange={(e) => update(combo.key, { status: e.target.value })}
                aria-label={`Disponibilité de ${combo.label}`}
                className="min-h-8 min-w-0 flex-1 rounded-lg border border-[#E5E7EB] bg-white px-1.5 text-[11px] outline-none"
              >
                <option value="">Hériter</option>
                {VARIANT_STATUSES.map((status) => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </select>
              <input
                value={combo.price ?? ""}
                onChange={(e) =>
                  update(combo.key, { price: e.target.value === "" ? null : Number(e.target.value.replace(/[^\d]/g, "")) })
                }
                inputMode="numeric"
                placeholder="Prix"
                className="min-h-8 w-[86px] shrink-0 rounded-lg border border-[#E5E7EB] px-2 text-[11.5px] outline-none focus:border-[#E5242A]"
              />
            </div>
          </li>
        ))}
        {!visible.length && (
          <li className="rounded-lg bg-white px-2 py-3 text-center text-[11.5px] text-muted-foreground">
            Aucune combinaison pour cette recherche.
          </li>
        )}
      </ul>
    </div>
  );
}

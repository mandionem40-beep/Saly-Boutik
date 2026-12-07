import { statusInfo } from "@/lib/variants";

/** Aperçu client : ce que verront les visiteurs sur la fiche produit. */
export default function VariantsPreview({ options, combinations }) {
  const unavailable = combinations.filter((combo) => combo.active === false || combo.status === "out_of_stock").length;

  return (
    <div className="mt-2.5 rounded-xl border border-[#E5E7EB] bg-white p-2.5">
      <p className="text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">Aperçu client</p>

      <div className="mt-1.5 space-y-2">
        {options.map((option) => (
          <div key={option.name}>
            <p className="text-[11px] font-semibold text-[#111]">{option.name}</p>
            <div className="mt-1 flex flex-wrap gap-1">
              {(option.values || []).map((value) => {
                const off = value.status === "out_of_stock" || value.active === false;
                return (
                  <span
                    key={value.label}
                    className={`flex items-center gap-1 rounded-full px-2 py-1 text-[10.5px] font-semibold ${
                      off ? "bg-[#F4F5F6] text-[#9CA3AF] line-through" : "bg-[#F8F9FA] text-[#111]"
                    }`}
                  >
                    {option.type === "color" && (
                      <span className="h-3 w-3 rounded-full border border-black/10" style={{ background: value.hex || "#C0C4CC" }} />
                    )}
                    {value.label}
                    {value.status === "low_stock" && !off && (
                      <span className="text-[9px] text-[#92400E]">{statusInfo("low_stock").short}</span>
                    )}
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <p className="mt-2 text-[10.5px] text-muted-foreground">
        {combinations.length} combinaison{combinations.length > 1 ? "s" : ""}
        {unavailable > 0 ? ` · ${unavailable} indisponible${unavailable > 1 ? "s" : ""}` : " · toutes disponibles"}
      </p>
    </div>
  );
}

import { PAYMENT_COUNTRIES } from "@/lib/payment-countries";
import { cn } from "@/lib/utils";

// Sélecteur du pays de paiement, présélectionné par la détection IP.
export default function CountrySelector({ value, onChange }) {
  return (
    <div>
      <p className="font-display text-[13px] font-extrabold text-[#111]">Pays de paiement</p>
      <p className="mt-0.5 text-[11px] text-muted-foreground">
        Les moyens de paiement s'adaptent au pays choisi.
      </p>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {PAYMENT_COUNTRIES.map((country) => {
          const active = country.code === value;
          return (
            <button
              key={country.code}
              type="button"
              onClick={() => onChange(country.code)}
              aria-pressed={active}
              className={cn(
                "flex min-h-10 items-center gap-2 rounded-xl border px-2.5 text-left transition-colors",
                active ? "border-[#E5242A] bg-[#FDECEC]" : "border-[#E5E7EB] bg-white hover:border-[#111]"
              )}
            >
              <span className="text-base leading-none" aria-hidden="true">
                {country.flag}
              </span>
              <span
                className={cn(
                  "truncate text-[11.5px] font-semibold",
                  active ? "text-[#E5242A]" : "text-[#111]"
                )}
              >
                {country.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

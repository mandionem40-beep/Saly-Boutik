import { CreditCard } from "lucide-react";
import { paymentCountry } from "@/lib/payment-countries";

// Moyens de paiement du pays sélectionné, chacun dans sa propre section.
// La carte bancaire est proposée dans tous les pays.
export default function PaymentMethods({ countryCode }) {
  const country = paymentCountry(countryCode);

  return (
    <div>
      <p className="font-display text-[13px] font-extrabold text-[#111]">
        Moyens de paiement · {country.name}
      </p>
      <div className="mt-2 space-y-1.5">
        {country.methods.map((method) => (
          <section
            key={method}
            className="flex items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3 py-2"
          >
            <span className="text-[12px] font-semibold text-[#111]">{method}</span>
            <span className="rounded-full bg-[#F0FDF4] px-2 py-0.5 text-[10px] font-bold text-[#166534]">
              Disponible
            </span>
          </section>
        ))}
        <section className="flex items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3 py-2">
          <span className="flex items-center gap-1.5 text-[12px] font-semibold text-[#111]">
            <CreditCard className="h-3.5 w-3.5" /> Carte bancaire
          </span>
          <span className="rounded-full bg-[#F0FDF4] px-2 py-0.5 text-[10px] font-bold text-[#166534]">
            Tous les pays
          </span>
        </section>
      </div>
    </div>
  );
}

// Pays gérés pour le paiement mobile money et moyens disponibles dans chacun.
// Le Sénégal sert de pays par défaut quand la détection échoue.
export const PAYMENT_COUNTRIES = [
  {
    code: "SN",
    name: "Sénégal",
    flag: "🇸🇳",
    methods: ["Orange Money", "Wave", "Free Money", "Wizall", "Emoney"],
  },
  {
    code: "CI",
    name: "Côte d'Ivoire",
    flag: "🇨🇮",
    methods: ["Orange Money CI", "Mtn Money CI", "Moov Money CI", "Wave CI"],
  },
  {
    code: "ML",
    name: "Mali",
    flag: "🇲🇱",
    methods: ["Orange Money ML", "Moov Money ML"],
  },
  {
    code: "BJ",
    name: "Bénin",
    flag: "🇧🇯",
    methods: ["Moov Money BJ", "Mtn Money BJ"],
  },
];

export const PAYMENT_COUNTRY_CODES = PAYMENT_COUNTRIES.map((country) => country.code);

export const DEFAULT_PAYMENT_COUNTRY = "SN";

export function paymentCountry(code) {
  const value = String(code || "").toUpperCase();
  return (
    PAYMENT_COUNTRIES.find((country) => country.code === value) ||
    PAYMENT_COUNTRIES.find((country) => country.code === DEFAULT_PAYMENT_COUNTRY)
  );
}

// Paramètre `target_payment` envoyé à PayTech : uniquement les moyens du pays
// sélectionné, séparés par des virgules.
export function targetPaymentFor(code) {
  return paymentCountry(code).methods.join(", ");
}

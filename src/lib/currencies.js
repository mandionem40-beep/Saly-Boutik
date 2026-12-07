/**
 * Devises proposées aux marchands. La liste est ouverte : ajouter une entrée
 * suffit pour la rendre disponible dans les réglages et dans les prix.
 */
export const DEFAULT_CURRENCY = "XOF";

const C = (code, name, symbol, decimals, market, sample) => ({ code, name, symbol, decimals, market, sample });

export const CURRENCIES = [
  C("XOF", "Franc CFA BCEAO", "FCFA", 0, "Sénégal, Côte d'Ivoire, Mali, Burkina Faso, Bénin, Togo, Niger, Guinée-Bissau", 5000),
  C("XAF", "Franc CFA BEAC", "FCFA", 0, "Cameroun, Gabon, Congo, Tchad, Centrafrique, Guinée équatoriale", 5000),
  C("EUR", "Euro", "€", 2, "France, Belgique, Espagne, Italie, Portugal", 25),
  C("USD", "Dollar américain", "$", 2, "États-Unis, international", 100),
  C("GBP", "Livre sterling", "£", 2, "Royaume-Uni", 80),
  C("GMD", "Dalasi gambien", "GMD", 0, "Gambie", 1500),
  C("NGN", "Naira nigérian", "₦", 0, "Nigéria", 12000),
  C("MAD", "Dirham marocain", "DH", 0, "Maroc", 250),
  C("CAD", "Dollar canadien", "CA$", 2, "Canada", 40),
  C("CNY", "Yuan chinois", "¥", 0, "Chine", 180),
  C("AED", "Dirham des Émirats", "AED", 0, "Émirats arabes unis", 150),
  C("MRU", "Ouguiya mauritanien", "MRU", 0, "Mauritanie", 1500),
  C("CVE", "Escudo cap-verdien", "CVE", 0, "Cap-Vert", 500),
  C("GNF", "Franc guinéen", "GNF", 0, "Guinée", 50000),
];

const BY_CODE = new Map(CURRENCIES.map((currency) => [currency.code, currency]));

/** Devise complète à partir d'un code (repli sur XOF si le code est inconnu). */
export function currencyByCode(code) {
  return BY_CODE.get(String(code || "").trim().toUpperCase()) || BY_CODE.get(DEFAULT_CURRENCY);
}

/** Code de devise valide : jamais de code inventé enregistré en base. */
export function currencyCode(code) {
  return currencyByCode(code).code;
}

export function currencySymbol(code) {
  return currencyByCode(code).symbol;
}

/** Prix lisible : « 5 000 FCFA », « 25 € », « 100 $ ». */
export function formatMoney(value, code) {
  if (value === null || value === undefined || value === "") return "—";
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";
  const currency = currencyByCode(code);
  const formatted = amount.toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: currency.decimals });
  return `${formatted} ${currency.symbol}`;
}

/** Exemple de format affiché dans les réglages. */
export function currencyPreview(code) {
  const currency = currencyByCode(code);
  return formatMoney(currency.sample, currency.code);
}

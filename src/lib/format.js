const S = (value, label, tone, step) => ({ value, label, tone, step });

export const ORDER_STATUSES = [
  S("NEW", "Nouvelle", "bg-[#F1F2F4] text-[#111]", 1),
  S("PAYMENT_PENDING", "Paiement en attente", "bg-[#FEF3C7] text-[#92400E]", 2),
  S("PAID", "Payée", "bg-[#DCFCE7] text-[#166534]", 3),
  S("CONTACT_PENDING", "À contacter", "bg-[#FEF3C7] text-[#92400E]", 4),
  S("INFO_COLLECTED", "Informations reçues", "bg-[#E0E7FF] text-[#3730A3]", 5),
  S("PAGE_IN_PROGRESS", "Page en configuration", "bg-[#E0E7FF] text-[#3730A3]", 6),
  S("PAGE_READY", "Page prête", "bg-[#DBEAFE] text-[#1E40AF]", 7),
  S("QR_GENERATED", "QR Code généré", "bg-[#DBEAFE] text-[#1E40AF]", 8),
  S("FLYER_READY", "Flyer prêt", "bg-[#EDE9FE] text-[#5B21B6]", 9),
  S("PRINTING", "En impression", "bg-[#EDE9FE] text-[#5B21B6]", 10),
  S("DELIVERY_PENDING", "À livrer", "bg-[#FCE7F3] text-[#9D174D]", 11),
  S("DELIVERED", "Livrée", "bg-[#DCFCE7] text-[#166534]", 12),
  S("COMPLETED", "Terminée", "bg-[#111] text-white", 13),
];

export const ORDER_STATUS_MAP = Object.fromEntries(ORDER_STATUSES.map((s) => [s.value, s]));

export function statusInfo(value) {
  return ORDER_STATUS_MAP[value] || { value, label: value || "—", tone: "bg-[#F1F2F4] text-[#111]", step: 0 };
}

export const PAYMENT_STATUSES = [
  { value: "UNPAID", label: "Non payé", tone: "bg-[#F1F2F4] text-[#111]" },
  { value: "PENDING", label: "En vérification", tone: "bg-[#FEF3C7] text-[#92400E]" },
  { value: "CONFIRMED", label: "Confirmé", tone: "bg-[#DCFCE7] text-[#166534]" },
  { value: "REJECTED", label: "Échec", tone: "bg-[#FEE2E2] text-[#991B1B]" },
  { value: "CANCELLED", label: "Annulé", tone: "bg-[#F1F2F4] text-[#4A4A4A]" },
  { value: "REFUNDED", label: "Remboursé", tone: "bg-[#EDE9FE] text-[#5B21B6]" },
];

export function paymentInfo(value) {
  return PAYMENT_STATUSES.find((s) => s.value === value) || { value, label: value || "Non payé", tone: "bg-[#F1F2F4] text-[#111]" };
}

export const PAYMENT_FILTERS = [
  { value: "ALL", label: "Tous" },
  { value: "PENDING", label: "En attente" },
  { value: "CONFIRMED", label: "Payé" },
  { value: "CANCELLED", label: "Annulé" },
  { value: "REJECTED", label: "Échec" },
  { value: "REFUNDED", label: "Remboursé" },
];

export const PAYMENT_PROVIDERS = [
  { value: "PAYTECH", label: "PayTech" },
  { value: "MANUAL", label: "Manuel" },
  { value: "PAYDUNYA", label: "PayDunya" },
  { value: "CHARIOW", label: "Chariow" },
  { value: "SASPAY", label: "SasPay" },
];

export function paymentProviderLabel(value) {
  if (!value) return "Manuel";
  return PAYMENT_PROVIDERS.find((p) => p.value === value)?.label || value;
}

export const PRINT_STATUSES = [
  { value: "TO_PREPARE", label: "Flyer à préparer" },
  { value: "FLYER_GENERATED", label: "Flyer généré" },
  { value: "PDF_CHECKED", label: "PDF vérifié" },
  { value: "SENT_TO_PRINTER", label: "Envoyé à l'imprimeur" },
  { value: "PRINTING", label: "Impression en cours" },
  { value: "PRINTED", label: "Impression terminée" },
  { value: "TO_COLLECT", label: "À récupérer" },
  { value: "DELIVERING", label: "Livraison en cours" },
  { value: "DELIVERED", label: "Livré" },
];

export function printInfo(value) {
  return PRINT_STATUSES.find((s) => s.value === value) || { value, label: value || "—" };
}

export const CONTACT_TYPES = [
  { value: "CALL", label: "Appel" },
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "EMAIL", label: "Email" },
  { value: "MEETING", label: "Rencontre" },
  { value: "NOTE", label: "Note interne" },
];

export function contactTypeLabel(value) {
  return CONTACT_TYPES.find((s) => s.value === value)?.label || value || "—";
}

export function formatFcfa(value) {
  if (value === null || value === undefined || value === "") return "—";
  return `${Number(value).toLocaleString("fr-FR")} FCFA`;
}

export function formatDate(value, withTime = false) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "Africa/Dakar",
  });
}

export function slugify(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "")
    .slice(0, 60);
}

export function digitsOnly(value) {
  return String(value || "").replace(/\D/g, "");
}

export function waLink(phone, text) {
  const number = digitsOnly(phone);
  if (!number) return "";
  const withCode = number.length === 9 ? `221${number}` : number;
  return `https://wa.me/${withCode}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function buildQrUrl(code) {
  if (typeof window === "undefined") return `/q/${code}`;
  return `${window.location.origin}/q/${code}`;
}

export function buildPageUrl(slug) {
  if (typeof window === "undefined") return `/b/${slug}`;
  return `${window.location.origin}/b/${slug}`;
}

/** Numéro de téléphone exploitable (au moins 8 chiffres, indicatif accepté). */
export function isValidPhone(value) {
  const digits = String(value || "").replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15;
}

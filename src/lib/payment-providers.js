// Catalogue des fournisseurs de paiement.
// `available: false` signifie que l'intégration technique n'est pas encore
// opérationnelle : le fournisseur est affiché comme indisponible et ne peut
// pas être activé pour encaisser de l'argent réel.
export const PAYMENT_PROVIDERS = [
  {
    id: "PAYTECH",
    label: "PayTech",
    available: true,
    currency: "XOF",
    fields: [
      { key: "apiKey", label: "API KEY" },
      { key: "apiSecret", label: "API SECRET" },
    ],
    verification: "Notification signée HMAC-SHA256, vérifiée côté serveur.",
  },
  {
    id: "PAYDUNYA",
    label: "PayDunya",
    available: true,
    currency: "XOF",
    fields: [
      { key: "masterKey", label: "MASTER KEY" },
      { key: "privateKey", label: "PRIVATE KEY" },
      { key: "token", label: "TOKEN" },
    ],
    verification: "Chaque notification est re-confirmée auprès de PayDunya côté serveur.",
  },
  {
    id: "CHARIOW",
    label: "Chariow",
    available: true,
    currency: "XOF",
    fields: [
      { key: "apiKey", label: "CLÉ API (sk_…)" },
      { key: "pulseSecret", label: "SECRET PULSE (whsec_…)" },
    ],
    verification: "Pulse signé HMAC-SHA256, puis vente re-vérifiée auprès de l'API Chariow.",
    setup:
      "Dans Chariow : créez une clé API (droits checkout et lecture des ventes), un produit par forfait au même prix (à relier dans Offres), puis un Pulse « Vente réussie » vers l'adresse de notification ci-dessous.",
  },
  {
    id: "SASPAY",
    label: "SasPay",
    available: true,
    currency: "XOF",
    fields: [
      { key: "apiKey", label: "CLÉ API (sk_live_… ou sk_test_…)" },
      { key: "webhookSecret", label: "SECRET DU WEBHOOK" },
    ],
    verification: "Webhook signé HMAC-SHA256 (refusé après 5 min), puis session re-vérifiée auprès de SasPay.",
    setup:
      "Sur app.saspay.me (section Développeur) : créez une clé API (sk_test_ pour TEST, sk_live_ pour PRODUCTION), puis un webhook vers l'adresse ci-dessous avec les événements « transaction.success », « transaction.failed » et « transaction.cancelled ». Copiez le secret de signature tout de suite : il n'est affiché qu'une fois.",
  },
  {
    id: "WAVE",
    label: "Wave",
    available: false,
    currency: "XOF",
    fields: [],
    reason: "Intégration API Wave pas encore opérationnelle : aucun paiement ne peut être traité.",
  },
  {
    id: "ORANGE_MONEY",
    label: "Orange Money",
    available: false,
    currency: "XOF",
    fields: [],
    reason: "Intégration API Orange Money pas encore opérationnelle : aucun paiement ne peut être traité.",
  },
];

export const ONLINE_PROVIDER_IDS = PAYMENT_PROVIDERS.filter((item) => item.available).map((item) => item.id);

export function providerSpec(id) {
  return PAYMENT_PROVIDERS.find((item) => item.id === String(id || "").toUpperCase()) || null;
}

export function providerName(id) {
  return providerSpec(id)?.label || String(id || "Fournisseur");
}

export const PROVIDER_STATUS = {
  NOT_CONFIGURED: { label: "Non configuré", tone: "bg-[#F1F2F4] text-[#111]" },
  CONFIGURED: { label: "Configuré", tone: "bg-[#DBEAFE] text-[#1E40AF]" },
  TESTED: { label: "Testé", tone: "bg-[#DCFCE7] text-[#166534]" },
  ACTIVE: { label: "Actif", tone: "bg-[#DCFCE7] text-[#166534]" },
  ERROR: { label: "Erreur", tone: "bg-[#FEE2E2] text-[#991B1B]" },
  DISABLED: { label: "Désactivé", tone: "bg-[#FEF3C7] text-[#92400E]" },
};

export function statusOf(value) {
  return PROVIDER_STATUS[value] || PROVIDER_STATUS.NOT_CONFIGURED;
}

export const LOG_ACTIONS = {
  save: "Configuration enregistrée",
  test_ok: "Test de connexion réussi",
  test_failed: "Test de connexion refusé",
  activate: "Fournisseur activé",
  deactivate: "Fournisseur désactivé",
  toggle: "Paiement en ligne modifié",
};

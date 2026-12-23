// Agent WhatsApp IA (Bio Nora) : configuration par variables d'environnement Vercel.
// Aucune clé n'est écrite dans le code. Deux façons de brancher WhatsApp :
//  - "meta"      : API Cloud de Meta en direct (graph.facebook.com)
//  - "360dialog" : fournisseur agréé, nécessaire pour garder le numéro dans l'appli
//                  WhatsApp Business (mode « coexistence »). Même format de messages.

const env = (name, fallback = "") => {
  const value = typeof process !== "undefined" ? process.env?.[name] : undefined;
  return value === undefined || value === null || value === "" ? fallback : String(value).trim();
};

const digits = (value) => String(value || "").replace(/\D/g, "");

export function agentConfig() {
  const raw = env("WA_PROVIDER", "meta").toLowerCase();
  const provider = ["360dialog", "evolution"].includes(raw) ? raw : "meta";
  const graphVersion = env("WA_GRAPH_VERSION", "v23.0");
  return {
    enabled: env("WA_AGENT_ENABLED", "true") !== "false",
    provider,
    businessSlug: env("WA_BUSINESS_SLUG", "bionora"),
    brandName: env("WA_BRAND_NAME", "Bio Nora"),
    // WhatsApp
    token: env("WA_TOKEN"), // Meta : jeton d'utilisateur système. 360dialog : clé D360-API-KEY.
    phoneNumberId: env("WA_PHONE_NUMBER_ID"),
    // Compte WhatsApp Business « Bio Nora » (portefeuille bionora_officiel) et numéro affiché :
    // sert à retrouver tout seul l'identifiant du numéro (API Meta directe).
    wabaId: env("WA_WABA_ID", "1089732683835826"),
    displayPhone: digits(env("WA_DISPLAY_PHONE", "221755767063")),
    verifyToken: env("WA_VERIFY_TOKEN"),
    appSecret: env("WA_APP_SECRET"), // Meta uniquement : vérifie la signature des webhooks.
    apiBase:
      provider === "360dialog"
        ? env("WA_360_BASE", "https://waba-v2.360dialog.io")
        : provider === "evolution"
          ? env("WA_EVO_URL").replace(/\/+$/, "")
          : `https://graph.facebook.com/${graphVersion}`,
    // Evolution API (passerelle WhatsApp par QR code, hébergée sur ton serveur, reliée via n8n ou en direct)
    evoInstance: env("WA_EVO_INSTANCE", "bionora"),
    teamTemplate: env("WA_TEAM_TEMPLATE", "nouvelle_commande"),
    templateLang: env("WA_TEMPLATE_LANG", "fr"),
    // Équipe et propriétaire
    teamNumbers: env("BIONORA_TEAM_WHATSAPP").split(",").map(digits).filter(Boolean),
    ownerNumber: digits(env("WA_OWNER_WHATSAPP")),
    humanPauseHours: Number(env("WA_HUMAN_PAUSE_HOURS", "8")) || 8,
    // IA (Claude)
    anthropicKey: env("ANTHROPIC_API_KEY"),
    model: env("WA_AGENT_MODEL", "claude-sonnet-5-5"),
    // Voix (ElevenLabs)
    elevenKey: env("ELEVENLABS_API_KEY"),
    voiceId: env("ELEVENLABS_VOICE_ID", "OFUMrP8Wu80tRpkijy78"), // voix Noa
    ttsModel: env("ELEVENLABS_TTS_MODEL", "eleven_v3"),
    sttModel: env("ELEVENLABS_STT_MODEL", "scribe_v2"),
    // Lien de paiement du compte Wave marchand (sans API) : le client y paie le montant indiqué.
    waveMerchantLink: env("WAVE_MERCHANT_LINK", "https://pay.wave.com/m/M_kEOsrSNLgJEY/c/sn/"),
    waveMerchantName: env("WAVE_MERCHANT_NAME", "madione jus"),
    // Paiement en ligne (SasPay) : email technique exigé par SasPay.
    paymentEmail: env("WA_PAYMENT_EMAIL"),
    publicUrl: env("PUBLIC_SITE_URL", "https://salyboutok.vercel.app"),
  };
}

export function missingConfig(config = agentConfig()) {
  const missing = [];
  if (!config.token) missing.push("WA_TOKEN");
  if (config.provider === "evolution" && !config.apiBase) missing.push("WA_EVO_URL");
  if (config.provider === "meta" && !config.phoneNumberId && !config.wabaId) missing.push("WA_PHONE_NUMBER_ID");
  if (!config.verifyToken) missing.push("WA_VERIFY_TOKEN");
  if (!config.anthropicKey) missing.push("ANTHROPIC_API_KEY");
  if (!config.teamNumbers.length) missing.push("BIONORA_TEAM_WHATSAPP");
  return missing;
}

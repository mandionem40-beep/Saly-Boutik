import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { DEFAULT_PAYMENT_COUNTRY, PAYMENT_COUNTRY_CODES } from "@/lib/payment-countries";

// Pays du visiteur d'après son adresse IP (en-tête de pays fourni par
// l'hébergeur : Vercel ou Cloudflare). Hors des pays gérés ou en cas d'échec :
// le Sénégal est utilisé par défaut.
export const detectVisitorCountry = createServerFn({ method: "GET" }).handler(async () => {
  let code = "";
  try {
    const request = getRequest();
    code = String(
      request?.headers?.get("x-vercel-ip-country") || request?.headers?.get("cf-ipcountry") || ""
    ).toUpperCase();
  } catch {
    code = "";
  }

  if (PAYMENT_COUNTRY_CODES.includes(code)) return { code, detected: true };
  return { code: DEFAULT_PAYMENT_COUNTRY, detected: false };
});

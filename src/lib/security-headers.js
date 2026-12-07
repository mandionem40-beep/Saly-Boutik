import { createMiddleware } from "@tanstack/react-start";
import { setResponseHeaders } from "@tanstack/react-start/server";

// En-têtes de sécurité appliqués à toutes les réponses (pages, API, fonctions).
const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(self), payment=(self)",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
};

export const securityHeadersMiddleware = createMiddleware({ type: "request" }).server(({ next }) => {
  try {
    setResponseHeaders(SECURITY_HEADERS);
  } catch {
    /* hors contexte HTTP (prérendu) : rien à faire */
  }
  return next();
});

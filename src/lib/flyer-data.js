import { buildPageUrl, buildQrUrl } from "@/lib/format";

export const DEFAULT_FLYER_PHONE = "70 674 46 51";

export const DEFAULT_FLYER_MESSAGE =
  "Commerçant ? Vous souhaitez votre propre QR Code personnalisé ? Contactez Saly Boutik et connectez votre boutique en un scan !";

const SITE = import.meta.env.VITE_SITE_URL || "https://salyboutik.vercel.app";

/**
 * Fixed template, variable parts only: the merchant's main QR, the commercial
 * phone number and the message aimed at future merchants.
 */
export function flyerData({ business, qr, settings }) {
  const secondary = settings?.secondary_qr_url;
  return {
    name: business?.name || "Saly Boutik",
    qrValue: qr?.code ? buildQrUrl(qr.code) : business?.slug ? buildPageUrl(business.slug) : "",
    smallQrValue: secondary || (typeof window !== "undefined" ? `${window.location.origin}/` : `${SITE}/`),
    phone: settings?.sales_phone || settings?.phone || DEFAULT_FLYER_PHONE,
    message: settings?.flyer_message || DEFAULT_FLYER_MESSAGE,
  };
}

import { getRequest } from "@tanstack/react-start/server";
import { randomToken, sha256, TOKEN_DAYS, rows } from "@/lib/merchant-token.server";
import { slugify } from "@/lib/format";
import { DEFAULT_THEME, NAV_DEFS, SECTION_DEFS } from "@/lib/business-page";
import { planLimits } from "@/lib/plan-limits";

function requestOrigin() {
  try {
    const request = getRequest();
    if (!request?.url) return "";
    return new URL(request.url).origin;
  } catch {
    return "";
  }
}

async function uniqueSlug(base44, name) {
  const base = slugify(name) || "commerce";
  let slug = base;
  for (let i = 2; i < 40; i += 1) {
    const taken = rows(await base44.asServiceRole.entities.Business.filter({ slug }, { limit: 1 }));
    if (!taken.length) return slug;
    slug = `${base}-${i}`;
  }
  return `${base}-${Date.now().toString(36).slice(-4)}`;
}

function defaultSections() {
  return SECTION_DEFS.map((def, i) => ({
    key: def.key,
    label: def.label,
    title: def.title,
    active: !["infos", "categories", "whatsapp"].includes(def.key),
    order: i,
  }));
}

function defaultNav() {
  return NAV_DEFS.map((def, i) => ({ key: def.key, label: def.label, active: true, order: i }));
}

/**
 * Met en ligne la vitrine d'un commerçant après confirmation du paiement de
 * son forfait. Le forfait appliqué reste celui de la dernière commande liée
 * à la boutique.
 */
export async function publishBusiness(base44, business) {
  if (!business?.id) return null;
  const patch = { status: "PUBLISHED", page_status: "PUBLISHED" };
  if (!business.published_at) patch.published_at = new Date().toISOString();
  return base44.asServiceRole.entities.Business.update(business.id, patch);
}

function timelinePush(order, entry) {
  return [...(order.timeline || []), { ...entry, at: new Date().toISOString() }];
}

/**
 * Crée automatiquement la vitrine d'une commande payée : boutique, page,
 * QR code permanent, lien d'accès commerçant, autocollant et statuts.
 * Idempotent : une commande déjà équipée n'est jamais dupliquée.
 */
export async function fulfillOrder(base44, order) {
  if (!order) return { created: false, business: null, accessLink: "" };

  if (order.business_id) {
    const existing = await base44.asServiceRole.entities.Business.get(order.business_id).catch(() => null);
    if (existing) {
      return { created: false, business: existing, accessLink: "" };
    }
  }

  const settings = rows(await base44.asServiceRole.entities.Settings.list({ limit: 1 }))[0] || null;
  const offer = order.offer_id
    ? await base44.asServiceRole.entities.Offer.get(order.offer_id).catch(() => null)
    : null;
  const plan = planLimits(offer, order.offer_name || "");
  const name = String(order.customer_name || "Nouveau commerce").trim().slice(0, 80);
  const slug = await uniqueSlug(base44, name);
  const phone = String(order.customer_phone || "").trim();

  const business = await base44.asServiceRole.entities.Business.create({
    customer_id: order.customer_id || "",
    order_id: order.id,
    owner_email: "",
    name,
    slug,
    tagline: "",
    description: "",
    category: "",
    city: settings?.default_city || "",
    phone,
    whatsapp: phone,
    status: "DRAFT",
    page_status: "CONFIGURING",
    theme_preset: DEFAULT_THEME.preset,
    primary_color: DEFAULT_THEME.primary,
    secondary_color: DEFAULT_THEME.secondary,
    accent_color: DEFAULT_THEME.accent,
    background_color: DEFAULT_THEME.background,
    text_color: DEFAULT_THEME.text,
    button_color: DEFAULT_THEME.button_color,
    button_style: DEFAULT_THEME.button_style,
    catalog_title: "Nos produits",
    sections: defaultSections(),
    nav: defaultNav(),
  });

  await base44.asServiceRole.entities.QrCode.create({
    business_id: business.id,
    business_name: business.name,
    code: `${slug.slice(0, 10)}-${Math.random().toString(36).slice(2, 8)}`,
    label: business.name,
    destination_path: `/b/${slug}`,
    status: "ACTIVE",
    scans: 0,
  });

  // Lien personnel : le secret n'est affiché qu'une fois, seule son empreinte
  // est stockée. Révocable et renouvelable depuis l'administration.
  const secret = randomToken(32);
  await base44.asServiceRole.entities.MerchantAccessToken.create({
    business_id: business.id,
    business_name: business.name,
    token_hash: await sha256(secret),
    status: "ACTIVE",
    expires_at: new Date(Date.now() + TOKEN_DAYS * 86400 * 1000).toISOString(),
    uses: 0,
    created_by: "system:fulfillment",
  });

  const stickers = Number(plan.stickers) || 1;
  await base44.asServiceRole.entities.PrintJob.create({
    order_id: order.id,
    order_number: order.order_number,
    business_id: business.id,
    business_name: business.name,
    customer_name: order.customer_name,
    support_type: "STICKER",
    format: "Autocollant",
    quantity: stickers,
    status: "TO_PREPARE",
    notes: "Autocollant QR à livrer et coller dans la boutique",
  });

  await base44.asServiceRole.entities.Order.update(order.id, {
    business_id: business.id,
    status: ["PAID", "CONTACT_PENDING", "NEW", "PAYMENT_PENDING"].includes(order.status)
      ? "PAGE_IN_PROGRESS"
      : order.status,
    timeline: timelinePush(order, {
      status: "PAGE_IN_PROGRESS",
      label: "Vitrine créée automatiquement",
      note: `Lien /b/${slug} · QR Code permanent · ${stickers} autocollant(s)`,
    }),
  });

  return {
    created: true,
    business,
    accessLink: `${requestOrigin()}/merchant/access/${secret}`,
  };
}

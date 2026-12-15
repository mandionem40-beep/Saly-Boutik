import { supabaseAdmin } from "@/lib/supabase-admin.server";

// Conversations WhatsApp : contacts, messages, catalogue et commandes (tables wa_*).

const db = () => supabaseAdmin();

function check({ data, error }) {
  if (error) throw new Error(`Base de données : ${error.message}`);
  return data;
}

export async function upsertContact(waId, fields = {}) {
  const existing = check(await db().from("wa_contact").select("*").eq("wa_id", waId).maybeSingle());
  if (existing) {
    if (Object.keys(fields).length) {
      return check(await db().from("wa_contact").update(fields).eq("wa_id", waId).select("*").single());
    }
    return existing;
  }
  return check(await db().from("wa_contact").insert({ wa_id: waId, ...fields }).select("*").single());
}

export async function updateContact(waId, fields) {
  return check(await db().from("wa_contact").update(fields).eq("wa_id", waId).select("*").single());
}

// Enregistre un message ; renvoie null s'il a déjà été reçu (WhatsApp renvoie parfois le même).
export async function saveMessage(row) {
  const { data, error } = await db().from("wa_message").insert(row).select("*").single();
  if (error) {
    if (error.code === "23505") return null;
    throw new Error(`Base de données : ${error.message}`);
  }
  return data;
}

export async function updateMessage(id, fields) {
  return check(await db().from("wa_message").update(fields).eq("id", id));
}

export async function latestInbound(waId) {
  return check(
    await db().from("wa_message").select("id").eq("wa_id", waId).eq("direction", "in").order("id", { ascending: false }).limit(1).maybeSingle()
  );
}

export async function recentMessages(waId, limit = 40) {
  const rows = check(
    await db().from("wa_message").select("direction, kind, body, transcript, created_at").eq("wa_id", waId).order("id", { ascending: false }).limit(limit)
  );
  return rows.reverse();
}

export async function loadCatalog(slug) {
  const business = check(
    await db().from("business").select("id, name, phone, whatsapp, email, city, address, delivery_offer, hours, currency").eq("slug", slug).maybeSingle()
  );
  if (!business) throw new Error(`Boutique « ${slug} » introuvable.`);
  const products = check(
    await db()
      .from("business_product")
      .select("id, name, description, image, images, price, old_price, is_available, is_hidden, stock_status, category, sort_order")
      .eq("business_id", business.id)
      .order("sort_order", { ascending: true, nullsFirst: false })
  ).filter((p) => !p.is_hidden && p.is_available !== false);
  return { business, products };
}

export async function insertOrder(row) {
  return check(await db().from("wa_order").insert(row).select("*").single());
}

export async function updateOrder(id, fields) {
  return check(await db().from("wa_order").update({ ...fields, updated_at: new Date().toISOString() }).eq("id", id).select("*").single());
}

export async function getOrder(id) {
  return check(await db().from("wa_order").select("*").eq("id", id).maybeSingle());
}

export async function openOrders(waId) {
  return check(
    await db().from("wa_order").select("*").eq("wa_id", waId).in("status", ["draft", "confirmed", "sent_to_team"]).order("created_at", { ascending: false }).limit(5)
  );
}

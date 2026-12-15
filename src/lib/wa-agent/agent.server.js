import { agentConfig, missingConfig } from "./config.server.js";
import { computeOrder, fcfa, orderNumber, teamMessage } from "./order-math.js";
import { systemPrompt, TOOLS } from "./prompt.js";
import * as store from "./store.server.js";
import { synthesize, transcribe } from "./voice.server.js";
import * as wa from "./whatsapp.server.js";
import { createSaspayCheckout, saspayConfig } from "@/lib/saspay.server";
import { createWaveCheckout, getWaveCheckout, waveConfig } from "./wave.server.js";

// Agent commercial WhatsApp : reçoit un message, réfléchit avec Claude,
// répond (texte et/ou vocal), prépare et transmet les commandes.

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const GROUP_WAIT_MS = 6000; // le client envoie souvent plusieurs messages d'affilée
const MAX_TOOL_ROUNDS = 6;

function log(...args) {
  console.log("[wa-agent]", ...args);
}

// ---------- Entrée : événements du webhook ----------

export async function handleEvent(event, base44) {
  const config = agentConfig();
  if (event.type === "echo") return handleEcho(config, event);
  if (event.type === "inbound") return handleInbound(config, event, base44);
}

// Mandione a écrit lui-même depuis l'appli : l'agent se tait quelques heures.
async function handleEcho(config, event) {
  if (!event.waId) return;
  await store.upsertContact(event.waId, {
    mode: "human",
    human_until: new Date(Date.now() + config.humanPauseHours * 3600e3).toISOString(),
    last_outbound_at: new Date().toISOString(),
  });
  await store.saveMessage({ wa_id: event.waId, direction: "echo", kind: event.kind || "text", body: event.text || "", wa_message_id: event.messageId || null, processed: true });
}

async function handleInbound(config, event, base44) {
  if (!event.waId || !event.messageId) return;
  const contact = await store.upsertContact(event.waId, {
    ...(event.name ? { name: event.name } : {}),
    last_inbound_at: new Date().toISOString(),
  });

  const saved = await store.saveMessage({
    wa_id: event.waId,
    direction: "in",
    kind: event.kind || "text",
    body: event.text || (event.referral ? `[Clic sur la pub] ${event.referral.headline || ""}` : ""),
    media_id: event.mediaId || null,
    wa_message_id: event.messageId,
  });
  if (!saved) return; // déjà reçu (renvoi de WhatsApp)

  if (!config.enabled || missingConfig(config).length) {
    log("agent inactif ou incomplet :", missingConfig(config).join(", "));
    return;
  }

  await wa.markReadTyping(config, event.messageId, event.waId);

  // Vocal : transcription tout de suite (le texte sert à l'IA).
  let isVoice = false;
  if (event.kind === "audio" && event.mediaId) {
    isVoice = true;
    try {
      const media = await wa.downloadMedia(config, event.mediaId);
      const { text, language } = await transcribe(config, media.buffer, media.mime);
      await store.updateMessage(saved.id, { transcript: text || "[vocal inaudible]" });
      await store.updateContact(event.waId, { prefers_voice: true, ...(language ? { language } : {}) });
    } catch (error) {
      log("transcription :", error.message);
      await store.updateMessage(saved.id, { transcript: "[vocal non transcrit]" });
    }
  } else if (event.kind === "text") {
    await store.updateContact(event.waId, { prefers_voice: false });
  }

  // Humain aux commandes : on n'intervient pas.
  if (contact.mode === "human" && contact.human_until && new Date(contact.human_until) > new Date()) return;

  // Regroupe les messages envoyés à la suite : seul le dernier déclenche la réponse.
  await sleep(GROUP_WAIT_MS);
  const latest = await store.latestInbound(event.waId);
  if (latest && latest.id !== saved.id) return;

  const fresh = await store.upsertContact(event.waId);
  if (fresh.mode === "human" && fresh.human_until && new Date(fresh.human_until) > new Date()) return;

  let image = null;
  if (event.kind === "image" && event.mediaId) {
    image = await wa.downloadMedia(config, event.mediaId).catch(() => null);
  }

  try {
    await respond(config, fresh, { isVoice: isVoice || fresh.prefers_voice, image, referral: event.referral, base44 });
  } catch (error) {
    log("réponse :", error.message);
    await alertOwner(config, `⚠️ Agent ${config.brandName} : erreur avec le client ${event.waId} — ${error.message.slice(0, 200)}`);
  }
}

// ---------- Réflexion (Claude) ----------

function historyToMessages(rows) {
  const messages = [];
  for (const row of rows) {
    let role;
    let text;
    if (row.direction === "in") {
      role = "user";
      if (row.kind === "audio") text = `[Note vocale] ${row.transcript || "(transcription en cours)"}`;
      else if (row.kind === "image") text = `[Photo envoyée] ${row.body || ""}`.trim();
      else text = row.body || `[${row.kind}]`;
    } else {
      role = "assistant";
      text = row.direction === "echo" ? `[Message envoyé par Mandione de l'équipe] ${row.body || ""}` : row.body || "";
    }
    if (!text.trim()) continue;
    const last = messages[messages.length - 1];
    if (last && last.role === role) last.content += `\n${text}`;
    else messages.push({ role, content: text });
  }
  while (messages.length && messages[0].role !== "user") messages.shift();
  return messages;
}

async function callClaude(config, system, messages) {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": config.anthropicKey, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: config.model, max_tokens: 1200, system, tools: TOOLS, messages }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`Claude ${response.status} : ${String(data?.error?.message || "").slice(0, 200)}`);
  return data;
}

async function respond(config, contact, { isVoice, image, referral, base44 }) {
  const { business, products } = await store.loadCatalog(config.businessSlug);
  const rows = await store.recentMessages(contact.wa_id, 40);
  const messages = historyToMessages(rows);
  if (!messages.length) return;

  if (image) {
    const last = messages[messages.length - 1];
    if (last.role === "user") {
      last.content = [
        { type: "image", source: { type: "base64", media_type: image.mime?.startsWith("image/") ? image.mime : "image/jpeg", data: image.buffer.toString("base64") } },
        { type: "text", text: last.content },
      ];
    }
  }

  const openOrders = await store.openOrders(contact.wa_id);
  const system = systemPrompt({ brand: config.brandName, business, products, contact, referral, openOrders });
  const ctx = { config, contact, business, products, base44, image, sentPhotos: false, handedOff: false };

  let finalText = "";
  for (let round = 0; round < MAX_TOOL_ROUNDS; round += 1) {
    const reply = await callClaude(config, system, messages);
    const blocks = reply.content || [];
    const text = blocks.filter((b) => b.type === "text").map((b) => b.text).join("\n").trim();
    const calls = blocks.filter((b) => b.type === "tool_use");
    if (!calls.length) {
      finalText = text;
      break;
    }
    messages.push({ role: "assistant", content: blocks });
    const results = [];
    for (const call of calls) {
      let output;
      try {
        output = await runTool(ctx, call.name, call.input || {});
      } catch (error) {
        output = { error: error.message };
      }
      results.push({ type: "tool_result", tool_use_id: call.id, content: JSON.stringify(output).slice(0, 6000) });
    }
    messages.push({ role: "user", content: results });
  }

  if (finalText) await deliverReply(config, contact, finalText, isVoice);
}

// Vocal si le client parle en vocal ; le texte est aussi envoyé quand il contient
// des chiffres, un lien ou un récapitulatif (plus facile à relire).
async function deliverReply(config, contact, text, isVoice) {
  const to = contact.wa_id;
  let voiceSent = false;
  if (isVoice && config.voiceId) {
    try {
      const audio = await synthesize(config, text.replace(/https?:\/\/\S+/g, "le lien ci-dessous"));
      if (audio) {
        const mediaId = await wa.uploadMedia(config, audio.buffer, audio.mime, audio.filename);
        const id = await wa.sendAudio(config, to, mediaId, audio.voice);
        await store.saveMessage({ wa_id: to, direction: "out", kind: "audio", body: text, wa_message_id: id, processed: true });
        voiceSent = true;
      }
    } catch (error) {
      log("vocal :", error.message);
    }
  }
  const needsText = !voiceSent || /\d|https?:\/\//.test(text);
  if (needsText) {
    const id = await wa.sendText(config, to, text);
    await store.saveMessage({ wa_id: to, direction: "out", kind: "text", body: text, wa_message_id: id, processed: true });
  }
  await store.updateContact(to, { last_outbound_at: new Date().toISOString() });
}

// ---------- Outils ----------

async function runTool(ctx, name, input) {
  switch (name) {
    case "send_product_photos":
      return sendProductPhotos(ctx, input);
    case "prepare_order":
      return prepareOrder(ctx, input);
    case "confirm_order":
      return confirmOrder(ctx, input);
    case "cancel_order":
      return cancelOrder(ctx, input);
    case "handoff_to_human":
      return handoff(ctx, input);
    case "forward_payment_proof":
      return forwardPaymentProof(ctx, input);
    default:
      return { error: `Outil inconnu : ${name}` };
  }
}

async function sendProductPhotos({ config, contact, products }, { product_ids }) {
  const byId = new Map(products.map((p) => [String(p.id), p]));
  const sent = [];
  for (const id of (product_ids || []).slice(0, 4)) {
    const p = byId.get(String(id));
    const image = p && (p.image || (Array.isArray(p.images) && p.images[0]));
    if (!p || !image) continue;
    const price = Number(p.old_price) > Number(p.price) ? `${fcfa(p.price)} au lieu de ${fcfa(p.old_price)}` : fcfa(p.price);
    const msgId = await wa.sendImage(config, contact.wa_id, typeof image === "string" ? image : image.url, `${p.name}\n${price}`);
    await store.saveMessage({ wa_id: contact.wa_id, direction: "out", kind: "image", body: `[Photo] ${p.name} — ${price}`, wa_message_id: msgId, processed: true });
    sent.push(p.name);
  }
  return sent.length ? { sent } : { error: "Aucune photo envoyée (identifiants inconnus ou sans image)." };
}

async function prepareOrder({ contact, business, products }, input) {
  const calc = computeOrder(input.items, products, business.delivery_offer);
  if (!calc.lines.length) return { error: calc.problems.join(" ; ") || "Aucun produit valide." };
  const fields = {
    customer_name: String(input.customer_name || "").slice(0, 120),
    customer_phone: String(input.customer_phone || contact.wa_id).slice(0, 40),
    city: String(input.city || "").slice(0, 120),
    address: String(input.address || "").slice(0, 300),
    items: calc.lines,
    subtotal: calc.subtotal,
    delivery_fee: calc.delivery_fee,
    total: calc.total,
    payment_mode: input.payment_mode === "online" ? "online" : "cod",
    notes: String(input.notes || "").slice(0, 500) || null,
  };
  const drafts = (await store.openOrders(contact.wa_id)).filter((o) => o.status === "draft");
  const order = drafts[0] ? await store.updateOrder(drafts[0].id, fields) : await store.insertOrder({ ...fields, order_number: orderNumber(), wa_id: contact.wa_id, status: "draft" });
  return {
    order_id: order.id,
    order_number: order.order_number,
    recapitulatif: teamMessage(order, "").replace(/^.*\n\n/, ""),
    livraison_offerte: calc.free_delivery,
    problemes: calc.problems,
    consigne: "Envoie ce récapitulatif au client (reformulé simplement, dans sa langue) et demande-lui de confirmer par oui.",
  };
}

async function confirmOrder(ctx, { order_id }) {
  const { config, contact, business, base44 } = ctx;
  const order = await store.getOrder(order_id);
  if (!order || order.wa_id !== contact.wa_id) return { error: "Commande introuvable pour ce client." };
  if (order.status === "cancelled") return { error: "Cette commande est annulée." };
  if (order.status !== "draft") return { info: "Commande déjà confirmée.", status: order.status };

  if (order.payment_mode === "online") {
    try {
      const link = await createPaymentLink(config, business, base44, order);
      const updated = await store.updateOrder(order.id, {
        status: "confirmed",
        payment_status: "pending",
        payment_provider: link.provider,
        payment_session_id: link.id,
        saspay_session_id: link.provider === "saspay" ? link.id : null,
        payment_url: link.url,
      });
      let linkText;
      if (link.provider === "wave_manual") {
        linkText = `💳 Paiement Wave — ${fcfa(updated.total)} (commande ${updated.order_number})\nTouchez ce lien pour payer avec l'appli Wave :\n${link.url}\nLe paiement s'affiche au nom « ${config.waveMerchantName} ». Après le paiement, envoyez-nous la capture d'écran ici 🙏`;
      } else {
        const label = link.provider === "wave" ? "Wave" : "Wave / Orange Money";
        const expiry = link.provider === "wave" ? "\n(lien valable 30 minutes)" : "";
        linkText = `💳 Lien de paiement ${label} — ${fcfa(updated.total)} :\n${link.url}${expiry}`;
      }
      const id = await wa.sendText(config, contact.wa_id, linkText);
      await store.saveMessage({ wa_id: contact.wa_id, direction: "out", kind: "text", body: linkText, wa_message_id: id, processed: true });
      if (link.provider === "wave_manual") {
        await sendToTeam(config, updated);
        return { ok: true, payment_link_sent: true, provider: link.provider, consigne: "Dis au client que le lien Wave est envoyé, qu'il paie le montant exact puis envoie la capture d'écran ici. La commande est déjà transmise à l'équipe." };
      }
      return { ok: true, payment_link_sent: true, provider: link.provider, consigne: "Dis au client que le lien vient d'être envoyé et que l'équipe livre dès réception du paiement. S'il le lien expire, propose d'en renvoyer un ou le paiement à la livraison." };
    } catch (error) {
      log("lien de paiement :", error.message);
      return { error: `Lien de paiement indisponible (${error.message}). Propose le paiement à la livraison.` };
    }
  }

  const confirmed = await store.updateOrder(order.id, { status: "confirmed" });
  await sendToTeam(config, confirmed);
  return { ok: true, sent_to_team: true, consigne: "Remercie le client : l'équipe va l'appeler pour organiser la livraison." };
}

// Capture de paiement Wave envoyée par le client → transmise à l'équipe et au propriétaire.
async function forwardPaymentProof({ config, contact, image }, { order_id }) {
  const order = await store.getOrder(order_id);
  if (!order || order.wa_id !== contact.wa_id) return { error: "Commande introuvable pour ce client." };
  if (!image?.buffer) return { error: "Aucune capture reçue dans le dernier message." };
  const mediaId = await wa.uploadMedia(config, image.buffer, image.mime?.startsWith("image/") ? image.mime : "image/jpeg", "capture.jpg");
  const caption = `🧾 Capture de paiement Wave — commande ${order.order_number}\n👤 ${order.customer_name || ""} — ${fcfa(order.total)}\nÀ vérifier sur le compte Wave marchand.`;
  const targets = [...new Set([...config.teamNumbers, config.ownerNumber].filter(Boolean))];
  for (const number of targets) {
    await wa.sendImageById(config, number, mediaId, caption).catch((error) => log("capture :", error.message));
  }
  await store.updateOrder(order.id, { notes: [order.notes, "Capture de paiement reçue"].filter(Boolean).join(" | ") });
  return { ok: true, consigne: "Remercie le client : la capture est transmise, l'équipe vérifie le paiement et organise la livraison." };
}

// Wave Business en priorité (argent directement sur ton compte Wave marchand), sinon SasPay.
async function createPaymentLink(config, business, base44, order) {
  const wave = waveConfig();
  if (wave.enabled) {
    const session = await createWaveCheckout(wave, {
      amount: order.total,
      reference: order.id,
      successUrl: `${config.publicUrl}/paiement/merci`,
      errorUrl: `${config.publicUrl}/paiement/annule`,
    });
    return { provider: "wave", id: session.id, url: session.url };
  }
  if (config.waveMerchantLink) {
    // Le montant exact est pré-rempli dans le lien (?amount=), le client n'a qu'à valider.
    const sep = config.waveMerchantLink.includes("?") ? "&" : "?";
    return { provider: "wave_manual", id: null, url: `${config.waveMerchantLink}${sep}amount=${Math.round(Number(order.total))}` };
  }
  const sas = await saspayConfig(base44);
  const checkout = await createSaspayCheckout(sas, {
    amount: Number(order.total),
    description: `Commande ${config.brandName} ${order.order_number}`,
    successUrl: `${config.publicUrl}/paiement/merci`,
    customData: { kind: "wa_order", wa_order_id: order.id, order_number: order.order_number },
    customer: { email: config.paymentEmail || business.email || "", name: order.customer_name || "Client", countryCode: "SN" },
  });
  return { provider: "saspay", id: checkout.token, url: checkout.redirectUrl };
}

// Webhook Wave : checkout.session.completed / payment_failed (signature déjà vérifiée).
export async function handleWaveEvent(event) {
  const data = event?.data || {};
  const orderId = String(data.client_reference || "");
  const order = orderId ? await store.getOrder(orderId) : null;
  if (!order || order.payment_provider !== "wave" || order.payment_session_id !== data.id) return;
  if (event.type === "checkout.session.completed") {
    // Double vérification auprès de Wave avant de transmettre la commande.
    const session = await getWaveCheckout(waveConfig(), data.id).catch(() => null);
    if (!session || session.payment_status !== "succeeded" || session.currency !== "XOF") return;
    await markWaOrderPaid(order.id, Number(session.amount));
  } else if (event.type === "checkout.session.payment_failed") {
    await markWaOrderFailed(order.id);
  }
}

async function cancelOrder({ contact }, { order_id, reason }) {
  const order = await store.getOrder(order_id);
  if (!order || order.wa_id !== contact.wa_id) return { error: "Commande introuvable pour ce client." };
  if (order.payment_status === "paid") return { error: "Commande déjà payée : passe la main à l'équipe (handoff_to_human)." };
  await store.updateOrder(order.id, { status: "cancelled", notes: [order.notes, `Annulée : ${reason || ""}`].filter(Boolean).join(" | ") });
  return { ok: true };
}

async function handoff({ config, contact }, { reason }) {
  await store.updateContact(contact.wa_id, {
    mode: "human",
    human_until: new Date(Date.now() + config.humanPauseHours * 3600e3).toISOString(),
  });
  await alertOwner(config, `🙋 Client à reprendre en main (${config.brandName})\n👤 ${contact.name || ""} — wa.me/${contact.wa_id}\n📝 ${reason}`);
  return { ok: true, consigne: "Dis au client qu'un membre de l'équipe va lui répondre très bientôt." };
}

// ---------- Équipe ----------

export async function sendToTeam(config, order) {
  const text = teamMessage(order, config.brandName);
  for (const number of config.teamNumbers) {
    try {
      await wa.sendText(config, number, text);
    } catch (error) {
      if (!wa.isOutsideWindow(error)) throw error;
      // Hors fenêtre de 24 h : modèle approuvé par Meta (une seule variable : le détail).
      await wa.sendTemplate(config, number, config.teamTemplate, [text.replace(/\n+/g, " | ").slice(0, 1000)]);
    }
  }
  return store.updateOrder(order.id, { status: "sent_to_team", sent_to_team_at: new Date().toISOString() });
}

async function alertOwner(config, text) {
  const targets = config.ownerNumber ? [config.ownerNumber] : config.teamNumbers.slice(0, 1);
  for (const number of targets) {
    try {
      await wa.sendText(config, number, text);
    } catch (error) {
      if (wa.isOutsideWindow(error)) {
        await wa.sendTemplate(config, number, config.teamTemplate, [text.replace(/\n+/g, " | ").slice(0, 1000)]).catch(() => null);
      }
    }
  }
}

// ---------- Paiement en ligne confirmé (webhook SasPay) ----------

// Appelé par le webhook SasPay quand metadata.kind = "wa_order".
// Même rigueur que pour Saly Boutik : paiement SUCCESS + session de CETTE commande.
export async function handleSaspayWaOrder(sasConfig, { event, transactionId, meta, verify, getSession, dataAmount }) {
  const order = await store.getOrder(String(meta.wa_order_id || ""));
  if (!order) return;
  if (event === "transaction.success") {
    const verified = await verify(sasConfig, transactionId).catch(() => null);
    if (!verified || verified.status !== "SUCCESS") return;
    if (verified.currency && verified.currency !== "XOF") return;
    const session = order.saspay_session_id ? await getSession(sasConfig, order.saspay_session_id).catch(() => null) : null;
    if (!session || session.status !== "PAID" || session.transactionStatus !== "SUCCESS") return;
    if (session.transactionId && session.transactionId !== transactionId) return;
    const amount = Number.isFinite(verified.amount) && verified.amount > 0 ? verified.amount : Number(dataAmount);
    await markWaOrderPaid(order.id, amount);
    return;
  }
  if (event === "transaction.failed" || event === "transaction.cancelled") await markWaOrderFailed(order.id);
}

export async function markWaOrderPaid(orderId, amount) {
  const config = agentConfig();
  const order = await store.getOrder(orderId);
  if (!order || order.payment_status === "paid") return;
  if (Number.isFinite(amount) && amount > 0 && amount + 1 < Number(order.total)) {
    await store.updateOrder(order.id, { payment_status: "failed", notes: [order.notes, `Montant reçu ${amount} < total`].filter(Boolean).join(" | ") });
    return;
  }
  const paid = await store.updateOrder(order.id, { payment_status: "paid", paid_at: new Date().toISOString() });
  await sendToTeam(config, paid);
  const thanks = `✅ Paiement reçu, merci ! Votre commande ${paid.order_number} est transmise à l'équipe ${config.brandName}, nous vous appelons pour la livraison.`;
  const id = await wa.sendText(config, paid.wa_id, thanks).catch(() => null);
  await store.saveMessage({ wa_id: paid.wa_id, direction: "out", kind: "text", body: thanks, wa_message_id: id, processed: true });
}

export async function markWaOrderFailed(orderId) {
  const order = await store.getOrder(orderId);
  if (!order || order.payment_status === "paid") return;
  await store.updateOrder(order.id, { payment_status: "failed" });
}

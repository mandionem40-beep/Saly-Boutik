import { createFileRoute } from "@tanstack/react-router";
import { agentConfig } from "@/lib/wa-agent/config.server";
import { handleEvent } from "@/lib/wa-agent/agent.server";
import { parseEvolutionWebhook, parseWebhook, verifyMetaSignature } from "@/lib/wa-agent/whatsapp.server";

// Webhook WhatsApp de l'agent commercial (Bio Nora).
// GET  : vérification par Meta (hub.challenge).
// POST : messages reçus. On répond 200 tout de suite et on traite en arrière-plan,
//        sinon WhatsApp renvoie le message.

async function runInBackground(task) {
  try {
    const { waitUntil } = await import("@vercel/functions");
    waitUntil(task);
    return;
  } catch {
    // Hors Vercel : on attend simplement la fin du traitement.
  }
  await task;
}

export const Route = createFileRoute("/api/whatsapp/webhook")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const config = agentConfig();
        const url = new URL(request.url);
        const mode = url.searchParams.get("hub.mode");
        const token = url.searchParams.get("hub.verify_token");
        const challenge = url.searchParams.get("hub.challenge") || "";
        if (mode === "subscribe" && config.verifyToken && token === config.verifyToken) {
          return new Response(challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
        }
        return new Response("Forbidden", { status: 403 });
      },

      POST: async ({ request, context }) => {
        const config = agentConfig();
        const raw = await request.text();

        // Meta signe ses webhooks (secret de l'app). 360dialog : jeton dans l'URL.
        if (config.provider === "meta" && config.appSecret) {
          if (!verifyMetaSignature(raw, request.headers.get("x-hub-signature-256"), config.appSecret)) {
            return new Response("Invalid signature", { status: 401 });
          }
        } else {
          const token = new URL(request.url).searchParams.get("token");
          if (!config.verifyToken || token !== config.verifyToken) return new Response("Forbidden", { status: 403 });
        }

        let payload;
        try {
          payload = JSON.parse(raw);
        } catch {
          return new Response("Bad request", { status: 400 });
        }

        // Evolution API (direct ou relayé par n8n) ou format Meta/360dialog.
        const events = payload?.event && payload?.instance !== undefined ? parseEvolutionWebhook(payload) : parseWebhook(payload);
        if (!events.length) return new Response("OK", { status: 200 });

        const base44 = context?.getBase44 ? context.getBase44() : null;
        const work = Promise.all(
          events.map((event) =>
            handleEvent(event, base44).catch((error) => console.error("[wa-agent] événement :", error?.message || error))
          )
        );
        await runInBackground(work);
        return new Response("OK", { status: 200 });
      },
    },
  },
});

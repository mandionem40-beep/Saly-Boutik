import { createFileRoute } from "@tanstack/react-router";
import { handleWaveEvent } from "@/lib/wa-agent/agent.server";
import { verifyWaveSignature, waveConfig } from "@/lib/wa-agent/wave.server";

// Webhook Wave Business : paiements des liens envoyés par l'agent WhatsApp.
// À déclarer dans business.wave.com → Développeurs → Webhooks (événements checkout).
export const Route = createFileRoute("/api/wave/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const cfg = waveConfig();
        if (!cfg.webhookSecret) return new Response("Webhook Wave non configuré", { status: 503 });
        const raw = await request.text();
        if (!verifyWaveSignature(raw, request.headers.get("wave-signature"), cfg.webhookSecret)) {
          return new Response("Invalid signature", { status: 401 });
        }
        let event;
        try {
          event = JSON.parse(raw);
        } catch {
          return new Response("Bad request", { status: 400 });
        }
        try {
          await handleWaveEvent(event);
        } catch (error) {
          console.error("[wave] webhook :", error?.message || error);
          return new Response("Retry", { status: 500 });
        }
        return new Response("OK", { status: 200 });
      },
    },
  },
});

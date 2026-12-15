import { createFileRoute } from "@tanstack/react-router";
import { agentConfig, missingConfig } from "@/lib/wa-agent/config.server";
import { listPhoneNumbers, subscribeApp } from "@/lib/wa-agent/whatsapp.server";

// Vérification et branchement de l'agent WhatsApp (API Meta directe).
// Ouvrir /api/whatsapp/setup?token=<WA_VERIFY_TOKEN> : abonne l'app au compte
// WhatsApp Business et affiche l'état. Ne renvoie jamais de clé.
export const Route = createFileRoute("/api/whatsapp/setup")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const config = agentConfig();
        const token = new URL(request.url).searchParams.get("token");
        if (!config.verifyToken || token !== config.verifyToken) return new Response("Forbidden", { status: 403 });

        const report = {
          provider: config.provider,
          agent_active: config.enabled,
          missing_variables: missingConfig(config),
          optional: {
            voice_replies: Boolean(config.elevenKey && config.voiceId),
            webhook_signature: Boolean(config.appSecret),
            payment_email: Boolean(config.paymentEmail),
          },
        };

        if (config.provider === "meta" && config.token) {
          try {
            report.phone_numbers = (await listPhoneNumbers(config)).map((n) => ({
              id: n.id,
              number: n.display_phone_number,
              name: n.verified_name,
              status: n.status,
              platform: n.platform_type,
            }));
          } catch (error) {
            report.phone_numbers_error = error.message;
          }
          try {
            report.app_subscribed = Boolean((await subscribeApp(config))?.success);
          } catch (error) {
            report.app_subscribed = false;
            report.subscribe_error = error.message;
          }
        }

        return new Response(JSON.stringify(report, null, 2), { headers: { "Content-Type": "application/json; charset=utf-8" } });
      },
    },
  },
});

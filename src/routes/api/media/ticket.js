import { createFileRoute } from "@tanstack/react-router";
import { cloudinaryConfig, monthFolder, uploadTicket } from "@/lib/cloudinary.server";
import { withinLimit } from "@/lib/security.server";

// Ticket d'envoi Cloudinary (paramètres signés) pour un compte connecté.
// Sans Cloudinary configuré, le navigateur garde le stockage Supabase.
export const Route = createFileRoute("/api/media/ticket")({
  server: {
    handlers: {
      POST: async ({ context }) => {
        if (!withinLimit("upload-ticket", { limit: 60, windowMs: 60_000 })) {
          return Response.json({ error: "Trop de demandes" }, { status: 429 });
        }
        const base44 = context.getBase44();
        const user = await base44.auth.me().catch(() => null);
        if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
        const config = await cloudinaryConfig(base44).catch(() => null);
        if (!config?.enabled) return Response.json({ provider: "supabase" });
        const scope = user.role === "admin" ? "admin" : "comptes";
        return Response.json(uploadTicket(config, { folder: monthFolder(scope) }), {
          headers: { "cache-control": "no-store" },
        });
      },
    },
  },
});

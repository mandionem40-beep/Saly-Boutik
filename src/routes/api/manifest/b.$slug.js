import { createFileRoute } from "@tanstack/react-router";
import { cloudinaryIcon } from "@/lib/image-url";

const rows = (page) => (Array.isArray(page) ? page : page?.items || page?.data || []);
const HEX = /^#[0-9a-f]{6}$/i;

// Manifeste propre à chaque boutique : installée depuis sa page, la boutique
// devient une application à son nom et à son logo, qui s'ouvre directement sur
// sa page, en plein écran, sans barre de navigateur.
export const Route = createFileRoute("/api/manifest/b/$slug")({
  server: {
    handlers: {
      GET: async ({ params, context }) => {
        const slug = String(params.slug || "")
          .trim()
          .slice(0, 80);
        const base44 = context.getBase44();
        const page = await base44.asServiceRole.entities.Business.filter({ slug }, { limit: 1 }).catch(() => null);
        const b = rows(page)[0];
        if (!b || b.status !== "PUBLISHED" || b.page_status === "SUSPENDED") {
          return new Response("Not found", { status: 404 });
        }
        const name = String(b.name || "Ma boutique").trim();
        const theme = HEX.test(b.primary_color || "") ? b.primary_color : "#E5242A";
        const background = HEX.test(b.background_color || "") ? b.background_color : "#FFFFFF";
        const path = `/b/${encodeURIComponent(slug)}`;
        const logo = b.logo || "";
        const icons = cloudinaryIcon(logo, 192)
          ? [
              {
                src: cloudinaryIcon(logo, 192),
                sizes: "192x192",
                type: "image/png",
                purpose: "any",
              },
              {
                src: cloudinaryIcon(logo, 512),
                sizes: "512x512",
                type: "image/png",
                purpose: "any",
              },
              {
                src: cloudinaryIcon(logo, 512, { maskable: true }),
                sizes: "512x512",
                type: "image/png",
                purpose: "maskable",
              },
            ]
          : [
              {
                src: "/icons/icon-192.png?v=6",
                sizes: "192x192",
                type: "image/png",
                purpose: "any",
              },
              {
                src: "/icons/icon-512.png?v=6",
                sizes: "512x512",
                type: "image/png",
                purpose: "any",
              },
              {
                src: "/icons/icon-maskable-512.png?v=6",
                sizes: "512x512",
                type: "image/png",
                purpose: "maskable",
              },
            ];
        const manifest = {
          id: path,
          name,
          short_name: name.length > 14 ? name.slice(0, 14).trim() : name,
          description: String(b.description || `${name} — boutique en ligne`).slice(0, 200),
          start_url: `${path}?source=app`,
          scope: `${path}`,
          display: "standalone",
          display_override: ["standalone"],
          orientation: "portrait",
          background_color: background,
          theme_color: theme,
          lang: "fr",
          dir: "ltr",
          categories: ["shopping", "business"],
          prefer_related_applications: false,
          icons,
          shortcuts: [
            { name: "Catalogue", url: `${path}/catalogue?source=app` },
            { name: "Contact", url: `${path}/contact?source=app` },
          ],
        };
        return new Response(JSON.stringify(manifest), {
          headers: {
            "content-type": "application/manifest+json; charset=utf-8",
            "cache-control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
          },
        });
      },
    },
  },
});

import { HeadContent, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";
import { NotFound } from "@/components/NotFound";
import { Toaster } from "@/components/ui/sonner";
import { useEffect } from "react";
import { AuthProvider } from "@/lib/AuthContext";
import InstallPrompt from "@/components/site/InstallPrompt";
import InstallTracker from "@/components/site/InstallTracker";
import AuthResume from "@/components/auth/AuthResume";
import { setupServiceWorker } from "@/lib/pwa";
import OfflineBanner from "@/components/OfflineBanner";
import { BRAND } from "@/lib/brand";
import appCss from "@/index.css?url";

const INSTALL_CAPTURE =
  "window.__sbBIP=window.__sbBIP||null;" +
  "addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__sbBIP=e;dispatchEvent(new Event('sb:bip'));});" +
  "addEventListener('appinstalled',function(){window.__sbBIP=null;window.__sbInstalled=true;dispatchEvent(new Event('sb:installed'));});";

export const Route = createRootRoute({
  // Per-page <title>/meta come from each route's head(); this is the shared base.
  head: ({ matches }) => {
    // Page d'une boutique : elle s'installe comme sa propre application.
    const shopSlug = (matches || []).find((m) => String(m.routeId || "").startsWith("/b/"))?.params?.slug;
    const manifest = shopSlug ? `/api/manifest/b/${encodeURIComponent(shopSlug)}` : "/manifest.webmanifest";
    return {
      // Capture immédiate de la proposition d'installation de Chrome (Android) :
      // sans elle, le bouton « Installer » ne pouvait proposer qu'un raccourci.
      scripts: [{ children: INSTALL_CAPTURE }],
      meta: [
        { charSet: "utf-8" },
        {
          name: "viewport",
          content: "width=device-width, initial-scale=1",
        },
        { title: "Saly Boutik — Ta boutique en une page." },
        {
          name: "description",
          content:
            "Crée facilement ta boutique en ligne. Présente tes produits, tes prix, tes contacts et tes réseaux sociaux dans une seule page, partageable par lien et QR code.",
        },
        { name: "theme-color", content: "#E5242A" },
        { property: "og:site_name", content: "Saly Boutik" },
        { property: "og:type", content: "website" },
        {
          property: "og:title",
          content: "Saly Boutik — Ta boutique en une page.",
        },
        {
          property: "og:description",
          content:
            "Ta boutique en une page. Produits, prix, contacts et réseaux sociaux réunis sur un seul lien, avec ton QR code.",
        },
        { property: "og:image", content: BRAND.ogImage },
        { property: "og:image:secure_url", content: BRAND.ogImage },
        { property: "og:image:type", content: "image/jpeg" },
        { property: "og:image:width", content: "800" },
        { property: "og:image:height", content: "800" },
        {
          property: "og:image:alt",
          content: "Saly Boutik — Ta boutique en une page.",
        },
        { name: "twitter:card", content: "summary" },
        { name: "twitter:image", content: BRAND.ogImage },
        { name: "apple-mobile-web-app-capable", content: "yes" },
        ...(shopSlug ? [] : [{ name: "apple-mobile-web-app-title", content: "Saly Boutik" }]),
        { name: "apple-mobile-web-app-status-bar-style", content: "default" },
        { name: "mobile-web-app-capable", content: "yes" },
        { name: "application-name", content: "Saly Boutik" },
        { name: "format-detection", content: "telephone=no" },
      ],
      links: [
        { rel: "stylesheet", href: appCss },
        { rel: "manifest", href: manifest },
        {
          rel: "icon",
          type: "image/png",
          sizes: "192x192",
          href: "/icons/icon-192.png?v=6",
        },
        {
          rel: "icon",
          type: "image/png",
          sizes: "32x32",
          href: "/icons/favicon-32.png?v=6",
        },
        ...(shopSlug
          ? []
          : [
              {
                rel: "apple-touch-icon",
                sizes: "180x180",
                href: "/icons/apple-touch-icon.png?v=6",
              },
            ]),
        { rel: "preconnect", href: "https://fonts.googleapis.com" },
        {
          rel: "preconnect",
          href: "https://fonts.gstatic.com",
          crossOrigin: "anonymous",
        },
        {
          rel: "stylesheet",
          href: "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Inter:wght@400;500;600&display=swap",
        },
      ],
    };
  },
  errorComponent: DefaultCatchBoundary,
  notFoundComponent: () => <NotFound />,
  shellComponent: RootDocument,
  component: RootComponent,
});

function RootComponent() {
  // Application installable : un seul service worker pour tout le site.
  useEffect(() => {
    setupServiceWorker();
  }, []);

  return (
    <AuthProvider>
      <OfflineBanner />
      <Outlet />
      <InstallTracker />
      <AuthResume />
      <InstallPrompt />
      <Toaster />
    </AuthProvider>
  );
}

// The document. There is no index.html: the server renders <html> from here.
function RootDocument({ children }) {
  return (
    <html lang="fr">
      <head>
        <HeadContent />
      </head>
      <body data-react-root="true">
        {children}
        <Scripts />
      </body>
    </html>
  );
}

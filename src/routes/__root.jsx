import { HeadContent, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";
import { NotFound } from "@/components/NotFound";
import { Toaster } from "@/components/ui/sonner";
import { useEffect } from "react";
import { AuthProvider } from "@/lib/AuthContext";
import InstallPrompt from "@/components/site/InstallPrompt";
import InstallTracker from "@/components/site/InstallTracker";
import { setupServiceWorker } from "@/lib/pwa";
import OfflineBanner from "@/components/OfflineBanner";
import { BRAND } from "@/lib/brand";
import appCss from "@/index.css?url";

export const Route = createRootRoute({
  // Per-page <title>/meta come from each route's head(); this is the shared base.
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Saly Boutik — Ta boutique en une page." },
      {
        name: "description",
        content:
          "Crée facilement ta boutique en ligne. Présente tes produits, tes prix, tes contacts et tes réseaux sociaux dans une seule page, partageable par lien et QR code.",
      },
      { name: "theme-color", content: "#E5242A" },
      { property: "og:site_name", content: "Saly Boutik" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Saly Boutik — Ta boutique en une page." },
      {
        property: "og:description",
        content:
          "Ta boutique en une page. Produits, prix, contacts et réseaux sociaux réunis sur un seul lien, avec ton QR code.",
      },
      { property: "og:image", content: BRAND.cover },
      { property: "og:image:alt", content: "Saly Boutik — Ta boutique en une page." },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: BRAND.cover },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "Saly Boutik" },
      { name: "apple-mobile-web-app-status-bar-style", content: "default" },
      { name: "mobile-web-app-capable", content: "yes" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "icon", type: "image/png", sizes: "192x192", href: BRAND.icon192 },
      { rel: "apple-touch-icon", href: BRAND.icon192 },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Inter:wght@400;500;600&display=swap",
      },
    ],
  }),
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

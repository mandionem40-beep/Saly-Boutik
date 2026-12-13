import AuthReturn from "@/components/auth/AuthReturn";
import { useEffect } from "react";
import { createFileRoute, useLocation, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/AuthContext";
import Hero from "@/components/landing/Hero";
import Problem from "@/components/landing/Problem";
import Solution from "@/components/landing/Solution";
import Demo from "@/components/landing/Demo";
import HowItWorks from "@/components/landing/HowItWorks";
import Features from "@/components/landing/Features";
import Offers from "@/components/landing/Offers";
import ForWho from "@/components/landing/ForWho";
import MobileSection from "@/components/landing/MobileSection";
import Faq from "@/components/landing/Faq";
import CtaBand from "@/components/landing/CtaBand";
import { getPublicBusiness, getPublicHome } from "@/lib/server-fns";
import { BRAND } from "@/lib/brand";

export const Route = createFileRoute("/_site/")({
  headers: () => ({ "cache-control": "public, max-age=0, s-maxage=60, stale-while-revalidate=600" }),
  loader: async () => {
    const [home, tech, resto] = await Promise.all([
      getPublicHome().catch(() => ({ offers: [] })),
      getPublicBusiness({ data: { slug: "tech-store-dakar" } }).catch(() => null),
      getPublicBusiness({ data: { slug: "saveurs-du-terroir" } }).catch(() => null),
    ]);
    return {
      offers: home?.offers || [],
      settings: home?.settings || null,
      demo: tech,
      demos: { tech, resto },
    };
  },
  head: () => ({
    meta: [
      { title: "Saly Boutik — Crée ta boutique en ligne simplement" },
      {
        name: "description",
        content:
          "Crée ta boutique digitale avec Saly Boutik. Présente tes produits, partage ton catalogue par lien ou QR code et reçois les commandes de tes clients sur WhatsApp.",
      },
      { property: "og:title", content: "Saly Boutik — Crée ta boutique en ligne simplement" },
      {
        property: "og:description",
        content: "Présente tes produits, partage ton catalogue par lien ou QR code et reçois les commandes de tes clients sur WhatsApp.",
      },
      { property: "og:image", content: BRAND.ogImage },
      { property: "og:image:secure_url", content: BRAND.ogImage },
      { property: "og:image:type", content: "image/jpeg" },
      { property: "og:image:width", content: "800" },
      { property: "og:image:height", content: "800" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:image", content: BRAND.ogImage },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { offers, demo, demos } = Route.useLoaderData();
  const { user, isAuthenticated, isLoadingAuth } = useAuth();
  const navigate = useNavigate();
  // Retour de Google sur l'accueil (adresse de retour refusée par Supabase) :
  // écran de connexion immédiat, l'accueil n'apparaît jamais.
  const search = useLocation({ select: (l) => l.search || {} });
  const oauthReturn = Boolean(search?.code || search?.error_description);

  // Un utilisateur connecté retrouve son espace, pas la page publique, sauf
  // s'il demande explicitement à voir le site (« Voir le site public »).
  useEffect(() => {
    if (oauthReturn || isLoadingAuth || !isAuthenticated) return;
    if (new URLSearchParams(window.location.search).get("vue") === "public") return;
    navigate({ to: user?.role === "admin" ? "/admin" : "/espace", replace: true });
  }, [isAuthenticated, isLoadingAuth, user, navigate, oauthReturn]);

  if (oauthReturn) return <AuthReturn />;

  return (
    <>
      <Hero demo={demo} />
      <Problem />
      <Solution />
      <Demo demos={demos} />
      <HowItWorks />
      <Features />
      <Offers offers={offers} />
      <ForWho />
      <MobileSection />
      <Faq offers={offers} />
      <CtaBand />
    </>
  );
}

import { BarChart3, CreditCard, Home, LayoutGrid, Package, Rocket, Settings, Share2, Star, Store, Tag, Zap } from "lucide-react";

// Toutes les pages de l'espace commerçant.
// `short` est le libellé compact utilisé dans la barre de navigation mobile.
export const MERCHANT_NAV = [
  { to: "/espace", label: "Accueil", short: "Accueil", icon: Home },
  { to: "/espace/produits", label: "Mes produits", short: "Produits", icon: Package },
  { to: "/espace/categories", label: "Catégories", short: "Catégories", icon: LayoutGrid },
  { to: "/espace/mes-stories", label: "Stories", short: "Stories", icon: Zap },
  { to: "/espace/promotions", label: "Promotions", short: "Promos", icon: Tag },
  { to: "/espace/avis", label: "Avis clients", short: "Avis", icon: Star },
  { to: "/espace/statistiques", label: "Statistiques", short: "Stats", icon: BarChart3 },
  { to: "/espace/partager", label: "Partager", short: "Partager", icon: Share2 },
  { to: "/espace/ma-page", label: "Ma page", short: "Ma page", icon: Store },
  { to: "/espace/publier", label: "Publier", short: "Publier", icon: Rocket },
  { to: "/espace/forfaits", label: "Mon forfait", short: "Forfait", icon: CreditCard },
  { to: "/espace/parametres", label: "Paramètres", short: "Réglages", icon: Settings },
];

// Ces 5 boutons restent dans le menu ; les autres deviennent des raccourcis
// sur la page d'accueil de l'espace.
const ESSENTIAL_PATHS = ["/espace", "/espace/produits", "/espace/statistiques", "/espace/ma-page", "/espace/parametres"];

export const MERCHANT_ESSENTIALS = MERCHANT_NAV.filter((item) => ESSENTIAL_PATHS.includes(item.to));

export const MERCHANT_SHORTCUTS = MERCHANT_NAV.filter((item) => !ESSENTIAL_PATHS.includes(item.to));

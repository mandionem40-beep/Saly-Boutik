import { Plus } from "lucide-react";
import Reveal from "@/components/landing/Reveal";
import AnimatedHeading from "@/components/landing/AnimatedHeading";
import { landingPlans } from "@/lib/landing-plans";
import { formatFcfa } from "@/lib/format";

const BASE_FAQ = [
  {
    q: "Qu'est-ce que Saly Boutik ?",
    a: "Saly Boutik est une plateforme par abonnement : tu choisis un forfait, tu crées ta boutique digitale et tu la partages par lien ou QR code. Produits, photos, prix, contacts, réseaux sociaux, panier et commandes WhatsApp sont inclus.",
  },
  {
    q: "Comment créer ma boutique ?",
    a: "Crée ton compte, puis suis le parcours en étapes : nom et activité, logo et couverture, couleurs, contacts, réseaux sociaux et produits. Tu choisis ensuite ton forfait pour publier ta boutique.",
  },
  {
    q: "Puis-je changer de forfait plus tard ?",
    a: "Oui, à tout moment depuis ton espace commerçant. Les nouvelles limites s'appliquent dès l'activation et tes produits, photos et catégories sont conservés.",
  },
  {
    q: "Ai-je besoin d'un site internet ?",
    a: "Non. Ta boutique est accessible par un lien fourni par Saly Boutik. Aucun nom de domaine à acheter, aucun site à construire.",
  },
  {
    q: "Ai-je besoin d'un ordinateur ?",
    a: "Non. Tout se fait depuis ton téléphone : création, produits, photos, contacts et partage.",
  },
  {
    q: "Puis-je commencer gratuitement ?",
    a: "Oui. Le forfait Gratuit publie ta boutique immédiatement, sans paiement : 4 produits, 2 photos par produit, panier et commandes WhatsApp pendant 30 jours.",
  },
  {
    q: "Comment mes clients commandent-ils ?",
    a: "Ils parcourent ton catalogue, choisissent la quantité et envoient leur commande sur WhatsApp. Aucun paiement en ligne n'est demandé sur ta boutique : tu confirmes la disponibilité et les modalités directement avec ton client.",
  },
  {
    q: "Comment partager ma boutique ?",
    a: "Avec son lien, sur WhatsApp, Facebook, TikTok, Instagram ou par SMS, et avec son QR code à faire scanner en boutique.",
  },
  {
    q: "Comment fonctionne le QR code ?",
    a: "Le QR code de ta boutique ouvre directement ta page lorsqu'il est scanné avec un téléphone. Tu peux l'imprimer et le coller sur ton comptoir, tes emballages ou tes supports.",
  },
  {
    q: "Puis-je modifier ma boutique après sa création ?",
    a: "Oui, à tout moment depuis ton espace commerçant : produits, prix, photos, informations et contacts.",
  },
  {
    q: "Puis-je changer les couleurs de ma boutique ?",
    a: "Oui. Saly Boutik te propose des palettes harmonieuses à partir de ton logo et de ta couverture, et tu peux ajuster les couleurs de ta page.",
  },
  {
    q: "Quels forfaits permettent les catégories ?",
    a: "Les catégories de produits sont disponibles à partir du forfait Starter. Le forfait gratuit utilise un catalogue simple.",
  },
  {
    q: "Quels forfaits permettent les promotions ?",
    a: "Les badges Promo et les prix promotionnels sont disponibles à partir du forfait Starter. Le forfait gratuit ne les inclut pas.",
  },
];

// Réponses sur les forfaits calculées depuis la configuration réelle
// (Admin → Offres) : prix, abonnement et limites restent toujours exacts.
function pricingFaq(offers) {
  const plans = landingPlans(offers);
  const paid = plans.filter((p) => p.price > 0);
  const free = plans[0];
  const monthly = paid[0]?.monthly || 0;
  const list = (fn) => paid.map(fn).join(", ");
  return [
    {
      q: "Quels sont les forfaits ?",
      a: `Gratuit : ${free.limits.products} produits et ${free.limits.gallery} photos par produit, 30 jours offerts. ${paid
        .map((p) => `${p.name} : ${formatFcfa(p.price)}, ${p.limits.products} produits et ${p.limits.gallery} photos par produit`)
        .join(". ")}. Les statistiques sont incluses dans le forfait ${paid[paid.length - 1]?.name || "Premium"}.`,
    },
    {
      q: "Comment fonctionne l'abonnement ?",
      a: `Tu paies d'abord le forfait choisi (${list((p) => `${p.name} ${formatFcfa(p.price)}`)}), qui couvre 31 jours. Ensuite, l'abonnement est de ${formatFcfa(monthly)} par mois. Un décompte dans ton espace (Paramètres) t'indique la date du prochain renouvellement et te prévient avant l'échéance.`,
    },
    {
      q: "Que se passe-t-il si je ne renouvelle pas ?",
      a: "Ta boutique est mise hors ligne et ton espace est bloqué jusqu'au paiement du renouvellement. Rien n'est supprimé : produits, photos et réglages reviennent dès le paiement.",
    },
    {
      q: "Que se passe-t-il à la fin des 30 jours offerts ?",
      a: "Ta boutique est mise hors ligne. Tes contenus sont conservés : choisis un forfait pour la remettre en ligne.",
    },
    {
      q: "Comment payer mon abonnement ?",
      a: "Le paiement se fait en ligne depuis ton espace commerçant, avec Wave, Orange Money ou carte bancaire. Ton forfait s'active dès la confirmation du paiement.",
    },
    {
      q: "Combien de produits et de photos puis-je ajouter ?",
      a: `Gratuit : ${free.limits.products} produits, ${free.limits.gallery} photos par produit. ${paid
        .map((p) => `${p.name} : ${p.limits.products} produits, ${p.limits.gallery} photos`)
        .join(". ")}.`,
    },
  ];
}

export default function Faq({ offers = [] }) {
  const FAQ = [...BASE_FAQ.slice(0, 2), ...pricingFaq(offers), ...BASE_FAQ.slice(2)];
  return (
    <section className="mx-auto max-w-3xl px-5 py-20" id="faq">
      <Reveal>
        <span className="inline-flex items-center rounded-full bg-[#FDECEC] px-3 py-1.5 text-[11.5px] font-bold uppercase tracking-wider text-[#E5242A]">
          Questions fréquentes
        </span>
        <h2 className="mt-4 font-display text-[clamp(1.7rem,3.4vw,2.6rem)] font-extrabold leading-[1.1] text-[#111]">
          <AnimatedHeading lines={["Tout ce que tu veux savoir."]} />
        </h2>
      </Reveal>

      <div className="mt-8 space-y-2.5">
        {FAQ.map((item, i) => (
          <Reveal key={item.q} delay={i * 30}>
            <details name="faq" className="faq-item surface-card group rounded-3xl">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 text-[14px] font-bold text-[#111] [&::-webkit-details-marker]:hidden">
                {item.q}
                <span className="btn-glass grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#E5E7EB] transition duration-300 group-open:rotate-45 group-open:text-[#E5242A]">
                  <Plus className="h-4 w-4" />
                </span>
              </summary>
              <p className="px-5 pb-5 pr-14 text-[13.5px] leading-relaxed text-[#555]">{item.a}</p>
            </details>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

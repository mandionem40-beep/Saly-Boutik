import { ChevronDown } from "lucide-react";
import Reveal from "@/components/landing/Reveal";
import AnimatedHeading from "@/components/landing/AnimatedHeading";

const FAQ = [
  {
    q: "Qu'est-ce que Saly Boutik ?",
    a: "Saly Boutik est une plateforme par abonnement : tu choisis un forfait, tu crées ta boutique digitale et tu la partages par lien ou QR code. Produits, photos, prix, contacts, réseaux sociaux, panier et commandes WhatsApp sont inclus.",
  },
  {
    q: "Comment créer ma boutique ?",
    a: "Crée ton compte, puis suis le parcours en étapes : nom et activité, logo et couverture, couleurs, contacts, réseaux sociaux et produits. Tu choisis ensuite ton forfait pour publier ta boutique.",
  },
  {
    q: "Quels sont les forfaits ?",
    a: "Gratuit : 4 produits et 5 photos par produit, 30 jours offerts. Starter : 20 produits et 8 photos. Business : 60 produits et 10 photos. Premium : 200 produits et 15 photos. Les catégories et les badges Promo sont inclus à partir de Starter.",
  },
  {
    q: "Comment payer mon abonnement ?",
    a: "Le paiement se fait en ligne depuis ton espace commerçant, avec Wave, Orange Money ou carte bancaire. Ton forfait s'active dès la confirmation du paiement.",
  },
  {
    q: "Que se passe-t-il à la fin des 30 jours offerts ?",
    a: "Ta boutique et tes contenus restent conservés. Pour continuer à la publier, tu choisis un forfait payant depuis ton espace : rien n'est supprimé, tu retrouves tout dès l'activation.",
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
    a: "Oui. Le forfait Gratuit publie ta boutique immédiatement, sans paiement : 4 produits, 5 photos par produit, panier, commandes WhatsApp et statistiques pendant 30 jours.",
  },
  {
    q: "Combien de produits puis-je ajouter ?",
    a: "4 produits avec le forfait Gratuit, 20 en Starter, 60 en Business et 200 en Premium.",
  },
  {
    q: "Combien de photos puis-je ajouter par produit ?",
    a: "5 photos avec le forfait Gratuit, 8 en Starter, 10 en Business et 15 en Premium.",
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

export default function Faq() {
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

      <div className="mt-8 space-y-2">
        {FAQ.map((item, i) => (
          <Reveal key={item.q} delay={i * 30}>
            <details className="group rounded-xl border border-[#F0F1F3] bg-white px-4 py-3">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[13.5px] font-bold text-[#111]">
                {item.q}
                <ChevronDown className="h-4 w-4 shrink-0 text-[#8A8F98] transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-2 text-[13px] leading-relaxed text-[#555]">{item.a}</p>
            </details>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

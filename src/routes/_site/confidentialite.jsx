import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_site/confidentialite")({
  head: () => ({ meta: [{ title: "Politique de confidentialité — Saly Boutik" }] }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-16">
      <h1 className="font-display text-3xl font-extrabold text-[#111]">Politique de confidentialité</h1>
      <div className="mt-6 space-y-5 text-sm leading-relaxed text-muted-foreground">
        <section>
          <h2 className="font-display text-base font-bold text-[#111]">Données collectées</h2>
          <p className="mt-1">
            Lors d'une commande, nous enregistrons votre prénom, votre nom, votre numéro de téléphone, l'offre choisie,
            le montant et les références de paiement transmises. Ces données servent uniquement à traiter votre commande
            et à configurer votre page commerciale.
          </p>
        </section>
        <section>
          <h2 className="font-display text-base font-bold text-[#111]">Statistiques</h2>
          <p className="mt-1">
            Les pages commerciales comptabilisent des événements agrégés : scans de QR Code, visites et clics sur les
            boutons. Nous ne cherchons pas à identifier les visiteurs et nous ne stockons ni adresse IP ni profil
            individuel.
          </p>
        </section>
        <section>
          <h2 className="font-display text-base font-bold text-[#111]">Conservation et accès</h2>
          <p className="mt-1">
            Les données de commande sont conservées le temps nécessaire au suivi commercial et après-vente. Seule
            l'équipe Saly Boutik autorisée peut consulter les fiches clients et les commandes.
          </p>
        </section>
        <section>
          <h2 className="font-display text-base font-bold text-[#111]">Vos droits</h2>
          <p className="mt-1">
            Vous pouvez demander la consultation, la correction ou la suppression de vos données en contactant Saly Boutik
            via les coordonnées publiées sur le site.
          </p>
        </section>
      </div>
    </div>
  );
}

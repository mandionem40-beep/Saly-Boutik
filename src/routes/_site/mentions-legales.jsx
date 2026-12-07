import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_site/mentions-legales")({
  head: () => ({ meta: [{ title: "Mentions légales — Saly Boutik" }] }),
  component: LegalPage,
});

function LegalPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-16">
      <h1 className="font-display text-3xl font-extrabold text-[#111]">Mentions légales</h1>
      <div className="mt-6 space-y-5 text-sm leading-relaxed text-muted-foreground">
        <section>
          <h2 className="font-display text-base font-bold text-[#111]">Éditeur du service</h2>
          <p className="mt-1">
            Saly Boutik est un service de page commerciale et de QR Code dynamique destiné aux commerçants. Les coordonnées
            officielles de l'éditeur (téléphone, WhatsApp, email, adresse) sont publiées dans le pied de page du site et
            peuvent être mises à jour à tout moment.
          </p>
        </section>
        <section>
          <h2 className="font-display text-base font-bold text-[#111]">Objet du service</h2>
          <p className="mt-1">
            Saly Boutik fournit une page publique regroupant les liens de contact d'un commerce, un QR Code dynamique
            pointant vers cette page, ainsi que des supports d'impression. Les contenus publiés relèvent de la
            responsabilité du commerçant.
          </p>
        </section>
        <section>
          <h2 className="font-display text-base font-bold text-[#111]">Commandes et paiement</h2>
          <p className="mt-1">
            Les commandes sont enregistrées avec un numéro unique. Le paiement s'effectue en ligne via PayTech (Wave,
            Orange Money, Free Money et autres moyens disponibles). Une commande n'est considérée comme réglée qu'après
            vérification de la transaction par notre serveur auprès de PayTech.
          </p>
        </section>
        <section>
          <h2 className="font-display text-base font-bold text-[#111]">Propriété intellectuelle</h2>
          <p className="mt-1">La marque Saly Boutik, son logo et ses éléments graphiques ne peuvent être reproduits sans autorisation.</p>
        </section>
      </div>
    </div>
  );
}

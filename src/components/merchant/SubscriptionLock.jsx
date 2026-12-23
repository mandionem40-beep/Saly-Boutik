import { Link } from "@tanstack/react-router";
import { AlertTriangle, Clock, Lock, Rocket } from "lucide-react";

const STATES = {
  suspended: {
    icon: Lock,
    title: "Ta boutique est suspendue",
    message: "Contacte Saly Boutik pour la réactiver. Tes produits, photos et statistiques sont conservés.",
    cta: "Contacter Saly Boutik",
  },
  no_plan: {
    icon: Rocket,
    title: "Ta boutique n'est pas encore en ligne",
    message: "Publie-la gratuitement en un clic, sans paiement.",
    cta: "Publier ma boutique",
  },
  pending: {
    icon: Clock,
    title: "Paiement en cours de validation",
    message: "Dès que ton paiement est confirmé, ta boutique se débloque automatiquement.",
    cta: "Suivre mon paiement",
  },
  unpaid: {
    icon: AlertTriangle,
    title: "Paiement non validé",
    message: "Ton dernier paiement n'a pas abouti. Réessaie pour débloquer ta boutique.",
    cta: "Réessayer le paiement",
  },
  expired: {
    icon: Lock,
    title: "Ton abonnement a expiré",
    message: "Ta boutique est hors ligne. Paie le renouvellement pour la remettre en ligne : tout est conservé.",
    cta: "Payer le renouvellement",
  },
  free_ended: {
    icon: Lock,
    title: "Ta période gratuite est terminée",
    message: "Ta boutique est hors ligne. Choisis un forfait pour la remettre en ligne : tout est conservé.",
    cta: "Choisir un forfait",
  },
  offline: {
    icon: Rocket,
    title: "Ta page n'est pas encore en ligne",
    message: "Publie ta page pour la rendre visible et partageable.",
    cta: "Publier ma page",
  },
};

/** Verrou d'abonnement : bandeau persistant ou écran de blocage complet. */
export default function SubscriptionLock({ subscription, variant = "banner" }) {
  const locked = subscription?.locked === true;
  const config = (locked && STATES[subscription?.reason]) || (locked ? STATES.no_plan : STATES.offline);
  const Icon = config.icon;
  const plan = subscription?.plan_name;

  if (variant === "page") {
    return (
      <div className="rounded-2xl border border-[#E5E7EB] bg-white px-5 py-10 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FDECEC] text-[#E5242A]">
          <Icon className="h-6 w-6" />
        </span>
        <h2 className="mt-4 font-display text-[17px] font-extrabold text-[#111]">{config.title}</h2>
        <p className="mx-auto mt-2 max-w-sm text-[12.5px] leading-relaxed text-muted-foreground">{config.message}</p>
        {plan && (
          <p className="mt-3 inline-block rounded-full bg-[#F1F2F4] px-3 py-1 text-[11px] font-semibold text-[#111]">
            Forfait {plan}
          </p>
        )}
        <div className="mt-5 flex flex-col items-center gap-2">
          <Link
            to="/espace/publier"
            className="btn-brand inline-flex min-h-11 items-center justify-center rounded-full px-5 text-[13px] font-bold text-white"
          >
            {config.cta}
          </Link>
          <Link
            to="/espace"
            className="btn-glass inline-flex min-h-10 items-center justify-center rounded-full border border-[#E5E7EB] px-4 text-[12.5px] font-semibold text-[#111]"
          >
            Retour à mon espace
          </Link>
        </div>
      </div>
    );
  }

  return (
    <Link to="/espace/publier" className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-3.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F59E0B] text-white">
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-[13px] font-extrabold text-[#111]">{config.title}</span>
        <span className="block text-[11px] leading-snug text-[#7C5A08]">{config.message}</span>
      </span>
      <span className="ml-auto shrink-0 rounded-lg bg-[#E5242A] px-3 py-2 text-[11.5px] font-bold text-white">{config.cta}</span>
    </Link>
  );
}

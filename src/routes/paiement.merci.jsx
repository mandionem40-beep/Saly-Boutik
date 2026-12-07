import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Clock, Loader2, RefreshCw } from "lucide-react";
import Logo from "@/components/site/Logo";
import { WhatsAppIcon } from "@/components/public/PlatformIcon";
import { getOrderPaymentState } from "@/lib/paytech-fns";
import { formatDate, formatFcfa, statusInfo, waLink } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/paiement/merci")({
  validateSearch: (search) => ({
    commande: typeof search.commande === "string" ? search.commande : undefined,
  }),
  loaderDeps: ({ search }) => ({ commande: search.commande }),
  loader: async ({ deps }) => (deps.commande ? await getOrderPaymentState({ data: { orderNumber: deps.commande } }) : null),
  head: () => ({
    meta: [
      { title: "Retour de paiement — Saly Boutik" },
      { name: "description", content: "Suivi de la confirmation de votre paiement Saly Boutik." },
    ],
  }),
  component: ThankYouPage,
});

function ThankYouPage() {
  const initial = Route.useLoaderData();
  const [state, setState] = useState(initial);
  const [checking, setChecking] = useState(false);
  const [checkedAt, setCheckedAt] = useState(null);

  const pending = state?.paymentStatus === "PENDING" || state?.paymentStatus === "UNPAID";

  useEffect(() => {
    setState(initial);
  }, [initial]);

  const check = async () => {
    if (!initial?.orderNumber) return;
    setChecking(true);
    try {
      const next = await getOrderPaymentState({ data: { orderNumber: initial.orderNumber } });
      if (next) setState(next);
      setCheckedAt(new Date().toISOString());
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    if (!pending || !initial?.orderNumber || state?.paymentsReady === false) return undefined;
    const timer = setInterval(check, 6000);
    return () => clearInterval(timer);
  }, [pending, initial?.orderNumber, state?.paymentsReady]);

  if (!initial?.orderNumber) {
    return (
      <Shell>
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 text-center sm:p-8">
          <h1 className="font-display text-xl font-extrabold text-[#111]">Aucune commande à afficher</h1>
          <p className="mt-2 text-sm text-muted-foreground">Ouvrez votre commande depuis l'e-mail ou le message de confirmation.</p>
          <Link to="/creer" className="mt-5 inline-flex min-h-11 items-center justify-center rounded-lg bg-[#E5242A] px-5 text-sm font-semibold text-white">
            Créer ma vitrine
          </Link>
        </div>
      </Shell>
    );
  }

  const paid = state?.paymentStatus === "CONFIRMED";
  const failed = state?.paymentStatus === "REJECTED" || state?.paymentStatus === "CANCELLED";
  const status = statusInfo(state?.status);
  const tone = paid ? "bg-[#DCFCE7] text-[#166534]" : failed ? "bg-[#FEE2E2] text-[#991B1B]" : "bg-[#FEF3C7] text-[#92400E]";

  return (
    <Shell>
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-full", tone)}>
            {paid ? <CheckCircle2 className="h-6 w-6" /> : <Clock className="h-6 w-6" />}
          </span>
          <div>
            <h1 className="font-display text-xl font-extrabold leading-snug text-[#111] sm:text-2xl">
              {paid
                ? "Paiement confirmé ! Votre commande Saly Boutik a bien été enregistrée."
                : failed
                  ? "Le paiement a été annulé ou n'a pas été finalisé."
                  : "Votre demande de paiement a été reçue."}
            </h1>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {paid
                ? "Notre équipe prendra en charge la configuration de votre vitrine commerciale."
                : failed
                  ? "Votre commande peut être reprise si elle est toujours disponible."
                  : "Nous vérifions votre transaction. Cette page se met à jour automatiquement."}
            </p>
          </div>
        </div>

        <dl className="mt-6 grid gap-3 sm:grid-cols-2">
          <Info label="Référence de commande" value={state.orderNumber} />
          <Info label="Offre" value={state.offerName || "—"} />
          <Info label="Montant" value={formatFcfa(state.amount)} />
          <div className="rounded-xl border border-[#E5E7EB] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Statut</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <span className={cn("inline-flex rounded-full px-2.5 py-1 text-xs font-semibold", status.tone)}>{status.label}</span>
              <span className={cn("inline-flex rounded-full px-2.5 py-1 text-xs font-semibold", tone)}>
                {paid ? "Paiement confirmé" : failed ? "Paiement non abouti" : "Paiement en cours de vérification"}
              </span>
            </div>
          </div>
        </dl>

        {!paid && (
          <div className="mt-5 rounded-xl bg-[#F8F9FA] p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-[#111]">
              <Clock className="h-4 w-4 text-[#E5242A]" />
              {failed
                ? "Vous pouvez relancer le paiement à tout moment."
                : state.paymentsReady === false
                  ? "Le paiement en ligne est en cours d'activation. Votre commande est enregistrée : notre équipe vous contacte pour le règlement."
                  : "Votre paiement est en cours de vérification. Veuillez patienter, nous mettrons à jour le statut dès confirmation."}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={check}
                disabled={checking}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#E5242A] px-4 text-sm font-semibold text-white disabled:opacity-60"
              >
                {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                Vérifier mon paiement
              </button>
              <Link
                to="/espace"
                className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white px-4 text-sm font-semibold text-[#111]"
              >
                Mon espace
              </Link>
            </div>
            {checkedAt && <p className="mt-2 text-[11px] text-muted-foreground">Dernière vérification : {formatDate(checkedAt, true)}</p>}
          </div>
        )}

        {paid && (
          <div className="mt-5 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4">
            <p className="text-sm font-semibold text-[#166534]">Prochaines étapes</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-[13px] leading-relaxed text-[#166534]/90">
              <li>Nous vous appelons pour recueillir les informations de votre commerce.</li>
              <li>Nous préparons votre vitrine commerciale et votre QR Code.</li>
              <li>Nous vous livrons et collons votre autocollant en boutique.</li>
            </ol>
          </div>
        )}

        {state.whatsapp && (
          <a
            href={waLink(state.whatsapp, `Bonjour Saly Boutik, je reviens vers vous au sujet de ma commande ${state.orderNumber}.`)}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#111] px-5 text-sm font-semibold text-[#111] hover:bg-[#111] hover:text-white"
          >
            <WhatsAppIcon className="h-4 w-4" />
            Contacter Saly Boutik sur WhatsApp
          </a>
        )}

        <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
          Le statut « payé » est affiché uniquement après vérification de la transaction par notre serveur auprès du
          prestataire de paiement.
        </p>
      </div>
    </Shell>
  );
}

function Info({ label, value }) {
  return (
    <div className="rounded-xl border border-[#E5E7EB] p-4">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-base font-extrabold text-[#111]">{value}</p>
    </div>
  );
}

function Shell({ children }) {
  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      <header className="border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4">
          <Logo />
          <Link to="/" className="text-sm font-medium text-muted-foreground hover:text-[#111]">
            Retour au site
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-8 sm:py-12">{children}</main>
    </div>
  );
}

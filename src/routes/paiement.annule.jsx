import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, CreditCard, Loader2, XCircle } from "lucide-react";
import Logo from "@/components/site/Logo";
import { getOrderPaymentState, startPaytechPayment } from "@/lib/paytech-fns";
import { formatFcfa } from "@/lib/format";

export const Route = createFileRoute("/paiement/annule")({
  validateSearch: (search) => ({
    commande: typeof search.commande === "string" ? search.commande : undefined,
  }),
  loaderDeps: ({ search }) => ({ commande: search.commande }),
  loader: async ({ deps }) => (deps.commande ? await getOrderPaymentState({ data: { orderNumber: deps.commande } }) : null),
  head: () => ({
    meta: [
      { title: "Paiement annulé — Saly Boutik" },
      { name: "description", content: "Votre paiement Saly Boutik n'a pas été finalisé. Vous pouvez le reprendre." },
    ],
  }),
  component: CancelledPage,
});

function CancelledPage() {
  const order = Route.useLoaderData();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const retry = async () => {
    if (!order?.orderNumber) return;
    setError("");
    setBusy(true);
    try {
      const res = await startPaytechPayment({ data: { orderNumber: order.orderNumber } });
      if (res.alreadyPaid) {
        window.location.href = `/paiement/merci?commande=${encodeURIComponent(order.orderNumber)}`;
        return;
      }
      window.location.href = res.redirectUrl;
    } catch (err) {
      setError(err?.message || "Le paiement n'a pas pu être relancé. Réessayez dans un instant.");
    } finally {
      setBusy(false);
    }
  };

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

      <main className="mx-auto max-w-3xl px-5 py-8 sm:py-12">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FEE2E2] text-[#991B1B]">
              <XCircle className="h-6 w-6" />
            </span>
            <div>
              <h1 className="font-display text-xl font-extrabold leading-snug text-[#111] sm:text-2xl">
                Le paiement a été annulé ou n'a pas été finalisé.
              </h1>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Votre commande peut être reprise si elle est toujours disponible.</p>
            </div>
          </div>

          {order?.orderNumber && (
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#E5E7EB] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Commande</p>
                <p className="mt-1 font-display text-base font-extrabold text-[#111]">{order.orderNumber}</p>
              </div>
              <div className="rounded-xl border border-[#E5E7EB] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Offre & montant</p>
                <p className="mt-1 text-sm font-bold text-[#111]">
                  {order.offerName} · {formatFcfa(order.amount)}
                </p>
              </div>
            </div>
          )}

          {error && <p className="mt-4 rounded-lg bg-[#FEE2E2] px-3 py-2.5 text-sm font-medium text-[#991B1B]">{error}</p>}

          {order?.paymentStatus === "CONFIRMED" ? (
            <Link
              to="/paiement/merci"
              search={{ commande: order.orderNumber }}
              className="mt-5 inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-[#166534] px-5 text-[15px] font-semibold text-white"
            >
              Paiement déjà confirmé
            </Link>
          ) : order?.paymentsReady === false ? (
            <p className="mt-5 rounded-lg bg-[#FEF3C7] px-4 py-3 text-[13px] leading-relaxed text-[#92400E]">
              Le paiement en ligne est en cours d'activation. Votre commande reste enregistrée : notre équipe vous contacte
              pour le règlement et la suite.
            </p>
          ) : (
            <button
              type="button"
              onClick={retry}
              disabled={busy || !order?.orderNumber}
              className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#E5242A] px-5 text-[15px] font-semibold text-white disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
              {busy ? "Ouverture du paiement..." : "Réessayer le paiement"}
            </button>
          )}

          {order?.orderNumber && (
            <Link
              to="/espace"
              className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#E5E7EB] px-5 text-[13px] font-semibold text-[#111] hover:bg-[#F8F9FA]"
            >
              <ArrowLeft className="h-4 w-4" />
              Mon espace
            </Link>
          )}
        </div>
      </main>
    </div>
  );
}

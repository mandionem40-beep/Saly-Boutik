import VipPlanCard from "@/components/merchant/VipPlanCard";
import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { trackPlatform } from "@/lib/platform-events";
import { CalendarClock, Check, Loader2, RefreshCw, Rocket } from "lucide-react";
import { WhatsAppIcon } from "@/components/public/PlatformIcon";
import { toast } from "sonner";
import { useAsync } from "@/lib/use-async";
import { getPublishOptions, publishMyShopFree, startPublishPayment, startRenewalPayment } from "@/lib/publish-fns";
import { detectVisitorCountry } from "@/lib/payment-country-fns";
import { DEFAULT_PAYMENT_COUNTRY } from "@/lib/payment-countries";
import CountrySelector from "@/components/payments/CountrySelector";
import PaymentMethods from "@/components/payments/PaymentMethods";
import { formatDate, formatFcfa, waLink } from "@/lib/format";
import { cn } from "@/lib/utils";

// Choix du forfait et paiement : la page est mise en ligne dès que le
// prestataire confirme le paiement (notification serveur vérifiée).
export default function PublishPlans({ selectedSlug, payment }) {
  const fetchOptions = useServerFn(getPublishOptions);
  const pay = useServerFn(startPublishPayment);
  const payRenewal = useServerFn(startRenewalPayment);
  const publishFree = useServerFn(publishMyShopFree);
  const detectCountry = useServerFn(detectVisitorCountry);
  const navigate = useNavigate();
  const { data, loading, reload } = useAsync(() => fetchOptions(), []);
  const [busy, setBusy] = useState("");
  const [confirm, setConfirm] = useState(null);
  const [country, setCountry] = useState(DEFAULT_PAYMENT_COUNTRY);

  useEffect(() => {
    trackPlatform("plan_viewed", { source: "espace", path: "/espace/publier" });
  }, []);

  useEffect(() => {
    let alive = true;
    detectCountry()
      .then((result) => {
        if (alive && result?.code) setCountry(result.code);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  if (loading || !data) {
    return (
      <div className="flex justify-center py-16 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  const { business, offers, paymentsReady, contactWhatsapp, pendingPayment, freePlan, billing } = data;
  const online = business?.status === "PUBLISHED";

  const publishNow = async () => {
    setBusy("free");
    try {
      await publishFree();
      toast.success("Ta boutique est en ligne 🎉");
      navigate({ to: "/espace", search: { bienvenue: "1" } });
    } catch (err) {
      toast.error(err?.message || "Publication impossible pour le moment.");
      setBusy("");
    }
  };

  const start = async (offer) => {
    setBusy(offer.id);
    trackPlatform("plan_selected", { source: "espace", meta: offer.name });
    trackPlatform("payment_started", { source: "espace", businessId: business?.id, meta: offer.name });
    try {
      const result = await pay({ data: { offerId: offer.id, country } });
      if (result?.redirectUrl) {
        trackPlatform("payment_redirected", { source: "espace", businessId: business?.id, meta: offer.name });
        window.location.href = result.redirectUrl;
      }
    } catch (err) {
      toast.error(err?.message || "Le paiement n'a pas pu être ouvert.");
      setBusy("");
    }
  };

  const renew = async () => {
    setBusy("renewal");
    trackPlatform("payment_started", { source: "espace", businessId: business?.id, meta: "mensualité" });
    try {
      const result = await payRenewal({ data: { country } });
      if (result?.redirectUrl) window.location.href = result.redirectUrl;
    } catch (err) {
      toast.error(err?.message || "Le paiement n'a pas pu être ouvert.");
      setBusy("");
    }
  };

  if (data.vip) {
    return (
      <div className="space-y-4">
        <VipPlanCard online={online} onPublish={publishNow} busy={busy === "free"} />
        <p className="px-1 text-[11.5px] leading-snug text-muted-foreground">
          {online
            ? "Ta boutique est en ligne avec toutes les fonctions Premium. Aucun paiement ne te sera jamais demandé."
            : "Publie ta boutique en un clic : elle profite tout de suite du forfait Premium, sans paiement."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
        <CountrySelector value={country} onChange={setCountry} />
        <div className="mt-3 border-t border-[#F1F2F4] pt-3">
          <PaymentMethods countryCode={country} />
        </div>
      </div>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
        <div className="flex items-start gap-3">
          <span
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
              online ? "bg-[#DCFCE7] text-[#166534]" : "bg-[#FDECEC] text-[#E5242A]"
            )}
          >
            <Rocket className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="font-display text-[15px] font-extrabold text-[#111]">
              {online ? "Ta boutique est en ligne" : "Ta boutique n'est pas encore en ligne"}
            </p>
            <p className="mt-0.5 text-[11.5px] leading-snug text-muted-foreground">
              {online
                ? `Forfait ${business?.plan_paid ? business.plan_name : "gratuit"}. Tu peux changer de forfait à tout moment.`
                : "Publie gratuitement en un clic. Un forfait payant n'est utile que pour augmenter tes limites."}
            </p>
          </div>
        </div>

        {payment === "ok" && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-[#F0FDF4] px-3 py-2.5">
            <p className="flex-1 text-[11.5px] font-semibold text-[#166534]">
              Paiement reçu. Vérification en cours : ta page s'active dans quelques instants.
            </p>
            <button
              type="button"
              onClick={reload}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-[#166534] px-2.5 text-[11px] font-bold text-white"
            >
              <RefreshCw className="h-3 w-3" /> Actualiser
            </button>
          </div>
        )}
        {payment === "annule" && (
          <p className="mt-3 rounded-xl bg-[#FEF3C7] px-3 py-2.5 text-[11.5px] font-semibold text-[#92400E]">
            Paiement annulé. Tu peux le relancer avec le forfait de ton choix.
          </p>
        )}
        {pendingPayment && payment !== "ok" && (
          <p className="mt-3 rounded-xl bg-[#FEF3C7] px-3 py-2.5 text-[11.5px] font-semibold text-[#92400E]">
            Un paiement est en attente de confirmation. Actualise dans un instant.
          </p>
        )}
        {!paymentsReady && (
          <div className="mt-3 rounded-xl bg-[#F7F8FA] px-3 py-2.5">
            <p className="text-[11.5px] leading-snug text-muted-foreground">
              Le paiement en ligne est en cours d'activation. En attendant, paie ton forfait par Wave ou Orange
              Money et nous mettons ta page en ligne.
            </p>
            {contactWhatsapp ? (
              <a
                href={waLink(contactWhatsapp, `Bonjour Saly Boutik, je souhaite publier ma page ${business?.name || ""}`.trim())}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#25D366] px-3 text-[11.5px] font-bold text-white"
              >
                <WhatsAppIcon className="h-3.5 w-3.5" /> Publier via WhatsApp
              </a>
            ) : null}
          </div>
        )}
      </div>

      {billing ? (
        <div
          className={cn(
            "rounded-2xl border-2 bg-white p-4",
            billing.expired || billing.days_left <= 5 ? "border-[#E5242A]" : "border-[#16A34A]"
          )}
        >
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F7F8FA] text-[#111]">
              <CalendarClock className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-[14px] font-extrabold text-[#111]">Mensualité · forfait {billing.plan_name}</p>
              <p className="mt-0.5 text-[11.5px] leading-snug text-muted-foreground">
                {billing.expired
                  ? `Ton abonnement a expiré le ${formatDate(billing.paid_until)}. Ta boutique est hors ligne jusqu'au paiement du renouvellement.`
                  : `Payé jusqu'au ${formatDate(billing.paid_until)} (${billing.days_left} jour${billing.days_left > 1 ? "s" : ""}). Payer maintenant ajoute 31 jours.`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={renew}
            disabled={Boolean(busy) || !paymentsReady || !billing.monthly_price}
            className="btn-brand mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full text-[12.5px] font-bold text-white disabled:opacity-50"
          >
            {busy === "renewal" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            {billing.expired ? "Payer le renouvellement" : "Payer la mensualité"} · {formatFcfa(billing.monthly_price)}
          </button>
        </div>
      ) : null}

      {!online && freePlan?.available !== false && (
        <div className="rounded-2xl border-2 border-[#E5242A] bg-white p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-display text-[14px] font-extrabold text-[#111]">Forfait gratuit</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {freePlan?.max_products || 4} produits · {freePlan?.max_gallery || 2} photos par produit ·{" "}
                {freePlan?.days || 30} jours
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-[#FDECEC] px-2 py-0.5 text-[11px] font-bold text-[#E5242A]">Gratuit</span>
          </div>
          <ul className="mt-2 space-y-1">
            {["Page publique, lien et QR Code", "Panier et commandes WhatsApp", "2 photos par produit"].map((feature) => (
              <li key={feature} className="flex items-start gap-1.5 text-[11px] text-[#333]">
                <Check className="mt-0.5 h-3 w-3 shrink-0 text-[#16A34A]" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={publishNow}
            disabled={Boolean(busy)}
            className="btn-brand mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full text-[12.5px] font-bold text-white disabled:opacity-50"
          >
            {busy === "free" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Rocket className="h-3.5 w-3.5" />}
            Publier ma boutique gratuitement
          </button>
          <p className="mt-1.5 text-[10.5px] text-muted-foreground">
            Aucun paiement, aucune validation. Ta page est accessible tout de suite.
          </p>
        </div>
      )}

      {confirm ? (
        <div className="rounded-2xl border-2 border-[#111] bg-white p-4">
          <p className="font-display text-[14px] font-extrabold text-[#111]">Récapitulatif</p>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-[#111]">{confirm.name}</span>
            <span className="font-display text-[15px] font-extrabold text-[#E5242A]">{formatFcfa(confirm.price)}</span>
          </div>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Forfait payé une fois, 31 jours inclus · ensuite {formatFcfa(confirm.monthly_price)} / mois · activation après
            confirmation réelle du paiement
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => start(confirm)}
              disabled={Boolean(busy)}
              className="btn-brand inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full text-[12.5px] font-bold text-white disabled:opacity-50"
            >
              {busy === confirm.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              Confirmer et payer
            </button>
            <button
              type="button"
              onClick={() => setConfirm(null)}
              disabled={Boolean(busy)}
              className="btn-glass inline-flex min-h-11 items-center justify-center rounded-full border border-[#E5E7EB] px-4 text-[12.5px] font-semibold text-[#111]"
            >
              Annuler
            </button>
          </div>
        </div>
      ) : null}

      <div className="space-y-2.5">
        {offers.map((offer) => {
          const featured = offer.is_featured || offer.slug === selectedSlug;
          const current = online && business?.plan_paid && business?.plan_name === offer.name;
          return (
            <div key={offer.id} className={cn("rounded-2xl border bg-white p-4", featured ? "border-[#E5242A]" : "border-[#E5E7EB]")}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-display text-[14px] font-extrabold text-[#111]">{offer.name}</p>
                  {offer.description ? (
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">{offer.description}</p>
                  ) : null}
                </div>
                <p className="shrink-0 text-right">
                  <span className="block font-display text-[15px] font-extrabold text-[#E5242A]">{formatFcfa(offer.price)}</span>
                  <span className="block text-[9.5px] font-semibold text-muted-foreground">
                    puis {formatFcfa(offer.monthly_price)} / mois
                  </span>
                </p>
              </div>

              {offer.features.length ? (
                <ul className="mt-2 space-y-1">
                  {offer.features.slice(0, 4).map((feature) => (
                    <li key={feature} className="flex items-start gap-1.5 text-[11px] text-[#333]">
                      <Check className="mt-0.5 h-3 w-3 shrink-0 text-[#16A34A]" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              ) : null}

              <button
                type="button"
                onClick={() => setConfirm(offer)}
                disabled={Boolean(busy) || !paymentsReady || current}
                className={cn(
                  "mt-3 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl text-[12.5px] font-bold disabled:opacity-50",
                  featured ? "bg-[#E5242A] text-white" : "border border-[#111] text-[#111]"
                )}
              >
                {busy === offer.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                {current ? "Forfait actuel" : "Choisir ce forfait"}
              </button>
            </div>
          );
        })}
        {!offers.length ? (
          <p className="rounded-xl bg-[#F7F8FA] px-3 py-3 text-[11.5px] text-muted-foreground">
            Les forfaits sont en cours de configuration. Contacte-nous pour publier ta vitrine.
          </p>
        ) : null}
      </div>

      <p className="pb-2 text-[10.5px] leading-relaxed text-muted-foreground">
        Les forfaits payants augmentent tes limites : tu paies d'abord le forfait choisi (31 jours inclus), puis
        l'abonnement chaque mois. Sans renouvellement, la boutique est mise hors ligne jusqu'au paiement. Paiement sécurisé par Wave, Orange Money ou carte bancaire ;
        ta boutique actuelle reste en ligne pendant la vérification.
      </p>
    </div>
  );
}

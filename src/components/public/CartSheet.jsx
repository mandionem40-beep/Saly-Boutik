import { useEffect, useState } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, CheckCircle2, Loader2, Minus, Plus, ShoppingBag, Trash2, Truck } from "lucide-react";
import { cartDeliveryStatus, normalizeDeliveryOffer } from "@/lib/delivery-offer";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Image } from "@/components/ui/image";
import { formatMoney } from "@/lib/currencies";
import { buildOrderMessage, lineKey, whatsappOrderHref } from "@/lib/cart";
import { verifyCart } from "@/lib/server-fns";
import { pixelTrack } from "@/lib/meta-pixel";
import PlatformIcon from "./PlatformIcon";
import TrustBadges from "./TrustBadges";

const detailsText = (details) =>
  (details || [])
    .filter((detail) => detail && detail.value)
    .map((detail) => `${detail.label} : ${detail.value}`)
    .join(" · ");

/**
 * Panier : quantités, précisions, puis vérification serveur avant d'ouvrir
 * WhatsApp. Le message est prérempli ; la vente reste à confirmer.
 */
export default function CartSheet({ business, cart, open, onOpenChange }) {
  const verify = useServerFn(verifyCart);
  // Ordinateur : panier en panneau latéral, comme sur un site e-commerce.
  const isMobile = useIsMobile();
  const [note, setNote] = useState("");
  const [issues, setIssues] = useState([]);
  const [check, setCheck] = useState(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [prepaid, setPrepaid] = useState(false);
  const deliveryOffer = normalizeDeliveryOffer(business?.delivery_offer);
  const delivery = cartDeliveryStatus(deliveryOffer, cart.count, prepaid);
  const theme = business?.theme || {};
  const shownIssues = issues.length ? issues : check && check.ok === false ? check.issues || [] : [];

  // Vérification des prix et disponibilités lancée dès l'ouverture du panier :
  // le clic ouvre WhatsApp immédiatement, sans attente ni blocage du navigateur.
  const signature = cart.lines.map((line) => `${line.productId}x${line.quantity}`).join("|");

  useEffect(() => {
    if (!open || !cart.count) {
      setCheck(null);
      return undefined;
    }
    let cancelled = false;
    pixelTrack("InitiateCheckout", {
      content_ids: cart.lines.map((line) => String(line.productId)),
      num_items: cart.count,
      value: cart.total,
    });
    setBusy(true);
    verify({
      data: {
        slug: business.slug,
        items: cart.lines.map((line) => ({
          productId: line.productId,
          quantity: line.quantity,
          options: line.options || {},
          customization: line.customization || "",
        })),
      },
    })
      .then((result) => {
        if (!cancelled) setCheck(result);
      })
      .catch((err) => {
        if (!cancelled) {
          setCheck({ ok: false, issues: [{ reason: err?.message || "Vérification impossible. Réessayez." }] });
        }
      })
      .finally(() => {
        if (!cancelled) setBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, cart.count, signature]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = () => {
    if (!cart.count || busy) return;
    setIssues([]);
    setSent(false);
    if (!check) return;
    if (!check.ok) {
      setIssues(check.issues || []);
      return;
    }
    const message = buildOrderMessage({
      business,
      lines: check.lines,
      note,
      total: check.total,
      prepaid: deliveryOffer.prepaid_enabled && prepaid,
    });
    const href = whatsappOrderHref(check.whatsapp, message);
    if (!href) {
      setIssues([{ reason: "Numéro WhatsApp indisponible pour le moment." }]);
      return;
    }
    window.open(href, "_blank", "noopener,noreferrer");
    pixelTrack("Lead", {
      content_ids: check.lines.map((line) => String(line.productId)),
      num_items: cart.count,
      value: check.total,
    });
    pixelTrack("Contact", { content_name: business?.name || "" });
    setSent(true);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={isMobile ? "bottom" : "right"}
        className={
          isMobile
            ? "max-h-[90vh] overflow-y-auto rounded-t-2xl p-0"
            : "flex w-full flex-col overflow-y-auto p-0 sm:max-w-md"
        }
      >
        <SheetHeader className="border-b border-[#F1F2F4] px-4 pb-3 pr-12 pt-4 text-left">
          <SheetTitle className="flex items-center gap-2 text-[15px]">
            <ShoppingBag className="h-4 w-4" /> Mon panier
            <span className="ml-auto text-[12px] font-semibold text-muted-foreground">
              {cart.count} article{cart.count > 1 ? "s" : ""}
            </span>
          </SheetTitle>
        </SheetHeader>

        {cart.lines.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <ShoppingBag className="mx-auto h-8 w-8 text-[#C7C7C7]" />
            <p className="mt-2 text-[13px] font-semibold text-[#111]">Votre panier est vide</p>
            <p className="mt-1 text-[11.5px] text-muted-foreground">
              Ajoutez des produits depuis la boutique pour commander en une seule fois.
            </p>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-[#F5F5F5] px-4">
              {cart.lines.map((line) => {
                const key = lineKey(line);
                return (
                  <li key={key} className="flex items-start gap-2.5 py-3">
                    <span className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#EFEFEF] bg-[#F8F9FA]">
                      {line.image ? (
                        <Image src={line.image} alt="" fittingType="fit" className="h-full w-full" />
                      ) : null}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-[#111]">{line.name}</p>
                      {detailsText(line.details) ? (
                        <p className="truncate text-[10.5px] text-muted-foreground">{detailsText(line.details)}</p>
                      ) : null}
                      <p className="text-[11px] text-muted-foreground">
                        {formatMoney(line.price, business.currency)} l'unité
                      </p>

                      <div className="mt-1 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => cart.update(key, line.quantity - 1)}
                          aria-label="Diminuer la quantité"
                          className="flex h-7 w-7 items-center justify-center rounded-md border border-[#E5E7EB] text-[#111]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-6 text-center text-[12.5px] font-bold">{line.quantity}</span>
                        <button
                          type="button"
                          onClick={() => cart.update(key, line.quantity + 1)}
                          aria-label="Augmenter la quantité"
                          className="flex h-7 w-7 items-center justify-center rounded-md border border-[#E5E7EB] text-[#111]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                        <span className="ml-auto text-[12.5px] font-extrabold" style={{ color: theme.primary }}>
                          {formatMoney((Number(line.price) || 0) * line.quantity, business.currency)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => cart.remove(key)}
                      aria-label="Retirer du panier"
                      className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-md border border-[#E5E7EB] text-[#991B1B]"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="px-4 pt-2">
              <label className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">
                Informations complémentaires (facultatif)
              </label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value.slice(0, 400))}
                rows={2}
                placeholder="Adresse de livraison, heure souhaitée…"
                className="mt-1 w-full rounded-lg border border-[#E5E7EB] p-2.5 text-[13px] outline-none focus:border-[#E5242A]"
              />
            </div>

            {delivery.active ? (
              <div
                className={`mx-4 mt-2 rounded-xl border p-3 ${
                  delivery.offer || delivery.free ? "border-[#BBF7D0] bg-[#F0FDF4]" : "border-[#E5E7EB] bg-[#F8F9FA]"
                }`}
              >
                <p
                  className={`flex items-center gap-1.5 text-[12px] font-extrabold ${
                    delivery.offer || delivery.free ? "text-[#166534]" : "text-[#111]"
                  }`}
                >
                  <Truck className="h-4 w-4 shrink-0" />
                  {delivery.free
                    ? "Livraison offerte sur cette commande 🎉"
                    : delivery.offer && deliveryOffer.min_items_enabled
                      ? `Plus que ${delivery.remaining} produit${delivery.remaining > 1 ? "s" : ""} pour la livraison offerte`
                      : delivery.offer
                        ? "Payez maintenant : la livraison est offerte ⚡"
                        : `Livraison : ${formatMoney(delivery.fee, business.currency)}`}
                </p>
                {delivery.offer && !delivery.free && delivery.fee ? (
                  <p className="mt-1 text-[11px] font-medium text-[#166534]/80">
                    Sinon, la livraison coûte {formatMoney(delivery.fee, business.currency)}.
                  </p>
                ) : null}
                {delivery.offer && deliveryOffer.min_items_enabled ? (
                  <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-white">
                    <span
                      className="block h-full rounded-full bg-[#16A34A] transition-all duration-500"
                      style={{ width: `${Math.min(100, (cart.count / deliveryOffer.min_items) * 100)}%` }}
                    />
                  </span>
                ) : null}
                {delivery.offer && deliveryOffer.prepaid_enabled ? (
                  <label className="mt-2 flex cursor-pointer items-center gap-2 rounded-lg border border-[#86EFAC] bg-white px-2.5 py-2 text-[12px] font-bold text-[#14532D]">
                    <input
                      type="checkbox"
                      checked={prepaid}
                      onChange={(e) => setPrepaid(e.target.checked)}
                      className="h-4 w-4 accent-[#16A34A]"
                    />
                    Je paie maintenant et ma livraison est offerte
                  </label>
                ) : null}
              </div>
            ) : null}

            <TrustBadges badges={business.trust_badges} theme={theme} variant="strip" className="mx-4 mt-2" />

            {shownIssues.length > 0 ? (
              <div className="mx-4 mt-2 rounded-lg bg-[#FEF2F2] p-2.5">
                <p className="flex items-center gap-1.5 text-[11.5px] font-bold text-[#991B1B]">
                  <AlertTriangle className="h-3.5 w-3.5" /> Corrigez votre panier
                </p>
                <ul className="mt-1 space-y-0.5">
                  {shownIssues.map((issue, index) => (
                    <li key={`${issue.productId || "issue"}-${index}`} className="text-[11px] leading-snug text-[#991B1B]">
                      {issue.name ? `${issue.name} ${issue.reason}` : issue.reason}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {sent ? (
              <p className="mx-4 mt-2 flex items-start gap-1.5 rounded-lg bg-[#F0FDF4] p-2.5 text-[11.5px] font-semibold text-[#166534]">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                WhatsApp s'est ouvert avec votre message : envoyez-le pour que le commerçant confirme la disponibilité.
              </p>
            ) : null}

            <div className="sticky bottom-0 mt-3 border-t border-[#F1F2F4] bg-white px-4 py-3">
              {delivery.active ? (
                <div className="mb-1 space-y-0.5 text-[12px] text-muted-foreground">
                  <div className="flex items-center justify-between">
                    <span>Sous-total</span>
                    <span>{formatMoney(cart.total, business.currency)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Livraison</span>
                    {delivery.free ? (
                      <span className="font-bold text-[#16A34A]">Offerte</span>
                    ) : delivery.fee ? (
                      <span>{formatMoney(delivery.fee, business.currency)}</span>
                    ) : (
                      <span>À confirmer</span>
                    )}
                  </div>
                </div>
              ) : null}
              <div className="flex items-center justify-between text-[13px] font-bold text-[#111]">
                <span>Total</span>
                <span>{formatMoney(cart.total + delivery.cost, business.currency)}</span>
              </div>
              <button
                type="button"
                onClick={submit}
                disabled={busy || !cart.count}
                className="mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] text-[14px] font-extrabold text-white disabled:opacity-60"
              >
                {busy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Préparation…
                  </>
                ) : (
                  <>
                    <PlatformIcon name="whatsapp" className="h-4 w-4" /> Commander sur WhatsApp
                  </>
                )}
              </button>
              <p className="mt-1.5 text-center text-[10.5px] leading-snug text-muted-foreground">
                Vérification des prix et disponibilités avant l'envoi. La commande reste à confirmer par le commerçant.
              </p>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

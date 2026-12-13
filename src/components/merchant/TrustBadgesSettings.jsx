import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { BadgeCheck, Banknote, Gift, Leaf, Loader2, MessageCircle, RotateCcw, ShieldCheck, Zap } from "lucide-react";
import { toast } from "sonner";
import { updateMyBusiness } from "@/lib/server-fns";
import { MAX_TRUST_BADGES, TRUST_PRESETS, normalizeTrustBadges } from "@/lib/trust-badges";
import { cn } from "@/lib/utils";
import TrustBadges from "@/components/public/TrustBadges";

const ICONS = { zap: Zap, banknote: Banknote, badge: BadgeCheck, chat: MessageCircle, return: RotateCcw, shield: ShieldCheck, leaf: Leaf, gift: Gift };

const BANNER_IDEAS = ["Livraison 24 h à Dakar", "Conseil gratuit sur WhatsApp", "Produits authentiques", "Nouveautés chaque semaine"];

function Switch({ on, onClick, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", on ? "bg-[#16A34A]" : "bg-[#D1D5DB]")}
    >
      <span
        className={cn(
          "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform",
          on ? "translate-x-[22px]" : "translate-x-0.5"
        )}
      />
    </button>
  );
}

/**
 * Badges de la boutique : le badge de la bannière (texte libre) et jusqu'à
 * 4 badges de confiance (livraison 24 h, paiement à la livraison…), activés
 * d'un geste et affichés sur la vitrine, les fiches produit et le panier.
 */
export default function TrustBadgesSettings({ business, onSaved }) {
  const save = useServerFn(updateMyBusiness);
  const [banner, setBanner] = useState(business?.banner_badge || "");
  const [badges, setBadges] = useState(() => normalizeTrustBadges(business?.trust_badges));
  const [busy, setBusy] = useState(false);
  const theme = { primary: business?.primary_color || "#E5242A", text: "#111" };

  const isOn = (key) => badges.some((b) => b.key === key);
  const toggle = (preset) => {
    if (isOn(preset.key)) {
      setBadges((list) => list.filter((b) => b.key !== preset.key));
      return;
    }
    if (badges.length >= MAX_TRUST_BADGES) {
      toast.error(`${MAX_TRUST_BADGES} badges maximum : désactive-en un pour en ajouter un autre.`);
      return;
    }
    setBadges((list) => [...list, { key: preset.key, title: preset.title, sub: preset.sub }]);
  };
  const edit = (key, patch) => setBadges((list) => list.map((b) => (b.key === key ? { ...b, ...patch } : b)));

  const submit = async () => {
    setBusy(true);
    try {
      await save({ data: { patch: { trust_badges: normalizeTrustBadges(badges), banner_badge: banner } } });
      toast.success("Badges mis à jour sur ta boutique.");
      await onSaved?.();
    } catch (err) {
      toast.error(err?.message || "Enregistrement impossible.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FEF3C7] text-[#B45309]">
          <BadgeCheck className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-[13.5px] font-bold text-[#111]">Badges de confiance</p>
          <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground">
            Rassure tes clients d'un coup d'œil : livraison rapide, paiement à la livraison, conseil… ({MAX_TRUST_BADGES} au
            maximum).
          </p>
        </div>
      </div>

      <div className="mt-3">
        <label className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground" htmlFor="banner-badge">
          Badge de la bannière
        </label>
        <input
          id="banner-badge"
          value={banner}
          onChange={(e) => setBanner(e.target.value.slice(0, 40))}
          placeholder="Ex. : Livraison 24 h à Dakar"
          className="mt-1 min-h-10 w-full rounded-lg border border-[#E5E7EB] px-3 text-base outline-none focus:border-[#E5242A] sm:text-[13px]"
        />
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {BANNER_IDEAS.map((idea) => (
            <button
              key={idea}
              type="button"
              onClick={() => setBanner(idea)}
              className="rounded-full border border-[#E5E7EB] px-2.5 py-1 text-[10.5px] font-semibold text-[#374151]"
            >
              {idea}
            </button>
          ))}
        </div>
      </div>

      <ul className="mt-3 space-y-2">
        {TRUST_PRESETS.map((preset) => {
          const Icon = ICONS[preset.icon] || BadgeCheck;
          const on = isOn(preset.key);
          const current = badges.find((b) => b.key === preset.key);
          return (
            <li key={preset.key} className={cn("rounded-lg border px-3 py-2.5", on ? "border-[#BBF7D0] bg-[#F7FEF9]" : "border-[#E5E7EB]")}>
              <div className="flex items-center gap-2.5">
                <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", on ? "bg-[#16A34A] text-white" : "bg-[#F3F4F6] text-[#6B7280]")}>
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-semibold text-[#111]">{current?.title || preset.title}</span>
                  <span className="block truncate text-[10.5px] text-muted-foreground">
                    {current?.sub || preset.sub}
                    {preset.action === "whatsapp" ? " · ouvre WhatsApp" : ""}
                  </span>
                </span>
                <Switch on={on} onClick={() => toggle(preset)} label={`Afficher « ${preset.title} »`} />
              </div>
              {on ? (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <input
                    value={current.title}
                    onChange={(e) => edit(preset.key, { title: e.target.value.slice(0, 32) })}
                    aria-label="Titre du badge"
                    className="min-h-9 rounded-md border border-[#E5E7EB] px-2 text-base sm:text-[12px]"
                  />
                  <input
                    value={current.sub}
                    onChange={(e) => edit(preset.key, { sub: e.target.value.slice(0, 40) })}
                    aria-label="Précision du badge"
                    className="min-h-9 rounded-md border border-[#E5E7EB] px-2 text-base sm:text-[12px]"
                  />
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>

      {badges.length ? (
        <div className="mt-3 rounded-lg bg-[#F7F8FA] p-2.5">
          <p className="mb-2 text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">Aperçu</p>
          <TrustBadges badges={badges} theme={theme} variant="grid" />
        </div>
      ) : null}

      <button
        type="button"
        onClick={submit}
        disabled={busy}
        className="mt-3 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#111] text-[12.5px] font-semibold text-white disabled:opacity-60"
      >
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
        Enregistrer
      </button>
    </div>
  );
}

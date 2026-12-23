import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, ExternalLink, Loader2, Radar, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { updateMyBusiness } from "@/lib/server-fns";
import { pixelIdOf } from "@/lib/meta-pixel";

const EVENTS = [
  ["PageView", "chaque visite de ta boutique"],
  ["ViewContent", "un produit est consulté"],
  ["AddToCart", "un produit est ajouté au panier"],
  ["InitiateCheckout", "le panier est ouvert"],
  ["Lead", "une commande part sur WhatsApp"],
];

/**
 * Pixel Meta (Facebook & Instagram Ads), comme sur Chariow : on colle
 * l'identifiant du pixel, Saly Boutik envoie les événements tout seul.
 */
export default function MetaPixelSettings({ business, onSaved }) {
  const save = useServerFn(updateMyBusiness);
  const current = business?.meta_pixel_id || "";
  const [value, setValue] = useState(current);
  const [busy, setBusy] = useState(false);
  const clean = value.replace(/\s+/g, "");
  const valid = !clean || Boolean(pixelIdOf(clean));

  const submit = async (next) => {
    setBusy(true);
    try {
      await save({ data: { patch: { meta_pixel_id: next } } });
      toast.success(next ? "Pixel Meta activé sur ta boutique." : "Pixel Meta retiré.");
      if (!next) setValue("");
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
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E7F0FF] text-[#0866FF]">
          <Radar className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-[13.5px] font-bold text-[#111]">Pixel Meta (Facebook & Instagram Ads)</p>
          <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground">
            Colle l'identifiant de ton pixel : tes publicités sauront qui visite, ajoute au panier et commande.
          </p>
        </div>
        {current ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[10.5px] font-bold text-[#166534]">
            <CheckCircle2 className="h-3 w-3" /> Actif
          </span>
        ) : null}
      </div>

      <label className="mt-3 block text-[11.5px] font-semibold text-[#111]" htmlFor="meta-pixel">
        ID du pixel
      </label>
      <input
        id="meta-pixel"
        inputMode="numeric"
        value={value}
        onChange={(e) => setValue(e.target.value.replace(/[^\d\s]/g, "").slice(0, 24))}
        placeholder="Ex. 123456789012345"
        className="mt-1 min-h-11 w-full rounded-lg border px-3 font-mono text-base tracking-wider outline-none focus:border-[#0866FF] sm:text-[13px]"
        style={{ borderColor: valid ? "#E5E7EB" : "#E5242A" }}
      />
      {!valid ? (
        <p className="mt-1 text-[11px] font-semibold text-[#E5242A]">L'identifiant contient 15 à 16 chiffres.</p>
      ) : null}

      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => submit(clean)}
          disabled={busy || !clean || !valid || clean === current}
          className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[#0866FF] text-[12.5px] font-bold text-white disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {current ? "Mettre à jour" : "Activer le pixel"}
        </button>
        {current ? (
          <button
            type="button"
            onClick={() => submit("")}
            disabled={busy}
            aria-label="Retirer le pixel"
            className="btn-glass inline-flex min-h-10 items-center justify-center rounded-full border border-[#E5E7EB] px-3 text-[#991B1B]"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      <details className="mt-3 rounded-lg bg-[#F7F8FA] px-3 py-2 text-[11.5px] text-[#333]">
        <summary className="cursor-pointer font-semibold">Où trouver mon ID de pixel ?</summary>
        <ol className="mt-2 list-decimal space-y-1 pl-4 leading-relaxed">
          <li>Ouvre le Gestionnaire d'événements de Meta.</li>
          <li>Choisis « Sources de données » puis ton pixel (ou crée-en un : type « Web »).</li>
          <li>Copie l'ID affiché sous le nom du pixel et colle-le ici.</li>
        </ol>
        <a
          href="https://business.facebook.com/events_manager2"
          target="_blank"
          rel="noreferrer"
          className="mt-2 inline-flex items-center gap-1 font-bold text-[#0866FF]"
        >
          Ouvrir le Gestionnaire d'événements <ExternalLink className="h-3 w-3" />
        </a>
      </details>

      <div className="mt-3">
        <p className="text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
          Événements envoyés automatiquement
        </p>
        <ul className="mt-1.5 space-y-1">
          {EVENTS.map(([name, label]) => (
            <li key={name} className="flex items-center gap-2 text-[11.5px]">
              <code className="rounded bg-[#F1F2F4] px-1.5 py-0.5 text-[10.5px] font-bold text-[#111]">{name}</code>
              <span className="text-muted-foreground">{label}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

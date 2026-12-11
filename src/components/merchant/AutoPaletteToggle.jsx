import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { updateMyBusiness } from "@/lib/server-fns";
import LivingBackground from "@/components/public/LivingBackground";
import { cn } from "@/lib/utils";

/**
 * « Fond vivant » : le fond de la boutique change de couleur tout seul, en
 * douceur, dans les teintes de la palette de la marque (et de la photo du
 * produit sur chaque fiche). Le texte reste toujours lisible.
 */
export default function AutoPaletteToggle({ business, theme, onSaved }) {
  const save = useServerFn(updateMyBusiness);
  const [on, setOn] = useState(business?.auto_palette === true);
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    const next = !on;
    setBusy(true);
    try {
      await save({ data: { patch: { auto_palette: next } } });
      setOn(next);
      toast.success(next ? "Fond vivant activé sur ta boutique." : "Fond vivant désactivé.");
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
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FDE68A] via-[#F9A8D4] to-[#A5B4FC] text-[#111]">
          <Wand2 className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-[13.5px] font-bold text-[#111]">Fond vivant intelligent</p>
          <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground">
            Les couleurs de fond changent toutes seules, lentement, dans les teintes de ta palette. Sur chaque fiche,
            l'ambiance prend la couleur de la photo du produit.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          onClick={toggle}
          disabled={busy}
          className={cn(
            "relative mt-1 h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-60",
            on ? "bg-[#111]" : "bg-[#E5E7EB]",
          )}
        >
          <span
            className={cn(
              "absolute top-1 flex h-5 w-5 items-center justify-center rounded-full bg-white shadow transition-transform",
              on ? "translate-x-6" : "translate-x-1",
            )}
          >
            {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
          </span>
        </button>
      </div>
      <div
        className="relative mt-3 h-28 overflow-hidden rounded-xl border border-[#F1F2F4]"
        style={{ background: theme?.background || "#FFFFFF" }}
      >
        <LivingBackground theme={theme} contained />
        <div className="relative z-[1] flex h-full flex-col items-center justify-center gap-1">
          <span className="font-display text-[15px] font-extrabold" style={{ color: theme?.text }}>
            {business?.name || "Ma boutique"}
          </span>
          <span
            className="rounded-full px-3 py-1 text-[11px] font-bold"
            style={{ background: theme?.primary, color: "#fff" }}
          >
            Aperçu du fond vivant
          </span>
        </div>
      </div>
    </div>
  );
}

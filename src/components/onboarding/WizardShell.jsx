import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { TOTAL_STEPS } from "@/lib/onboarding";
import { cn } from "@/lib/utils";

/**
 * Coquille de l'assistant : progression, une étape à la fois, gros boutons.
 * « Enregistré » n'apparaît qu'après une sauvegarde serveur réussie.
 */
export default function WizardShell({
  step,
  title,
  hint,
  children,
  saving = false,
  savedAt = 0,
  error = "",
  onBack,
  onNext,
  onSkip,
  nextLabel = "Continuer",
  nextDisabled = false,
  backDisabled = false,
  footerExtra = null,
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-[#FAFBFC]">
      <div className="sticky top-0 z-20 border-b border-[#E5E7EB] bg-white/95 shadow-[0_6px_18px_-16px_rgba(0,0,0,0.4)] backdrop-blur">
        <div className="mx-auto w-full max-w-md px-4 pb-3 pt-3">
          <div className="flex items-center justify-between text-[10.5px] font-semibold">
            <span className="text-[#E5242A]">
              Étape {step} sur {TOTAL_STEPS}
            </span>
            <span className={cn("flex items-center gap-1", savedAt ? "text-[#16A34A]" : "text-muted-foreground")}>
              {saving ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Enregistrement…
                </>
              ) : savedAt ? (
                <>
                  <Check className="h-3 w-3" />
                  Enregistré
                </>
              ) : (
                "Sauvegarde automatique"
              )}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#F1F2F4]">
            <div
              className="h-full rounded-full bg-[#E5242A] transition-all duration-300"
              style={{ width: `${Math.round((step / TOTAL_STEPS) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      <main className="mx-auto w-full max-w-md flex-1 px-4 pb-32 pt-5">
        <h1 className="font-display text-[23px] font-extrabold leading-tight text-[#111]">{title}</h1>
        {hint ? <p className="mt-1.5 text-[12.5px] leading-snug text-muted-foreground">{hint}</p> : null}

        <div className="mt-4">{children}</div>

        {error ? (
          <p className="mt-4 rounded-xl bg-[#FFF1F1] px-3 py-2 text-[12px] font-semibold text-[#E5242A]">{error}</p>
        ) : null}
      </main>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[#E5E7EB] bg-white/95 px-4 py-3 shadow-[0_-10px_24px_-20px_rgba(0,0,0,0.5)] backdrop-blur">
        <div className="mx-auto w-full max-w-md">
          {footerExtra}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              disabled={saving || backDisabled}
              className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#E5E7EB] text-[#111] disabled:opacity-50"
              aria-label="Étape précédente"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onNext}
              disabled={saving || nextDisabled}
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#E5242A] text-[14px] font-bold text-white shadow-[0_10px_22px_-14px_rgba(229,36,42,0.9)] transition-colors hover:bg-[#C81D23] disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {nextLabel}
              {!saving ? <ArrowRight className="h-4 w-4" /> : null}
            </button>
          </div>
          {onSkip ? (
            <button
              type="button"
              onClick={onSkip}
              disabled={saving}
              className="mt-1.5 w-full py-1 text-[11.5px] font-semibold text-muted-foreground hover:text-[#111] disabled:opacity-50"
            >
              Passer cette étape, je le ferai plus tard
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

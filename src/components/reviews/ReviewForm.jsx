import { useState } from "react";
import { Loader2, Star } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { submitBusinessReview } from "@/lib/review-fns";
import { cn } from "@/lib/utils";

const LABELS = ["", "Décevant", "Moyen", "Bien", "Très bien", "Excellent"];

/** Formulaire d'avis client : note, nom, commentaire. */
export default function ReviewForm({ slug, open, onOpenChange, onSubmitted, primary }) {
  const [rating, setRating] = useState(0);
  const [name, setName] = useState("");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const reset = () => {
    setRating(0);
    setName("");
    setComment("");
    setError("");
  };

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (!rating) return setError("Choisissez une note de 1 à 5 étoiles.");
    if (name.trim().length < 2) return setError("Indiquez votre prénom ou votre nom.");

    setBusy(true);
    setError("");
    try {
      await submitBusinessReview({
        data: { slug, name: name.trim(), rating, comment: comment.trim() || undefined },
      });
      reset();
      onOpenChange(false);
      onSubmitted?.();
      toast.success("Merci ! Votre avis sera publié après validation du commerçant.");
    } catch (err) {
      setError(err?.message || "Votre avis n'a pas pu être envoyé. Réessayez.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(value) => (busy ? null : onOpenChange(value))}>
      <DialogContent className="max-w-[420px] rounded-2xl p-0">
        <form onSubmit={submit} className="p-5">
          <DialogHeader>
            <DialogTitle className="font-display text-[17px] font-extrabold text-[#111]">
              Donner mon avis
            </DialogTitle>
            <DialogDescription className="text-[12px]">
              Votre retour aide les autres clients et le commerçant.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-4 flex items-center justify-center gap-1.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                aria-label={`${star} étoile${star > 1 ? "s" : ""}`}
                className="rounded-lg p-1 transition-transform active:scale-90"
              >
                <Star
                  className={cn("h-7 w-7", star <= rating ? "fill-current" : "opacity-25")}
                  strokeWidth={1.6}
                  style={{ color: star <= rating ? primary || "#E5242A" : "#111" }}
                />
              </button>
            ))}
          </div>
          <p className="mt-1 text-center text-[11.5px] font-semibold text-[#6B7280]">
            {rating ? LABELS[rating] : "Touchez les étoiles pour noter"}
          </p>

          <label className="mt-4 block text-[11.5px] font-bold text-[#111]">
            Votre nom
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={40}
              placeholder="Ex. Aminata"
              className="mt-1 h-11 w-full rounded-xl border border-[#E5E7EB] px-3 text-[13px] font-medium text-[#111] outline-none focus:border-[#E5242A]"
            />
          </label>

          <label className="mt-3 block text-[11.5px] font-bold text-[#111]">
            Votre message <span className="font-medium text-[#9CA3AF]">(facultatif)</span>
            <textarea
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              maxLength={600}
              rows={4}
              placeholder="Qualité, accueil, livraison…"
              className="mt-1 w-full resize-none rounded-xl border border-[#E5E7EB] p-3 text-[13px] font-medium text-[#111] outline-none focus:border-[#E5242A]"
            />
          </label>

          {error && <p className="mt-2 text-[11.5px] font-semibold text-[#B91C1C]">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#E5242A] text-[13.5px] font-bold text-white transition-colors hover:bg-[#C81D23] disabled:opacity-60"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Envoyer mon avis
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

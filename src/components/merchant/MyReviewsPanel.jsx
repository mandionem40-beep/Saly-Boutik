import { useState } from "react";
import { Check, Copy, EyeOff, Loader2, MessageSquareQuote, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAsync } from "@/lib/use-async";
import { deleteMyReview, getMyReviews, setMyReviewStatus } from "@/lib/review-fns";
import { formatDate } from "@/lib/format";
import StarRating from "@/components/reviews/StarRating";
import { cn } from "@/lib/utils";

const FILTERS = [
  { key: "PENDING", label: "En attente" },
  { key: "APPROVED", label: "Publiés" },
  { key: "HIDDEN", label: "Masqués" },
  { key: "ALL", label: "Tous" },
];

/** Modération des avis clients dans l'espace commerçant. */
export default function MyReviewsPanel() {
  const { data, loading, reload } = useAsync(() => getMyReviews(), []);
  const [filter, setFilter] = useState("PENDING");
  const [busy, setBusy] = useState("");

  if (loading) {
    return (
      <div className="flex justify-center py-16 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }
  if (!data) return null;

  const { business, reviews, summary, pending } = data;
  const counts = {
    PENDING: pending,
    APPROVED: summary.count,
    HIDDEN: reviews.filter((review) => review.status === "HIDDEN").length,
    ALL: reviews.length,
  };
  const shown = filter === "ALL" ? reviews : reviews.filter((review) => review.status === filter);

  const run = async (key, fn, message) => {
    setBusy(key);
    try {
      await fn();
      if (message) toast.success(message);
      await reload();
    } catch (err) {
      toast.error(err?.message || "Action impossible");
    } finally {
      setBusy("");
    }
  };

  const remove = (review) => {
    if (!window.confirm(`Supprimer l'avis de ${review.customer_name} ?`)) return;
    run(`del-${review.id}`, () => deleteMyReview({ data: { id: review.id } }), "Avis supprimé");
  };

  const copyLink = async () => {
    const url = `${window.location.origin}/b/${business.slug}#avis`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Lien d'avis copié");
    } catch {
      toast.error("Copie impossible");
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: "Note moyenne", value: summary.count ? summary.average.toFixed(1) : "—" },
          { label: "Avis publiés", value: summary.count },
          { label: "En attente", value: pending },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-[#E5E7EB] bg-white p-3">
            <p className="font-display text-[19px] font-extrabold leading-none text-[#111]">{stat.value}</p>
            <p className="mt-1 text-[10.5px] font-semibold text-muted-foreground">{stat.label}</p>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={copyLink}
        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white text-[12.5px] font-bold text-[#111]"
      >
        <Copy className="h-4 w-4 text-[#E5242A]" />
        Copier le lien pour demander des avis
      </button>

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
        {FILTERS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setFilter(item.key)}
            className={cn(
              "shrink-0 rounded-full px-3 py-1.5 text-[11.5px] font-bold transition-colors",
              filter === item.key ? "bg-[#111] text-white" : "bg-[#F1F2F4] text-[#4A4A4A]"
            )}
          >
            {item.label} · {counts[item.key]}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 text-center">
          <MessageSquareQuote className="mx-auto h-6 w-6 text-[#E5242A]" />
          <p className="mt-2 text-[13px] font-bold text-[#111]">Aucun avis dans cette liste</p>
          <p className="mt-1 text-[12px] text-muted-foreground">
            Partagez le lien de votre boutique : vos clients laissent un avis depuis la page, rubrique « Avis clients ».
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {shown.map((review) => (
            <article key={review.id} className="rounded-2xl border border-[#E5E7EB] bg-white p-3.5">
              <div className="flex items-start gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FDECEC] text-[12px] font-extrabold text-[#E5242A]">
                  {String(review.customer_name || "C").charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-[13px] font-bold text-[#111]">{review.customer_name}</p>
                    <span className="shrink-0 text-[10.5px] font-semibold text-muted-foreground">
                      {formatDate(review.created_date)}
                    </span>
                  </div>
                  <span className="inline-flex text-[#E5242A]">
                    <StarRating value={review.rating} size={12} />
                  </span>
                  {review.comment && (
                    <p className="mt-1.5 text-[12px] leading-relaxed text-[#4A4A4A]">{review.comment}</p>
                  )}
                  {review.status === "PENDING" && (
                    <span className="mt-2 inline-flex rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-bold text-[#92400E]">
                      En attente de validation
                    </span>
                  )}
                  {review.status === "HIDDEN" && (
                    <span className="mt-2 inline-flex rounded-full bg-[#F1F2F4] px-2 py-0.5 text-[10px] font-bold text-[#4A4A4A]">
                      Masqué
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-2.5 flex gap-1.5">
                {review.status !== "APPROVED" && (
                  <button
                    type="button"
                    disabled={busy === `ok-${review.id}`}
                    onClick={() =>
                      run(`ok-${review.id}`, () => setMyReviewStatus({ data: { id: review.id, status: "APPROVED" } }), "Avis publié")
                    }
                    className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#DCFCE7] text-[11.5px] font-bold text-[#166534] disabled:opacity-60"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Publier
                  </button>
                )}
                {review.status !== "HIDDEN" && (
                  <button
                    type="button"
                    disabled={busy === `hide-${review.id}`}
                    onClick={() =>
                      run(`hide-${review.id}`, () => setMyReviewStatus({ data: { id: review.id, status: "HIDDEN" } }), "Avis masqué")
                    }
                    className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#F1F2F4] text-[11.5px] font-bold text-[#4A4A4A] disabled:opacity-60"
                  >
                    <EyeOff className="h-3.5 w-3.5" />
                    Masquer
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy === `del-${review.id}`}
                  onClick={() => remove(review)}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#FEE2E2] px-3 text-[11.5px] font-bold text-[#991B1B] disabled:opacity-60"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <Star className="h-3 w-3 text-[#E5242A]" />
        Seuls les avis publiés apparaissent sur votre page.
      </p>
    </div>
  );
}

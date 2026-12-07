import { useEffect, useState } from "react";
import { MessageSquareQuote, Star } from "lucide-react";
import { useAsync } from "@/lib/use-async";
import { getBusinessReviews } from "@/lib/review-fns";
import { formatDate } from "@/lib/format";
import StarRating from "@/components/reviews/StarRating";
import ReviewForm from "@/components/reviews/ReviewForm";

const initial = (name) => String(name || "C").trim().charAt(0).toUpperCase();

/** Bloc « Avis clients » de la page publique : note moyenne, avis et dépôt d'avis. */
export default function ReviewsSection({ business, theme, preview = false }) {
  const { data, loading, reload } = useAsync(
    () => getBusinessReviews({ data: { slug: business.slug } }),
    [business.slug]
  );
  const [open, setOpen] = useState(false);

  // Lien direct « #avis » : le bloc arrive après le chargement des avis.
  useEffect(() => {
    if (!data || typeof window === "undefined" || window.location.hash !== "#avis") return;
    document.getElementById("avis")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [data]);

  if (loading || !data) return null;
  const { summary, reviews } = data;
  const max = Math.max(1, ...summary.distribution.map((row) => row.count));

  return (
    <section id="avis" className="scroll-mt-24">
      <div className="mb-3.5 flex items-end justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:h-9 sm:w-9"
            style={{ background: `${theme.primary}14`, color: theme.primary }}
          >
            <Star className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate font-display text-[15px] font-extrabold sm:text-[17px]" style={{ color: theme.text }}>
              Avis clients
            </h2>
            {summary.count > 0 && (
              <p className="text-[11px] text-muted-foreground">
                {summary.count} avis · {summary.average} / 5
              </p>
            )}
          </div>
        </div>
        {!preview && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="shrink-0 rounded-full px-3 py-1.5 text-[11.5px] font-bold shadow-sm transition-transform active:scale-95"
            style={{ background: `${theme.primary}12`, color: theme.primary, border: `1px solid ${theme.primary}33` }}
          >
            Donner mon avis
          </button>
        )}
      </div>

      {summary.count === 0 ? (
        <div
          className="rounded-2xl bg-white p-5 text-center shadow-[0_10px_24px_-20px_rgba(17,17,17,0.6)]"
          style={{ border: `1px solid ${theme.primary}1F` }}
        >
          <MessageSquareQuote className="mx-auto h-6 w-6" style={{ color: theme.primary }} />
          <p className="mt-2 text-[13px] font-bold" style={{ color: theme.text }}>
            Aucun avis pour le moment
          </p>
          <p className="mt-1 text-[12px] text-muted-foreground">
            Soyez le premier à partager votre expérience avec ce commerce.
          </p>
          {!preview && (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="mt-3 inline-flex h-10 items-center justify-center rounded-xl px-4 text-[12.5px] font-bold text-white transition-transform active:scale-95"
              style={{ background: theme.button_color }}
            >
              Laisser un avis
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div
            className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-[0_10px_24px_-20px_rgba(17,17,17,0.6)]"
            style={{ border: `1px solid ${theme.primary}1F` }}
          >
            <div className="shrink-0 text-center">
              <p className="font-display text-[34px] font-extrabold leading-none" style={{ color: theme.text }}>
                {summary.average.toFixed(1)}
              </p>
              <span className="mt-1 inline-flex" style={{ color: theme.primary }}>
                <StarRating value={summary.average} size={12} />
              </span>
              <p className="mt-1 text-[10.5px] font-semibold text-muted-foreground">{summary.count} avis</p>
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              {summary.distribution.map((row) => (
                <div key={row.stars} className="flex items-center gap-2">
                  <span className="w-3 text-[10.5px] font-bold text-muted-foreground">{row.stars}</span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#F1F2F4]">
                    <span
                      className="block h-full rounded-full transition-all"
                      style={{
                        width: `${Math.round((row.count / max) * 100)}%`,
                        background: theme.primary,
                      }}
                    />
                  </span>
                  <span className="w-4 text-right text-[10.5px] font-semibold text-muted-foreground">
                    {row.count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="no-scrollbar -mx-1 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-1 pb-1">
            {reviews.map((review) => (
              <article
                key={review.id}
                className="w-[248px] shrink-0 snap-start rounded-2xl bg-white p-3.5 shadow-[0_10px_24px_-20px_rgba(17,17,17,0.6)]"
                style={{ border: `1px solid ${theme.primary}1F` }}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[12px] font-extrabold text-white"
                    style={{ background: theme.primary }}
                  >
                    {initial(review.customer_name)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-bold" style={{ color: theme.text }}>
                      {review.customer_name}
                    </p>
                    <span className="inline-flex" style={{ color: theme.primary }}>
                      <StarRating value={review.rating} size={10} />
                    </span>
                  </div>
                </div>
                {review.comment && (
                  <p className="mt-2 line-clamp-4 text-[12px] leading-relaxed text-muted-foreground">
                    {review.comment}
                  </p>
                )}
                <p className="mt-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {review.product_name || formatDate(review.created_date)}
                </p>
              </article>
            ))}
          </div>
        </div>
      )}

      {!preview && (
        <ReviewForm
          slug={business.slug}
          open={open}
          onOpenChange={setOpen}
          onSubmitted={reload}
          primary={theme.primary}
        />
      )}
    </section>
  );
}

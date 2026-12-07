import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

/** Rangée d'étoiles (remplissage progressif, couleur héritée du parent). */
export default function StarRating({ value = 0, size = 14, className }) {
  const rounded = Math.round(Number(value) || 0);
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} aria-label={`${value} sur 5`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          style={{ width: size, height: size }}
          className={star <= rounded ? "fill-current" : "opacity-30"}
          strokeWidth={1.8}
        />
      ))}
    </span>
  );
}

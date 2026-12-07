import { Image } from "@/components/ui/image";
import { optimizedImage } from "@/lib/image-url";
import { cn } from "@/lib/utils";

/**
 * Photo produit : l'image est cadrée automatiquement pour remplir tout le
 * cadre fourni par la carte (ratio géré par la carte), sans déformation.
 */
export default function ProductImage({ src, alt = "", className, sizes = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw", loading = "lazy" }) {
  return (
    <span className={cn("relative block h-full w-full overflow-hidden bg-[#F7F7F7]", className)}>
      <Image
        src={optimizedImage(src)}
        alt={alt}
        fittingType="fill"
        focalPointX={0.5}
        focalPointY={0.5}
        loading={loading}
        sizes={sizes}
        decoding="async"
        className="h-full w-full object-cover"
      />
    </span>
  );
}

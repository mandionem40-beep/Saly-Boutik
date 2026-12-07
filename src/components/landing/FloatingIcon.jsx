import { useRef, useState } from "react";
import BrandIcon from "@/components/site/BrandIcon";
import { cn } from "@/lib/utils";

/**
 * Icône flottante du Hero : elle grossit avec un halo quand on la survole,
 * la touche ou la sélectionne au clavier.
 */
export default function FloatingIcon({ name, sizeClass, position, visibility, animation }) {
  const [zoomed, setZoomed] = useState(false);
  const timer = useRef(null);

  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
  };

  const zoom = () => {
    clear();
    setZoomed(true);
  };

  const unzoom = () => {
    clear();
    setZoomed(false);
  };

  // Sur mobile, le tap fait grossir l'icône puis elle revient doucement.
  const tapZoom = () => {
    clear();
    setZoomed(true);
    timer.current = setTimeout(() => setZoomed(false), 1100);
  };

  return (
    <span
      className={cn(
        "pointer-events-none absolute -translate-x-1/2 -translate-y-1/2",
        zoomed ? "z-40" : "z-20",
        visibility
      )}
      style={position}
    >
      <span className="hero-float block" style={{ animation }}>
        <span
          className={cn("hero-icon-btn pointer-events-auto block", zoomed && "is-zoomed")}
          onPointerEnter={zoom}
          onPointerLeave={unzoom}
          onPointerDown={tapZoom}
          onPointerCancel={unzoom}
          onFocus={zoom}
          onBlur={unzoom}
          tabIndex={0}
        >
          <BrandIcon
            name={name}
            className={cn(sizeClass, "drop-shadow-[0_14px_22px_rgba(0,0,0,0.35)]")}
          />
        </span>
      </span>
    </span>
  );
}

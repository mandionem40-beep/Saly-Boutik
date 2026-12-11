import { useEffect } from "react";
import { startPixel } from "@/lib/meta-pixel";

/** Charge le pixel Meta de la boutique (si renseigné) et compte la page vue. */
export default function MetaPixel({ business }) {
  const id = business?.meta_pixel_id || "";
  const currency = business?.currency || "XOF";
  useEffect(() => {
    if (id) startPixel(id, { currency });
  }, [id, currency]);
  return null;
}

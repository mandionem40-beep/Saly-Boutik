import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import FlyerSheet from "@/components/flyer/FlyerSheet";
import { buildFlyerPdf, captureFlyer } from "@/lib/flyer-export";

/**
 * Réunit plusieurs flyers dans un seul PDF (une page A6 par commerce).
 * Les flyers sont rendus un par un hors écran, dans l'ordre, puis le PDF est
 * téléchargé. `request` = { items: [props…], filename, format, scale }.
 */
export default function FlyerBatchExporter({ request, onDone, onProgress }) {
  const ref = useRef(null);
  const canvases = useRef([]);
  const lastRequest = useRef(null);
  const doneRef = useRef(onDone);
  const progressRef = useRef(onProgress);
  const [index, setIndex] = useState(0);

  doneRef.current = onDone;
  progressRef.current = onProgress;

  useEffect(() => {
    if (!request) {
      canvases.current = [];
      lastRequest.current = null;
      setIndex(0);
      return;
    }

    if (request !== lastRequest.current) {
      lastRequest.current = request;
      canvases.current = [];
      if (index !== 0) {
        setIndex(0);
        return;
      }
    }

    let cancelled = false;

    const run = async () => {
      await new Promise((r) => setTimeout(r, 80));
      if (cancelled || !ref.current) return;
      try {
        const canvas = await captureFlyer(ref.current, request.scale || 2);
        canvases.current.push(canvas);
        progressRef.current?.(index + 1, request.items.length);

        if (index + 1 < request.items.length) {
          setIndex(index + 1);
        } else {
          const all = canvases.current;
          canvases.current = [];
          buildFlyerPdf(all, request.filename, request.format || "a6");
          doneRef.current?.(all.length);
        }
      } catch (err) {
        canvases.current = [];
        toast.error(err?.message || "Génération du PDF impossible");
        doneRef.current?.(0);
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [request, index]);

  if (!request) return null;
  const item = request.items[Math.min(index, request.items.length - 1)];

  return (
    <div style={{ position: "fixed", left: -20000, top: 0, pointerEvents: "none" }} aria-hidden="true">
      <div ref={ref} style={{ width: 1024, height: 1536 }}>
        <FlyerSheet {...item} />
      </div>
    </div>
  );
}

import { useEffect, useRef } from "react";
import { toast } from "sonner";
import FlyerSheet from "@/components/flyer/FlyerSheet";
import { downloadFlyerPdf, downloadFlyerPng } from "@/lib/flyer-export";

/**
 * Renders the flyer off-screen at full size, then exports it.
 * `request` = { kind: "pdf" | "png", filename, format, props }.
 */
export default function FlyerExporter({ request, onDone }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!request) return;
    let cancelled = false;

    const run = async () => {
      await new Promise((r) => setTimeout(r, 80));
      if (cancelled || !ref.current) return;
      try {
        if (request.kind === "pdf") {
          await downloadFlyerPdf(ref.current, request.filename, request.format || "a6");
        } else {
          await downloadFlyerPng(ref.current, request.filename);
        }
      } catch (err) {
        toast.error(err?.message || "Export impossible");
      } finally {
        if (!cancelled) onDone?.();
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [request, onDone]);

  if (!request) return null;

  return (
    <div style={{ position: "fixed", left: -20000, top: 0, pointerEvents: "none" }} aria-hidden="true">
      <div ref={ref} style={{ width: 1024, height: 1536 }}>
        <FlyerSheet {...request.props} />
      </div>
    </div>
  );
}

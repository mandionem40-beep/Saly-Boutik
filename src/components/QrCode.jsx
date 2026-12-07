import { useMemo } from "react";
import { qrMatrix } from "@/lib/qr";
import { cn } from "@/lib/utils";

/**
 * Real, scannable QR Code rendered as SVG (quiet zone included).
 */
export default function QrCode({ value, className, dark = "#111111", light = "#FFFFFF", quietZone = 4 }) {
  const matrix = useMemo(() => qrMatrix(value), [value]);

  if (!matrix) {
    return (
      <div className={cn("flex items-center justify-center bg-muted text-xs text-muted-foreground p-4", className)}>
        Lien trop long
      </div>
    );
  }

  const n = matrix.length;
  const total = n + quietZone * 2;
  let path = "";
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c]) path += `M${c + quietZone} ${r + quietZone}h1v1h-1z`;
    }
  }

  return (
    <svg
      viewBox={`0 0 ${total} ${total}`}
      className={cn("block h-auto w-full", className)}
      shapeRendering="crispEdges"
      role="img"
      aria-label="QR Code Saly Boutik"
    >
      <rect width={total} height={total} fill={light} />
      <path d={path} fill={dark} />
    </svg>
  );
}

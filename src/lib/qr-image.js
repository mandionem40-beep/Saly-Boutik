import { qrMatrix } from "@/lib/qr";

/**
 * QR code as a PNG data URL (white background, dark modules).
 * Used where the code has to be embedded in an image export (flyer PDF/PNG).
 */
export function qrDataUrl(value, size = 1024) {
  if (!value || typeof document === "undefined") return "";
  const matrix = qrMatrix(value);
  if (!matrix) return "";

  const quiet = 2;
  const n = matrix.length + quiet * 2;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, size, size);

  const cell = size / n;
  ctx.fillStyle = "#111111";
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix.length; c++) {
      if (!matrix[r][c]) continue;
      ctx.fillRect(Math.floor((c + quiet) * cell), Math.floor((r + quiet) * cell), Math.ceil(cell), Math.ceil(cell));
    }
  }
  return canvas.toDataURL("image/png");
}

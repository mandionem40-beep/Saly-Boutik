// QR Code : matrice réelle et scannable (bibliothèque « qrcode », niveau de correction L).
import QRCode from "qrcode";

/**
 * Returns a boolean matrix (true = dark module) or null when the text is too long.
 */
export function qrMatrix(text) {
  if (!text) return null;
  try {
    const { modules } = QRCode.create(String(text), { errorCorrectionLevel: "L" });
    const size = modules.size;
    return Array.from({ length: size }, (_, r) => Array.from({ length: size }, (_, c) => Boolean(modules.get(r, c))));
  } catch {
    return null;
  }
}

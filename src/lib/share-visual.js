import html2canvas from "html2canvas";

/** Rend un nœud hors écran en image PNG. */
export async function nodeToPngBlob(node, width, height, scale = 1) {
  if (!node) throw new Error("Visuel indisponible");
  if (typeof document !== "undefined" && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      /* polices : au mieux */
    }
  }
  const canvas = await html2canvas(node, {
    scale,
    backgroundColor: "#111111",
    useCORS: true,
    logging: false,
    width,
    height,
    windowWidth: width,
    windowHeight: height,
  });
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png", 0.95));
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/**
 * Partage natif d'un fichier image quand l'appareil le permet, sinon
 * téléchargement. Retourne "shared" ou "downloaded".
 */
export async function sharePng(blob, filename, text) {
  const file = new File([blob], filename, { type: "image/png" });
  if (typeof navigator !== "undefined" && navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], text });
    return "shared";
  }
  downloadBlob(blob, filename);
  return "downloaded";
}

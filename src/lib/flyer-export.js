import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

const BASE_WIDTH = 1024;
const BASE_HEIGHT = 1536;

export async function captureFlyer(node, scale) {
  if (typeof document !== "undefined" && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      /* fonts best effort */
    }
  }
  return html2canvas(node, {
    scale,
    backgroundColor: "#FFFFFF",
    useCORS: true,
    logging: false,
    width: BASE_WIDTH,
    height: BASE_HEIGHT,
    windowWidth: BASE_WIDTH,
    windowHeight: BASE_HEIGHT,
  });
}

export async function downloadFlyerPng(node, filename = "flyer-saly-qr.png", scale = 3) {
  const canvas = await captureFlyer(node, scale);
  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = filename;
  link.click();
}

export async function downloadFlyerPdf(node, filename = "flyer-saly-qr.pdf", format = "a6", scale = 3) {
  const canvas = await captureFlyer(node, scale);
  buildFlyerPdf([canvas], filename, format);
}

/** Un PDF unique : une page par flyer, dans l'ordre fourni. */
export function buildFlyerPdf(canvases, filename = "flyers-saly-qr.pdf", format = "a6") {
  const doc = new jsPDF({ unit: "mm", format, orientation: "portrait" });
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();
  canvases.forEach((canvas, i) => {
    if (i > 0) doc.addPage(format, "portrait");
    doc.addImage(canvas.toDataURL("image/jpeg", 0.94), "JPEG", 0, 0, w, h);
  });
  doc.save(filename);
}

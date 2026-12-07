/** Télécharge la fiche contact (vCard) du commerce. */
export function downloadVCard(business) {
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `FN:${business.name}`,
    business.phone ? `TEL;TYPE=CELL:${business.phone}` : "",
    business.whatsapp && business.whatsapp !== business.phone ? `TEL;TYPE=WORK:${business.whatsapp}` : "",
    business.email ? `EMAIL:${business.email}` : "",
    business.address ? `ADR;TYPE=WORK:;;${business.address};;;;` : "",
    business.website ? `URL:${business.website}` : "",
    "END:VCARD",
  ].filter(Boolean);

  const blob = new Blob([lines.join("\n")], { type: "text/vcard" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${business.slug || "contact"}.vcf`;
  a.click();
  URL.revokeObjectURL(url);
}

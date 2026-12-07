// Message clair quand le stockage des photos refuse un envoi.
// Le cas le plus courant : quota mensuel d'intégrations épuisé (code 402).
export function uploadErrorMessage(error) {
  const message = String(error?.message || "");
  if (error?.status === 402 || /limit of integrations/i.test(message)) {
    return "Le stockage des photos est plein pour ce mois. Les envois reprennent au renouvellement du quota, ou passez au forfait supérieur.";
  }
  if (error?.status === 413 || /too large|trop lourd/i.test(message)) {
    return "Cette photo est trop lourde. Choisissez une image plus légère.";
  }
  return message || "L'image n'a pas pu être envoyée. Réessayez avec une autre photo.";
}

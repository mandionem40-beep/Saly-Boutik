// Repères de la région de Dakar (et Petite Côte) utilisés pour placer les
// boutiques sur la carte : aucune API externe, donc aucun délai ni quota.
export const DAKAR_CENTER = { lat: 14.6928, lng: -17.4467 };

export const AREAS = [
  { name: "Parcelles Assainies", lat: 14.7644, lng: -17.4389, keys: ["parcelle assainie", "parcelles assainies", "parcelle u", "parcelle", "unite 9"] },
  { name: "Point E", lat: 14.6937, lng: -17.4589, keys: ["point e"] },
  { name: "Fass", lat: 14.6895, lng: -17.4555, keys: ["fass", "colobane"] },
  { name: "Avenue Cheikh Anta Diop", lat: 14.6937, lng: -17.4638, keys: ["cheikh anta diop"] },
  { name: "Almadies", lat: 14.7444, lng: -17.5181, keys: ["almadies", "nalle"] },
  { name: "Ngor", lat: 14.75, lng: -17.5117, keys: ["ngor"] },
  { name: "Ouakam", lat: 14.7219, lng: -17.4894, keys: ["ouakam"] },
  { name: "Yoff", lat: 14.75, lng: -17.4833, keys: ["yoff"] },
  { name: "Mermoz", lat: 14.7065, lng: -17.4744, keys: ["mermoz"] },
  { name: "Fann", lat: 14.6937, lng: -17.4744, keys: ["fann"] },
  { name: "Sacré-Cœur", lat: 14.7167, lng: -17.4667, keys: ["sacre coeur", "sacre-cœur"] },
  { name: "Liberté 6", lat: 14.72, lng: -17.46, keys: ["liberte 6", "liberte"] },
  { name: "Grand Yoff", lat: 14.73, lng: -17.46, keys: ["grand yoff"] },
  { name: "Médina", lat: 14.6819, lng: -17.4494, keys: ["medina"] },
  { name: "Plateau", lat: 14.6708, lng: -17.4381, keys: ["plateau"] },
  { name: "Grand Dakar", lat: 14.7, lng: -17.45, keys: ["grand dakar", "hlm"] },
  { name: "Hann Bel-Air", lat: 14.7167, lng: -17.4333, keys: ["hann", "bel air"] },
  { name: "Guédiawaye", lat: 14.7744, lng: -17.4, keys: ["guediawaye"] },
  { name: "Pikine", lat: 14.7644, lng: -17.39, keys: ["pikine"] },
  { name: "Thiaroye", lat: 14.75, lng: -17.36, keys: ["thiaroye"] },
  { name: "Keur Massar", lat: 14.78, lng: -17.32, keys: ["keur massar"] },
  { name: "Rufisque", lat: 14.7153, lng: -17.2733, keys: ["rufisque"] },
  { name: "Bargny", lat: 14.69, lng: -17.22, keys: ["bargny"] },
  { name: "Diamniadio", lat: 14.73, lng: -17.18, keys: ["diamniadio"] },
  { name: "Saly Portudal", lat: 14.45, lng: -16.9833, keys: ["saly"] },
  { name: "Mbour", lat: 14.42, lng: -16.96, keys: ["mbour"] },
  { name: "Thiès", lat: 14.7886, lng: -16.9246, keys: ["thies"] },
];

/** Texte comparable : minuscules, sans accents, sans ponctuation. */
export function normalizeText(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const matchArea = (text) =>
  text ? AREAS.find((item) => item.keys.some((key) => text.includes(normalizeText(key)))) : null;

/** Zone la plus proche d'un point : sert à nommer les boutiques géolocalisées. */
export function nearestArea(lat, lng) {
  let best = null;
  let bestDistance = Infinity;
  AREAS.forEach((area) => {
    const distance = (area.lat - lat) ** 2 + (area.lng - lng) ** 2;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = area;
    }
  });
  return best;
}

/**
 * Position réelle d'un commerce : coordonnées présentes dans son lien Google
 * Maps, sinon le lieu nommé dans ce lien, sinon son quartier.
 */
export function mapsPosition(business, index = 0) {
  const url = String(business?.maps_url || "");
  const coords =
    /@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/.exec(url) ||
    /[?&](?:q|ll|query|daddr)=(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/.exec(url) ||
    /!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/.exec(url);
  if (coords) {
    const lat = Number(coords[1]);
    const lng = Number(coords[2]);
    const area = nearestArea(lat, lng) || matchArea(normalizeText(business?.city));
    return { lat, lng, area: area?.name || "Dakar", exact: true };
  }

  const named = /[?&](?:q|query)=([^&]+)/.exec(url);
  const text = named ? decodeURIComponent(named[1].replace(/\+/g, " ")) : "";
  const area = text ? matchArea(normalizeText(text)) : null;
  if (area) return { lat: area.lat, lng: area.lng, area: area.name };

  return shopPosition(business, index);
}

export function shopPosition(shop, index = 0) {
  // La ville est plus fiable que l'adresse (une rue peut porter un nom d'un
  // autre quartier) : on la teste en premier.
  const area =
    matchArea(normalizeText(shop?.city)) || matchArea(normalizeText(shop?.address));
  if (area) return { lat: area.lat, lng: area.lng, area: area.name };
  const step = index % 7;
  return {
    lat: DAKAR_CENTER.lat + Math.sin(step) * 0.012,
    lng: DAKAR_CENTER.lng + Math.cos(step) * 0.012,
    area: shop?.city ? String(shop.city).split(",")[0].trim() : "Dakar",
  };
}

/** Position complète d'une boutique pour la carte : lien Maps d'abord. */
export function businessPosition(business, index = 0) {
  return business?.maps_url ? mapsPosition(business, index) : shopPosition(business, index);
}

// Tracés simplifiés (longitude, latitude) pour dessiner des cartes légères en
// SVG : presqu'île du Cap-Vert / Petite Côte et contour du Sénégal. Aucun
// service de tuiles : la carte s'affiche instantanément, sans clé ni quota.

/** Terre ferme autour de Dakar (côte nord, presqu'île, Petite Côte). */
export const CAP_VERT_LAND = [
  [-17.12, 14.95], [-17.2, 14.87], [-17.33, 14.805], [-17.4, 14.79], [-17.44, 14.775],
  [-17.47, 14.765], [-17.495, 14.762], [-17.515, 14.755], [-17.533, 14.746], [-17.528, 14.733],
  [-17.51, 14.724], [-17.497, 14.71], [-17.485, 14.695], [-17.474, 14.684], [-17.455, 14.67],
  [-17.437, 14.655], [-17.425, 14.663], [-17.423, 14.678], [-17.415, 14.69], [-17.4, 14.706],
  [-17.38, 14.722], [-17.36, 14.735], [-17.32, 14.73], [-17.27, 14.71], [-17.22, 14.69],
  [-17.17, 14.645], [-17.13, 14.6], [-17.1, 14.55], [-17.08, 14.49], [-17.0, 14.45],
  [-16.97, 14.41], [-16.92, 14.3], [-16.86, 14.15], [-16.5, 14.15], [-16.5, 14.95],
];

/** Îles visibles depuis la corniche (Gorée, Ngor, Madeleines). */
export const CAP_VERT_ISLANDS = [
  { name: "Gorée", lng: -17.398, lat: 14.667, r: 0.0035 },
  { name: "Ngor", lng: -17.517, lat: 14.762, r: 0.003 },
  { name: "Madeleines", lng: -17.475, lat: 14.66, r: 0.003 },
];

/** Contour du Sénégal (la Gambie est tracée par-dessus). */
export const SENEGAL = [
  [-17.53, 14.75], [-17.1, 14.95], [-16.75, 15.4], [-16.5, 16.05], [-16.3, 16.5], [-15.8, 16.5],
  [-15.1, 16.62], [-14.6, 16.65], [-14.0, 16.4], [-13.4, 15.8], [-12.9, 15.3], [-12.45, 14.9],
  [-12.2, 14.45], [-11.95, 13.9], [-11.7, 13.35], [-11.4, 12.45], [-12.1, 12.4], [-12.9, 12.5],
  [-13.7, 12.6], [-14.4, 12.55], [-15.2, 12.68], [-16.0, 12.5], [-16.75, 12.38], [-16.8, 12.95],
  [-16.82, 13.15], [-16.75, 13.59], [-16.75, 13.9], [-16.85, 14.15], [-16.96, 14.41], [-17.27, 14.71],
];

export const GAMBIA = [
  [-16.82, 13.15], [-16.75, 13.59], [-15.5, 13.82], [-14.3, 13.66], [-13.8, 13.52],
  [-13.8, 13.32], [-14.5, 13.25], [-15.5, 13.37],
];

export const SENEGAL_BOUNDS = { west: -17.65, east: -11.25, south: 12.25, north: 16.8 };

/** Cadre par défaut : la région de Dakar. */
export const DAKAR_BOUNDS = { west: -17.56, east: -17.16, south: 14.62, north: 14.82 };

const inside = (b, lat, lng) => lng >= b.west && lng <= b.east && lat >= b.south && lat <= b.north;

/**
 * Cadre de la carte : la région de Dakar si la boutique s'y trouve, sinon un
 * cadre de même proportion centré sur elle (Saly, Mbour, Thiès…).
 */
export function frameFor(lat, lng) {
  if (inside(DAKAR_BOUNDS, lat, lng)) return DAKAR_BOUNDS;
  const halfW = 0.45;
  const halfH = 0.22;
  return { west: lng - halfW, east: lng + halfW, south: lat - halfH, north: lat + halfH };
}

/** Projection équirectangulaire du cadre vers un rectangle width × height. */
export function projector(bounds, width, height) {
  const sx = width / (bounds.east - bounds.west);
  const sy = height / (bounds.north - bounds.south);
  return (lng, lat) => [(lng - bounds.west) * sx, (bounds.north - lat) * sy];
}

export function pathOf(points, project) {
  return (
    points
      .map(([lng, lat], i) => {
        const [x, y] = project(lng, lat);
        return `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(" ") + " Z"
  );
}

export const isInFrame = inside;

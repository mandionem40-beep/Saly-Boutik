import { businessPosition } from "@/lib/dakar-map";

/**
 * Répartition des boutiques par zone de Dakar : la zone la plus présente
 * arrive en premier (nombre de boutiques, coordonnées, exemples).
 */
export function shopZones(shops = []) {
  const zones = new Map();
  shops.forEach((shop, index) => {
    const position = businessPosition(shop, index);
    const row = zones.get(position.area) || {
      area: position.area,
      count: 0,
      lat: position.lat,
      lng: position.lng,
      shops: [],
    };
    row.count += 1;
    if (row.shops.length < 6) row.shops.push({ id: shop.id, name: shop.name, slug: shop.slug });
    zones.set(position.area, row);
  });
  return [...zones.values()].sort((a, b) => b.count - a.count || a.area.localeCompare(b.area));
}

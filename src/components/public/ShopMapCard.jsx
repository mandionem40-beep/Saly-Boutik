import { useId, useMemo } from "react";
import { MapPin, Navigation } from "lucide-react";
import { AREAS, mapsPosition } from "@/lib/dakar-map";
import {
  CAP_VERT_ISLANDS,
  CAP_VERT_LAND,
  GAMBIA,
  SENEGAL,
  SENEGAL_BOUNDS,
  frameFor,
  isInFrame,
  pathOf,
  projector,
} from "@/lib/map-geo";

const W = 400;
const H = 200;
const INSET_W = 92;
const INSET_H = 66;

// Quartiers repères affichés en gris pour situer la boutique.
// Ordre = priorité quand deux repères se chevauchent.
const LANDMARKS = ["Plateau", "Almadies", "Médina", "Pikine", "Guédiawaye", "Rufisque", "Yoff", "Ouakam", "Keur Massar", "Parcelles Assainies", "Saly Portudal", "Mbour", "Thiès"];

/** Lien d'itinéraire Google Maps vers la boutique. */
export function directionsHref(business, position) {
  if (position?.exact) {
    return `https://www.google.com/maps/dir/?api=1&destination=${position.lat},${position.lng}`;
  }
  if (business?.maps_url) return business.maps_url;
  const query = [business?.address, business?.city].filter(Boolean).join(", ") || `${business?.name || ""} Dakar`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;
}

/**
 * Section « Itinéraire » : carte stylisée de Dakar (ou de la Petite Côte) avec
 * la position de la boutique, mini-carte du Sénégal et bouton d'itinéraire.
 */
export default function ShopMapCard({ business, theme, onTrack }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const position = mapsPosition(business);
  const href = directionsHref(business, position);

  const map = useMemo(() => {
    const frame = frameFor(position.lat, position.lng);
    const project = projector(frame, W, H);
    const [px, py] = project(position.lng, position.lat);
    const insetProject = projector(SENEGAL_BOUNDS, INSET_W, INSET_H);
    const [ix, iy] = insetProject(position.lng, position.lat);
    const [fx1, fy1] = insetProject(frame.west, frame.north);
    const [fx2, fy2] = insetProject(frame.east, frame.south);
    const kmPerPx = ((frame.east - frame.west) * 111 * Math.cos((position.lat * Math.PI) / 180)) / W;
    // Bandeau du nom : à droite de l'épingle, sinon à gauche (bord ou mini-carte).
    const insetBox = { x1: W - INSET_W - 18, y1: 0, x2: W, y2: INSET_H + 24 };
    const overlaps = (a, b) => a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;
    const bubbleAt = (left) =>
      left ? { x1: px - 126, y1: py - 35, x2: px - 14, y2: py - 15 } : { x1: px + 14, y1: py - 35, x2: px + 126, y2: py - 15 };
    const rightBox = bubbleAt(false);
    const bubbleLeft = rightBox.x2 > W - 4 || overlaps(rightBox, insetBox);
    const taken = [insetBox, bubbleAt(bubbleLeft), { x1: px - 12, y1: py - 30, x2: px + 12, y2: py + 6 }];
    const labels = [];
    LANDMARKS.map((n) => AREAS.find((a) => a.name === n))
      .filter((a) => a && a.name !== position.area && isInFrame(frame, a.lat, a.lng))
      .forEach((a) => {
      const [x, y] = project(a.lng, a.lat);
      const name = a.name === "Parcelles Assainies" ? "Parcelles" : a.name;
      const box = { x1: x - 3, y1: y - 7, x2: x + 6 + name.length * 4.7, y2: y + 6 };
      if (box.x1 < 4 || box.x2 > W - 4 || box.y1 < 4 || box.y2 > H - 22) return;
      if (taken.some((t) => overlaps(t, box))) return;
      taken.push(box);
      labels.push({ name, x, y });
    });
    return {
      land: pathOf(CAP_VERT_LAND, project),
      islands: CAP_VERT_ISLANDS.map((i) => {
        const [x, y] = project(i.lng, i.lat);
        return { ...i, x, y, rx: (i.r / (frame.east - frame.west)) * W };
      }),
      senegal: pathOf(SENEGAL, insetProject),
      gambia: pathOf(GAMBIA, insetProject),
      pin: { x: px, y: py },
      inset: { x: ix, y: iy, frame: { x: fx1, y: fy1, w: Math.max(fx2 - fx1, 3), h: Math.max(fy2 - fy1, 2) } },
      labels,
      bubbleLeft,
      scaleKm: kmPerPx * 60,
    };
  }, [position.lat, position.lng, position.area]);

  const primary = theme?.primary || "#111111";
  const placeLine = [business.address, business.city].filter(Boolean).join(" · ") || "Dakar, Sénégal";
  const { bubbleLeft } = map;

  return (
    <section
      className="overflow-hidden rounded-[22px] bg-white shadow-[0_22px_50px_-36px_rgba(17,17,17,0.8)]"
      style={{ border: `1px solid ${primary}1F` }}
    >
      <div className="flex items-center justify-between gap-2 px-4 pb-2.5 pt-3.5">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Itinéraire</p>
          <h2 className="truncate font-display text-[15px] font-extrabold" style={{ color: theme?.text }}>
            Venir chez {business.name}
          </h2>
        </div>
        <span
          className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-bold"
          style={{ background: `${primary}12`, color: primary }}
        >
          <MapPin className="h-3 w-3" /> {position.area || "Dakar"}
        </span>
      </div>

      <a href={href} target="_blank" rel="noreferrer" onClick={onTrack} className="relative block" aria-label={`Itinéraire vers ${business.name}`}>
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-hidden="true">
          <defs>
            <linearGradient id={`sea${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#dbeefa" />
              <stop offset="1" stopColor="#c4e2f5" />
            </linearGradient>
            <linearGradient id={`land${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fbf6ec" />
              <stop offset="1" stopColor="#f1e7d3" />
            </linearGradient>
            <pattern id={`grid${uid}`} width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M20 0H0V20" fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="0.6" />
            </pattern>
            <filter id={`shadow${uid}`} x="-50%" y="-50%" width="200%" height="200%">
              <feDropShadow dx="0" dy="2" stdDeviation="2.2" floodOpacity="0.28" />
            </filter>
          </defs>

          <rect width={W} height={H} fill={`url(#sea${uid})`} />
          <rect width={W} height={H} fill={`url(#grid${uid})`} />
          <path d={map.land} fill="#ffffff" opacity="0.55" transform="translate(0 2.5)" />
          <path d={map.land} fill={`url(#land${uid})`} stroke="#e2d3b5" strokeWidth="1.1" strokeLinejoin="round" />
          {map.islands.map((i) => (
            <ellipse key={i.name} cx={i.x} cy={i.y} rx={Math.max(i.rx, 1.6)} ry={Math.max(i.rx * 0.8, 1.3)} fill="#f1e7d3" stroke="#e2d3b5" strokeWidth="0.6" />
          ))}

          {map.labels.map((l) => (
            <g key={l.name}>
              <circle cx={l.x} cy={l.y} r="1.8" fill="#b9ad97" />
              <text x={l.x + 4} y={l.y + 3} fontSize="8.5" fontWeight="600" fill="#9a8f7c" style={{ letterSpacing: "0.02em" }}>
                {l.name}
              </text>
            </g>
          ))}

          <text x="14" y={H - 12} fontSize="8" fontWeight="700" fill="#7fa9c6" style={{ letterSpacing: "0.3em" }}>
            OCÉAN ATLANTIQUE
          </text>

          {/* Épingle de la boutique */}
          <g transform={`translate(${map.pin.x} ${map.pin.y})`}>
            <circle r="7" fill={primary} opacity="0.25">
              <animate attributeName="r" values="7;22;7" dur="2.4s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.35;0;0.35" dur="2.4s" repeatCount="indefinite" />
            </circle>
            <ellipse cx="0" cy="1" rx="5" ry="1.8" fill="#000" opacity="0.18" />
            <g filter={`url(#shadow${uid})`}>
              <path d="M0 0 C-2 -6 -9 -10 -9 -17 A9 9 0 1 1 9 -17 C9 -10 2 -6 0 0Z" fill={primary} />
              <circle cx="0" cy="-17" r="3.6" fill="#fff" />
            </g>
            <g transform={`translate(${bubbleLeft ? -14 : 14} -24)`}>
              <rect
                x={bubbleLeft ? -112 : 0}
                y="-11"
                width="112"
                height="20"
                rx="10"
                fill="#ffffff"
                filter={`url(#shadow${uid})`}
              />
              <text
                x={bubbleLeft ? -56 : 56}
                y="2.6"
                textAnchor="middle"
                fontSize="9"
                fontWeight="800"
                fill="#1d1d1f"
              >
                {String(business.name || "").slice(0, 20)}
              </text>
            </g>
          </g>

          {/* Mini-carte du Sénégal */}
          <g transform={`translate(${W - INSET_W - 10} 10)`}>
            <rect x="-5" y="-5" width={INSET_W + 10} height={INSET_H + 16} rx="9" fill="#ffffff" opacity="0.94" filter={`url(#shadow${uid})`} />
            <path d={map.senegal} fill="#eef3e6" stroke="#b7c7a2" strokeWidth="0.8" strokeLinejoin="round" />
            <path d={map.gambia} fill="#f6f5f1" stroke="#b7c7a2" strokeWidth="0.6" />
            <rect
              x={map.inset.frame.x}
              y={map.inset.frame.y}
              width={map.inset.frame.w}
              height={map.inset.frame.h}
              fill="none"
              stroke={primary}
              strokeWidth="0.9"
            />
            <circle cx={map.inset.x} cy={map.inset.y} r="2.6" fill={primary} stroke="#fff" strokeWidth="0.9" />
            <text x={INSET_W / 2} y={INSET_H + 8} textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#6f7a63" style={{ letterSpacing: "0.18em" }}>
              SÉNÉGAL
            </text>
          </g>

          {/* Échelle */}
          <g transform={`translate(${W - 80} ${H - 14})`}>
            <rect x="0" y="0" width="60" height="3" rx="1.5" fill="#ffffff" opacity="0.9" />
            <rect x="0" y="0" width="30" height="3" rx="1.5" fill="#7fa9c6" />
            <text x="62" y="4" fontSize="7" fontWeight="700" fill="#5f87a3">
              {map.scaleKm >= 1 ? `${Math.round(map.scaleKm)} km` : `${Math.round(map.scaleKm * 1000)} m`}
            </text>
          </g>
        </svg>
      </a>

      <div className="flex items-center gap-3 px-4 py-3.5">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[12.5px] font-bold" style={{ color: theme?.text }}>
            {position.area || "Dakar"}
            {!position.exact && <span className="font-semibold text-muted-foreground"> · position approximative</span>}
          </span>
          <span className="block truncate text-[11.5px] text-muted-foreground">{placeLine}</span>
        </span>
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          onClick={onTrack}
          className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-[12px] font-bold text-white shadow-sm transition-transform active:scale-[0.97]"
          style={{ background: primary }}
        >
          <Navigation className="h-3.5 w-3.5" /> Itinéraire
        </a>
      </div>
    </section>
  );
}

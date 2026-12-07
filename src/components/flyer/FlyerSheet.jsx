import { useMemo } from "react";
import FlyerAppIcon from "@/components/flyer/FlyerAppIcon";
import { qrDataUrl } from "@/lib/qr-image";
import { DEFAULT_FLYER_MESSAGE, DEFAULT_FLYER_PHONE } from "@/lib/flyer-data";

const RED = "#E5242A";
const DARK_RED = "#AE1017";

// Logos des applications, toujours les mêmes, très lisibles.
const APPS = ["whatsapp", "facebook", "instagram", "tiktok", "youtube"];

const QR_CARD = { left: 262, top: 388, width: 500, height: 464 };
const QR_SIZE = 356;
const TILE = 100;
const TILE_GAP = 30;

function QrImage({ value, size, resolution = 1024 }) {
  const src = useMemo(() => qrDataUrl(value, resolution), [value, resolution]);
  if (!src) return <div style={{ width: size, height: size, background: "#FFFFFF" }} />;
  return <img src={src} alt="" style={{ display: "block", width: size, height: size }} />;
}

function QrGlyph() {
  return (
    <span style={{ position: "relative", display: "block", width: 56, height: 56, borderRadius: 14, background: RED, flexShrink: 0 }}>
      <span style={{ position: "absolute", left: 12, top: 12, width: 13, height: 13, background: "#FFFFFF", borderRadius: 3 }} />
      <span style={{ position: "absolute", left: 31, top: 12, width: 13, height: 13, background: "#FFFFFF", borderRadius: 3 }} />
      <span style={{ position: "absolute", left: 12, top: 31, width: 13, height: 13, background: "#FFFFFF", borderRadius: 3 }} />
      <span style={{ position: "absolute", left: 31, top: 31, width: 13, height: 13, background: "rgba(255,255,255,.55)", borderRadius: 3 }} />
    </span>
  );
}

function Sparkle({ left, top, size, opacity = 0.22 }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      style={{ position: "absolute", left, top, opacity }}
      aria-hidden="true"
    >
      <path d="M12 0l2.7 9.3L24 12l-9.3 2.7L12 24l-2.7-9.3L0 12l9.3-2.7z" fill={RED} />
    </svg>
  );
}

function corner(edges) {
  return {
    position: "absolute",
    width: 44,
    height: 44,
    borderLeft: edges.includes("left") ? `6px solid ${RED}` : undefined,
    borderRight: edges.includes("right") ? `6px solid ${RED}` : undefined,
    borderTop: edges.includes("top") ? `6px solid ${RED}` : undefined,
    borderBottom: edges.includes("bottom") ? `6px solid ${RED}` : undefined,
    borderRadius: 10,
  };
}

const BRACKETS = [
  { style: corner(["left", "top"]), left: QR_CARD.left - 6, top: QR_CARD.top - 6 },
  { style: corner(["right", "top"]), left: QR_CARD.left + QR_CARD.width - 38, top: QR_CARD.top - 6 },
  { style: corner(["left", "bottom"]), left: QR_CARD.left - 6, top: QR_CARD.top + QR_CARD.height - 38 },
  { style: corner(["right", "bottom"]), left: QR_CARD.left + QR_CARD.width - 38, top: QR_CARD.top + QR_CARD.height - 38 },
];

const TILES_WIDTH = APPS.length * TILE + (APPS.length - 1) * TILE_GAP;
const TILES_LEFT = (1024 - TILES_WIDTH) / 2;

/**
 * Flyer officiel Saly Boutik — un seul design pour tous les commerçants.
 * Variables : le nom de la boutique, son QR central, le téléphone commercial
 * et le message destiné aux futurs commerçants.
 * Canevas : 1024 x 1536 (2:3), toutes les mesures en pixels de base.
 */
export default function FlyerSheet({
  name,
  qrValue,
  smallQrValue,
  phone = DEFAULT_FLYER_PHONE,
  message = DEFAULT_FLYER_MESSAGE,
  qrResolution = 1024,
}) {
  const shop = (name || "VOTRE BOUTIQUE").trim();
  const nameSize = shop.length > 30 ? 32 : shop.length > 22 ? 38 : 44;

  return (
    <div
      style={{
        position: "relative",
        width: 1024,
        height: 1536,
        background: "#FFFFFF",
        overflow: "hidden",
        fontFamily: "var(--font-body)",
      }}
    >
      {/* ---- Bandeau ---- */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: 1024,
          height: 300,
          background: `linear-gradient(150deg,#FF5252 0%,${RED} 46%,${DARK_RED} 100%)`,
          borderBottomLeftRadius: "50% 72px",
          borderBottomRightRadius: "50% 72px",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: 1024,
            height: 300,
            backgroundImage:
              "linear-gradient(rgba(255,255,255,.16) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.16) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
          }}
        />
        {/* Halos décoratifs */}
        <span style={{ position: "absolute", left: 742, top: -96, width: 320, height: 320, borderRadius: 999, border: "30px solid rgba(255,255,255,.09)" }} />
        <span style={{ position: "absolute", left: 846, top: -30, width: 170, height: 170, borderRadius: 999, border: "20px solid rgba(255,255,255,.07)" }} />
        <span style={{ position: "absolute", left: -70, top: 176, width: 190, height: 190, borderRadius: 999, border: "22px solid rgba(255,255,255,.07)" }} />
      </div>

      {/* Carte logo Saly Boutik */}
      <div
        style={{
          position: "absolute",
          left: 64,
          top: 54,
          width: 896,
          height: 180,
          borderRadius: 24,
          background: "#FFFFFF",
          boxShadow: "0 20px 44px rgba(0,0,0,.18)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <QrGlyph />
          <span style={{ fontFamily: "var(--font-display)", fontSize: 60, fontWeight: 800, letterSpacing: -2, lineHeight: 1, color: "#111111" }}>
            SALY
          </span>
          <span
            style={{
              fontFamily: "var(--font-display)",
              fontSize: 42,
              fontWeight: 800,
              lineHeight: 1,
              color: "#FFFFFF",
              background: RED,
              padding: "7px 15px",
              borderRadius: 12,
            }}
          >
            QR
          </span>
        </div>
        <p style={{ margin: 0, fontSize: 24, fontWeight: 500, color: "#4B5563" }}>Ta boutique en une page.</p>
      </div>

      {/* ---- Nom de la boutique ---- */}
      <div
        style={{
          position: "absolute",
          left: 92,
          top: 252,
          width: 840,
          height: 124,
          borderRadius: 26,
          background: "linear-gradient(180deg,#FFFFFF 0%,#FFFAFA 100%)",
          border: "2px solid #FBE3E4",
          boxShadow: "0 18px 36px rgba(17,17,17,.08)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 9,
          boxSizing: "border-box",
          padding: "0 34px",
        }}
      >
        <span style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ width: 26, height: 2, borderRadius: 2, background: "#F3B6B8" }} />
          <span
            style={{
              fontFamily: "var(--font-display)",
              fontSize: 14,
              fontWeight: 800,
              letterSpacing: 4,
              color: RED,
              textTransform: "uppercase",
            }}
          >
            Scannez pour découvrir
          </span>
          <span style={{ width: 26, height: 2, borderRadius: 2, background: "#F3B6B8" }} />
        </span>
        <span
          style={{
            display: "block",
            maxWidth: 772,
            overflow: "hidden",
            whiteSpace: "nowrap",
            textOverflow: "ellipsis",
            fontFamily: "var(--font-display)",
            fontSize: nameSize,
            fontWeight: 800,
            letterSpacing: -0.6,
            lineHeight: 1.05,
            color: "#111111",
          }}
        >
          {shop}
        </span>
      </div>

      {/* Halo derrière le QR */}
      <div
        style={{
          position: "absolute",
          left: 202,
          top: 328,
          width: 620,
          height: 620,
          borderRadius: 999,
          background: "radial-gradient(circle, rgba(229,36,42,.12) 0%, rgba(229,36,42,0) 68%)",
        }}
      />

      {/* ---- QR code principal (seul bloc variable du design) ---- */}
      <div
        style={{
          position: "absolute",
          left: QR_CARD.left,
          top: QR_CARD.top,
          width: QR_CARD.width,
          height: QR_CARD.height,
          borderRadius: 40,
          background: "linear-gradient(180deg,#FFF8F8 0%,#FFF1F1 100%)",
          border: "1px solid #FBDDDF",
          boxShadow: "0 24px 48px rgba(229,36,42,.12), inset 0 1px 0 #FFFFFF",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ width: QR_SIZE, height: QR_SIZE, background: "#FFFFFF", borderRadius: 10, padding: 8, boxSizing: "content-box", boxShadow: "0 8px 18px rgba(17,17,17,.06)" }}>
          <QrImage value={qrValue} size={QR_SIZE} resolution={qrResolution} />
        </div>
      </div>
      {BRACKETS.map((b, i) => (
        <span key={i} style={{ ...b.style, left: b.left, top: b.top }} />
      ))}

      {/* Sceau « scanner » */}
      <div
        style={{
          position: "absolute",
          left: 512 - 42,
          top: QR_CARD.top + QR_CARD.height - 42,
          width: 72,
          height: 72,
          borderRadius: 999,
          background: `linear-gradient(150deg,#FF5252 0%,${RED} 60%,${DARK_RED} 100%)`,
          border: "6px solid #FFFFFF",
          boxSizing: "content-box",
          boxShadow: "0 12px 26px rgba(229,36,42,.35)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3" />
          <path d="M3.5 12h17" />
        </svg>
      </div>

      {/* ---- Logos des applications ---- */}
      <p
        style={{
          position: "absolute",
          left: 0,
          top: 906,
          width: 1024,
          margin: 0,
          textAlign: "center",
          fontFamily: "var(--font-display)",
          fontSize: 17,
          fontWeight: 800,
          letterSpacing: 3.4,
          color: "#9CA3AF",
          textTransform: "uppercase",
        }}
      >
        Retrouvez-nous aussi sur
      </p>
      <div style={{ position: "absolute", left: TILES_LEFT, top: 938, display: "flex", gap: TILE_GAP }}>
        {APPS.map((app) => (
          <FlyerAppIcon key={app} name={app} size={TILE} />
        ))}
      </div>

      {/* ---- Message client : scannez ---- */}
      <div
        style={{
          position: "absolute",
          left: 152,
          top: 1058,
          width: 720,
          height: 124,
          borderRadius: 30,
          background: `linear-gradient(120deg,#FF4747 0%,${RED} 55%,${DARK_RED} 100%)`,
          boxShadow: "0 20px 40px rgba(229,36,42,.30)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
          boxSizing: "border-box",
          padding: "0 26px",
          overflow: "hidden",
        }}
      >
        <span style={{ position: "absolute", left: 596, top: -40, width: 150, height: 150, borderRadius: 999, border: "18px solid rgba(255,255,255,.10)" }} />
        <span style={{ position: "relative", fontFamily: "var(--font-display)", fontSize: 42, fontWeight: 800, color: "#FFFFFF", letterSpacing: -0.5, lineHeight: 1 }}>
          Scannez ce code
        </span>
        <span
          style={{
            position: "relative",
            display: "block",
            maxWidth: 668,
            overflow: "hidden",
            whiteSpace: "nowrap",
            textOverflow: "ellipsis",
            fontSize: 23,
            fontWeight: 600,
            color: "rgba(255,255,255,.94)",
            lineHeight: 1.2,
          }}
        >
          et découvrez {shop}
        </span>
      </div>

      {/* Éclats décoratifs */}
      <Sparkle left={132} top={330} size={22} opacity={0.18} />
      <Sparkle left={884} top={348} size={28} opacity={0.14} />
      <Sparkle left={906} top={1042} size={18} opacity={0.16} />
      <Sparkle left={100} top={1024} size={24} opacity={0.14} />

      {/* ---- Pied de page ---- */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 1204,
          width: 1024,
          height: 332,
          background: `linear-gradient(160deg,${RED} 0%,#C41E25 60%,${DARK_RED} 100%)`,
          borderTopLeftRadius: "50% 60px",
          borderTopRightRadius: "50% 60px",
          overflow: "hidden",
        }}
      >
        <span style={{ position: "absolute", left: -80, top: 96, width: 260, height: 260, borderRadius: 999, border: "26px solid rgba(255,255,255,.06)" }} />
      </div>
      <span style={{ position: "absolute", left: 706, top: 1486, width: 0, height: 0, borderLeft: "14px solid transparent", borderRight: "14px solid transparent", borderBottom: `20px solid rgba(255,255,255,.35)`, transform: "rotate(180deg)" }} />
      <span style={{ position: "absolute", left: 744, top: 1492, width: 0, height: 0, borderLeft: "10px solid transparent", borderRight: "10px solid transparent", borderBottom: "14px solid rgba(255,255,255,.22)", transform: "rotate(180deg)" }} />

      {/* Téléphone commercial (administrable) */}
      <div
        style={{
          position: "absolute",
          left: 56,
          top: 1286,
          width: 430,
          height: 84,
          borderRadius: 42,
          background: "#FFFFFF",
          display: "flex",
          alignItems: "center",
          gap: 14,
          padding: "0 26px",
          boxSizing: "border-box",
          boxShadow: "0 12px 24px rgba(0,0,0,.14)",
        }}
      >
        <span
          style={{
            width: 34,
            height: 34,
            borderRadius: 999,
            background: RED,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <svg viewBox="0 0 24 24" width="19" height="19" fill="#FFFFFF" aria-hidden="true">
            <path d="M6.6 10.8c1.2 2.4 3.2 4.4 5.6 5.6l1.9-1.9c.3-.3.7-.4 1.1-.3 1.2.4 2.5.6 3.8.6.6 0 1 .4 1 1V19c0 .6-.4 1-1 1C10.6 20 4 13.4 4 5c0-.6.4-1 1-1h3.2c.6 0 1 .4 1 1 0 1.3.2 2.6.6 3.8.1.4 0 .8-.3 1.1l-1.9 1.9z" />
          </svg>
        </span>
        <span style={{ fontFamily: "var(--font-display)", fontSize: 34, fontWeight: 800, color: "#111111", letterSpacing: 0.5 }}>
          {phone}
        </span>
      </div>

      {/* Message pour les futurs commerçants */}
      <p
        style={{
          position: "absolute",
          left: 56,
          top: 1390,
          width: 660,
          margin: 0,
          fontSize: 21,
          lineHeight: 1.5,
          fontWeight: 500,
          color: "rgba(255,255,255,.94)",
        }}
      >
        {message}
      </p>

      {/* Mini QR fixe Saly Boutik */}
      <div
        style={{
          position: "absolute",
          left: 796,
          top: 1286,
          width: 172,
          height: 172,
          borderRadius: 18,
          background: "#FFFFFF",
          padding: 14,
          boxSizing: "border-box",
          boxShadow: "0 12px 24px rgba(0,0,0,.16)",
        }}
      >
        <QrImage value={smallQrValue} size={144} resolution={Math.min(qrResolution, 512)} />
      </div>
      <p style={{ position: "absolute", left: 796, top: 1468, width: 172, margin: 0, textAlign: "center", fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 800, color: "#FFFFFF", letterSpacing: 0.5 }}>
        Saly Boutik
      </p>
    </div>
  );
}

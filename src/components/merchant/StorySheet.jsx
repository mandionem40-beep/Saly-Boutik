import { useMemo } from "react";
import { qrDataUrl } from "@/lib/qr-image";

const RED = "#E5242A";

/**
 * Visuel vertical 9:16 (1080 x 1920) prêt à publier en story WhatsApp :
 * nom, logo, couverture, QR Code du commerce et lien de la page.
 */
export default function StorySheet({ business, qrValue, pageUrl }) {
  const qr = useMemo(() => (qrValue ? qrDataUrl(qrValue, 640) : ""), [qrValue]);
  const name = business?.name || "Ma boutique";

  return (
    <div
      style={{
        position: "relative",
        width: 1080,
        height: 1920,
        overflow: "hidden",
        background: `linear-gradient(160deg,#1A1A1A 0%,#111111 55%,#2A0A0C 100%)`,
        fontFamily: "var(--font-body)",
      }}
    >
      {business?.cover_image && (
        <img
          src={business.cover_image}
          alt=""
          crossOrigin="anonymous"
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.55 }}
        />
      )}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, rgba(0,0,0,.62) 0%, rgba(0,0,0,.20) 34%, rgba(0,0,0,.72) 68%, rgba(0,0,0,.94) 100%)",
        }}
      />

      <div style={{ position: "absolute", left: 72, top: 72, display: "flex", alignItems: "center", gap: 16 }}>
        <span
          style={{
            width: 56,
            height: 56,
            borderRadius: 16,
            background: RED,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#FFFFFF",
            fontFamily: "var(--font-display)",
            fontSize: 22,
            fontWeight: 800,
          }}
        >
          SQ
        </span>
        <span style={{ fontFamily: "var(--font-display)", fontSize: 30, fontWeight: 800, color: "#FFFFFF", letterSpacing: 1 }}>
          Saly Boutik
        </span>
      </div>

      <div style={{ position: "absolute", left: 72, right: 72, bottom: 560 }}>
        {business?.logo && (
          <img
            src={business.logo}
            alt=""
            crossOrigin="anonymous"
            style={{
              width: 190,
              height: 190,
              borderRadius: 999,
              objectFit: "cover",
              border: "8px solid #FFFFFF",
              boxShadow: "0 24px 60px rgba(0,0,0,.55)",
            }}
          />
        )}
        <p
          style={{
            margin: business?.logo ? "34px 0 0" : 0,
            fontFamily: "var(--font-display)",
            fontSize: name.length > 22 ? 68 : 86,
            lineHeight: 1.05,
            fontWeight: 800,
            letterSpacing: -2,
            color: "#FFFFFF",
          }}
        >
          {name}
        </p>
        <p style={{ margin: "18px 0 0", fontSize: 34, fontWeight: 500, color: "rgba(255,255,255,.86)" }}>
          Découvrez notre boutique
        </p>
        <span
          style={{
            display: "inline-block",
            marginTop: 26,
            padding: "14px 28px",
            borderRadius: 999,
            background: RED,
            color: "#FFFFFF",
            fontFamily: "var(--font-display)",
            fontSize: 28,
            fontWeight: 800,
          }}
        >
          Scannez le QR Code
        </span>
      </div>

      <div
        style={{
          position: "absolute",
          left: 72,
          right: 72,
          bottom: 96,
          display: "flex",
          alignItems: "center",
          gap: 36,
          padding: 34,
          borderRadius: 36,
          background: "rgba(255,255,255,.10)",
          border: "1px solid rgba(255,255,255,.18)",
        }}
      >
        <div style={{ background: "#FFFFFF", borderRadius: 22, padding: 16, flexShrink: 0 }}>
          {qr ? (
            <img src={qr} alt="" style={{ display: "block", width: 260, height: 260 }} />
          ) : (
            <div style={{ width: 260, height: 260, background: "#F1F2F4" }} />
          )}
        </div>
        <div style={{ minWidth: 0 }}>
          <p style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: 2, color: "rgba(255,255,255,.6)" }}>NOTRE PAGE</p>
          <p
            style={{
              margin: "10px 0 0",
              fontFamily: "var(--font-display)",
              fontSize: 30,
              fontWeight: 800,
              color: "#FFFFFF",
              wordBreak: "break-all",
              lineHeight: 1.25,
            }}
          >
            {String(pageUrl || "").replace(/^https?:\/\//, "")}
          </p>
        </div>
      </div>
    </div>
  );
}

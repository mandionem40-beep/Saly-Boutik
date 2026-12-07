import FlyerSheet from "@/components/flyer/FlyerSheet";

const BASE_WIDTH = 1024;
const BASE_HEIGHT = 1536;

/** Preview of the official flyer, scaled to the requested width. */
export default function FlyerScaled({ width = 300, className, ...props }) {
  const k = width / BASE_WIDTH;
  return (
    <div
      className={className}
      style={{ width, height: Math.round(BASE_HEIGHT * k), overflow: "hidden", borderRadius: 10 }}
    >
      <div style={{ width: BASE_WIDTH, height: BASE_HEIGHT, transform: `scale(${k})`, transformOrigin: "top left" }}>
        <FlyerSheet {...props} />
      </div>
    </div>
  );
}

// Rangée d'étiquettes qui défile sans fin, en CSS seul. Les copies sont ignorées par les lecteurs d'écran.
export default function Marquee({ children, reverse = false }) {
  return (
    <div className="marquee">
      {[0, 1, 2].map((copy) => (
        <div key={copy} aria-hidden={copy > 0 || undefined} className={`marquee-group ${reverse ? "is-reverse" : ""}`}>
          {children}
        </div>
      ))}
    </div>
  );
}

import { Fragment, useEffect, useRef, useState } from "react";

/**
 * Titre animé mot par mot : chaque mot apparaît en cascade dès que le titre
 * entre dans l'écran. `shimmerLast` fait briller le dernier mot du titre.
 */
export default function AnimatedHeading({ lines = [], className, delay = 0, step = 60, shimmerLast = false }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setShown(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  let order = 0;

  return (
    <span ref={ref} className={className}>
      {lines.map((line, li) => {
        const words = line.split(" ").filter(Boolean);
        return (
          <span key={li} className="block">
            {words.map((word, wi) => {
              const index = order++;
              const shimmer = shimmerLast && li === lines.length - 1 && wi === words.length - 1;
              return (
                <Fragment key={`${li}-${wi}`}>
                  <span
                    className={`word-in inline-block ${shown ? "is-shown" : ""}`}
                    style={{ animationDelay: `${delay + index * step}ms` }}
                  >
                    <span className={shimmer ? "text-shimmer" : undefined}>{word}</span>
                  </span>
                  {wi < words.length - 1 ? " " : null}
                </Fragment>
              );
            })}
          </span>
        );
      })}
    </span>
  );
}

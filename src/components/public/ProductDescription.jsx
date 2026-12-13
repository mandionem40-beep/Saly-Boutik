import { useMemo, useState } from "react";
import { AlertTriangle, Check, ChevronDown, FlaskConical, Info, ListChecks, Sparkles, Target } from "lucide-react";
import { listItems, parseDescription } from "@/lib/product-description";

const STYLE = {
  benefits: { icon: Sparkles, tone: "#16A34A", bg: "#F0FDF4" },
  for: { icon: Target, tone: null, bg: null },
  composition: { icon: FlaskConical, tone: "#7C3AED", bg: "#F5F3FF" },
  usage: { icon: ListChecks, tone: "#0369A1", bg: "#F0F9FF" },
  caution: { icon: AlertTriangle, tone: "#B45309", bg: "#FFFBEB" },
  info: { icon: Info, tone: "#475569", bg: "#F8FAFC" },
};

const sentences = (text) =>
  String(text || "")
    .split(/(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-Ý0-9])/)
    .map((s) => s.trim())
    .filter(Boolean);

function SectionTitle({ icon: Icon, label, color }) {
  return (
    <p className="flex items-center gap-2 text-[12.5px] font-extrabold" style={{ color }}>
      <span className="flex h-7 w-7 items-center justify-center rounded-lg" style={{ background: `${color}1A` }}>
        <Icon className="h-4 w-4" />
      </span>
      {label}
    </p>
  );
}

function Section({ section, theme, index }) {
  const style = STYLE[section.kind] || STYLE.info;
  const color = style.tone || theme.primary;
  const text = section.lines.join(" ");
  const chips = section.kind === "composition" && !section.bullets.length ? listItems(text) : null;
  const steps = section.kind === "usage" && !section.bullets.length ? sentences(text) : [];

  return (
    <div className="sb-desc-section rounded-2xl p-3.5" style={{ background: style.bg || `${theme.primary}0D`, "--d": index }}>
      <SectionTitle icon={style.icon} label={section.label} color={color} />

      {section.bullets.length ? (
        <ul className="mt-2.5 space-y-1.5">
          {section.bullets.map((item) => (
            <li key={item} className="flex items-start gap-2 text-[13px] leading-snug" style={{ color: theme.text }}>
              <span className="mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full text-white" style={{ background: color }}>
                <Check className="h-3 w-3" strokeWidth={3} />
              </span>
              <span className="min-w-0 break-words [overflow-wrap:anywhere]">{item}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {chips ? (
        <ul className="mt-2.5 flex flex-wrap gap-1.5">
          {chips.map((chip) => (
            <li key={chip} className="rounded-full bg-white px-2.5 py-1 text-[11.5px] font-semibold" style={{ color, border: `1px solid ${color}33` }}>
              {chip}
            </li>
          ))}
        </ul>
      ) : steps.length > 1 ? (
        <ol className="mt-2.5 space-y-2">
          {steps.map((step, i) => (
            <li key={step} className="flex items-start gap-2.5 text-[13px] leading-snug" style={{ color: theme.text }}>
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[10.5px] font-extrabold" style={{ color, border: `1px solid ${color}55` }}>
                {i + 1}
              </span>
              <span className="min-w-0 break-words [overflow-wrap:anywhere]">{step.charAt(0).toUpperCase() + step.slice(1)}</span>
            </li>
          ))}
        </ol>
      ) : text ? (
        <p className="mt-2 break-words text-[13px] leading-relaxed [overflow-wrap:anywhere]" style={{ color: theme.text }}>
          {text.charAt(0).toUpperCase() + text.slice(1)}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Description produit lisible d'un coup d'œil : accroche, « Idéal pour » en
 * pastilles, puis les rubriques (bienfaits, composition, utilisation,
 * précautions) en sections colorées. Un texte libre garde une mise en page
 * aérée avec « Lire la suite ».
 */
export default function ProductDescription({ product, theme }) {
  const parsed = useMemo(() => parseDescription(product?.description, product?.name), [product?.description, product?.name]);
  const [open, setOpen] = useState(false);
  if (!product?.description) return null;

  const forSection = parsed.sections.find((s) => s.kind === "for");
  const forChips = forSection ? listItems(forSection.lines.join(" ")) || forSection.bullets : null;
  const rest = parsed.sections.filter((s) => s !== forSection || !forChips?.length);
  const limit = 4;
  const shown = open ? rest : rest.slice(0, limit);
  const introText = parsed.intro.join("\n");
  const longPlain = !parsed.structured && introText.length > 420;

  return (
    <div
      className="sb-rise overflow-hidden rounded-[22px] bg-white shadow-[0_18px_44px_-34px_rgba(17,17,17,0.8)]"
      style={{ border: `1px solid ${theme.primary}1F`, "--d": 2 }}
    >
      <div className="h-1 w-full" style={{ background: `linear-gradient(90deg, ${theme.primary}, ${theme.primary}33)` }} />
      <div className="p-4">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted-foreground">À propos du produit</p>

        {introText ? (
          <div className="relative">
            <p
              className={`mt-2 whitespace-pre-line break-words text-[14px] leading-relaxed [overflow-wrap:anywhere] ${
                longPlain && !open ? "max-h-[9.5em] overflow-hidden" : ""
              }`}
              style={{ color: theme.text }}
            >
              {introText}
            </p>
            {longPlain && !open ? (
              <span className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-white to-transparent" />
            ) : null}
          </div>
        ) : null}

        {forChips?.length ? (
          <div className="mt-3">
            <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide" style={{ color: theme.primary }}>
              <Target className="h-3.5 w-3.5" /> {forSection.label || "Idéal pour"}
            </p>
            <ul className="mt-1.5 flex flex-wrap gap-1.5">
              {forChips.map((chip) => (
                <li
                  key={chip}
                  className="rounded-full px-2.5 py-1 text-[12px] font-bold"
                  style={{ background: `${theme.primary}14`, color: theme.primary }}
                >
                  {chip}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {shown.length ? (
          <div className="mt-3.5 space-y-2.5">
            {shown.map((section, i) => (
              <Section key={`${section.kind}-${section.label}-${i}`} section={section} theme={theme} index={i} />
            ))}
          </div>
        ) : null}

        {rest.length > limit || longPlain ? (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="mt-3 inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-xl text-[12.5px] font-bold"
            style={{ background: `${theme.primary}10`, color: theme.primary }}
          >
            {open ? "Réduire" : longPlain ? "Lire la suite" : `Voir toute la description (${rest.length - limit} de plus)`}
            <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
          </button>
        ) : null}
      </div>
    </div>
  );
}

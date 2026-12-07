export default function FunnelChart({ steps = [], empty = "Aucune donnée disponible sur cette période." }) {
  if (!steps.length || (steps[0]?.value || 0) === 0) {
    return <p className="text-[12.5px] text-muted-foreground">{empty}</p>;
  }

  return (
    <ol className="space-y-3">
      {steps.map((step, index) => (
        <li key={step.label}>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[12px] font-semibold text-[#111]">
              {index + 1}. {step.label}
            </span>
            <span className="shrink-0 text-[12px] font-bold text-[#111]">{Number(step.value).toLocaleString("fr-FR")}</span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#F1F2F4]">
            <div className="h-full rounded-full bg-[#E5242A]" style={{ width: `${Math.max(step.value > 0 ? 3 : 0, step.pct)}%` }} />
          </div>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[10.5px] text-muted-foreground">
            <span>{step.pct}% du départ</span>
            {index > 0 && <span>Conversion : {step.conversion}%</span>}
            {index > 0 && step.drop > 0 && (
              <span className="font-semibold text-[#B45309]">
                {step.drop} abandon(s) · {step.dropRate}%
              </span>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

import { cn } from "@/lib/utils";

export default function MetricCard({ label, value, hint, delta, icon: Icon, tone = "default" }) {
  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[10.5px] font-semibold uppercase leading-tight tracking-wide text-muted-foreground">{label}</p>
        {Icon && (
          <span
            className={cn(
              "flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
              tone === "primary" ? "bg-[#FDECEC] text-[#E5242A]" : "bg-[#F8F9FA] text-[#111]"
            )}
          >
            <Icon className="h-3.5 w-3.5" />
          </span>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <p className="min-w-0 break-words font-display text-[23px] font-extrabold leading-tight text-[#111]">{value}</p>
        {typeof delta === "number" && Number.isFinite(delta) && (
          <span className={cn("text-[11px] font-bold", delta > 0 ? "text-[#166534]" : delta < 0 ? "text-[#B91C1C]" : "text-muted-foreground")}>
            {delta > 0 ? "+" : ""}
            {delta}%
          </span>
        )}
      </div>
      {hint && <p className="mt-1.5 text-[11px] leading-snug text-muted-foreground">{hint}</p>}
    </div>
  );
}

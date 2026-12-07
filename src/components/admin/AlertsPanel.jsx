import { AlertTriangle, Info } from "lucide-react";
import { cn } from "@/lib/utils";

export default function AlertsPanel({ alerts = [] }) {
  if (!alerts.length) return null;

  return (
    <section className="mt-4 space-y-2">
      {alerts.map((alert) => {
        const critical = alert.level === "critical";
        const warning = alert.level === "warning";
        return (
          <div
            key={alert.id}
            className={cn(
              "flex items-start gap-3 rounded-xl border px-4 py-3",
              critical ? "border-[#FECACA] bg-[#FEF2F2]" : warning ? "border-[#FDE68A] bg-[#FFFBEB]" : "border-[#E5E7EB] bg-white"
            )}
          >
            <span
              className={cn(
                "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md",
                critical ? "bg-[#FEE2E2] text-[#B91C1C]" : warning ? "bg-[#FEF3C7] text-[#92400E]" : "bg-[#F1F2F4] text-[#111]"
              )}
            >
              {critical || warning ? <AlertTriangle className="h-3.5 w-3.5" /> : <Info className="h-3.5 w-3.5" />}
            </span>
            <div className="min-w-0">
              <p className="text-[12.5px] font-bold text-[#111]">{alert.title}</p>
              <p className="text-[11.5px] leading-snug text-muted-foreground">{alert.description}</p>
            </div>
          </div>
        );
      })}
    </section>
  );
}

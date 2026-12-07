import MetricCard from "@/components/admin/MetricCard";
import { cn } from "@/lib/utils";

const GRID = {
  3: "grid-cols-2 sm:grid-cols-3",
  4: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4",
  6: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-6",
};

export default function KpiSection({ title, hint, items = [], columns = 3 }) {
  return (
    <section className="mt-6">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="font-display text-sm font-extrabold text-[#111]">{title}</h2>
        {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
      </div>
      <div className={cn("grid gap-3", GRID[columns] || GRID[3])}>
        {items.map((item) => (
          <MetricCard key={item.label} {...item} />
        ))}
      </div>
    </section>
  );
}

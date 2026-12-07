export default function ChartCard({ title, hint, action, children, className = "" }) {
  return (
    <div className={`rounded-xl border border-[#E5E7EB] bg-white p-4 ${className}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-display text-[13px] font-bold text-[#111]">{title}</p>
          {hint && <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{hint}</p>}
        </div>
        {action}
      </div>
      <div className="mt-3">{children}</div>
    </div>
  );
}

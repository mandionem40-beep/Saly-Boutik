export default function BarList({ items = [], empty = "Aucune donnée disponible.", format, suffix = "" }) {
  if (!items.length) return <p className="text-[12.5px] text-muted-foreground">{empty}</p>;

  const max = Math.max(1, ...items.map((item) => item.value || 0));

  return (
    <ul className="space-y-2.5">
      {items.map((item) => (
        <li key={item.key ?? item.label}>
          <div className="flex items-center justify-between gap-2 text-[12px]">
            <span className="truncate font-medium text-[#111]">{item.label}</span>
            <span className="shrink-0 text-muted-foreground">
              {format ? format(item.value) : `${Number(item.value).toLocaleString("fr-FR")}${suffix}`}
            </span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#F1F2F4]">
            <div className="h-full rounded-full bg-[#E5242A]" style={{ width: `${Math.max(2, ((item.value || 0) / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

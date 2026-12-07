export default function EmptyState({ title, description, action }) {
  return (
    <div className="rounded-xl border border-dashed border-[#E5E7EB] bg-white px-6 py-12 text-center">
      <p className="font-display text-base font-bold text-[#111]">{title}</p>
      {description && <p className="mx-auto mt-1.5 max-w-md text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

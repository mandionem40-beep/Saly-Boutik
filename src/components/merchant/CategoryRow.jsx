import { ArrowDown, ArrowUp, Pencil, Trash2 } from "lucide-react";
import { iconForCategory } from "@/lib/category-icons";
import { cn } from "@/lib/utils";

/** Une catégorie : image (ou icône), visibilité, ordre, modification, suppression. */
export default function CategoryRow({
  category,
  count = 0,
  first,
  last,
  busy,
  onEdit,
  onDelete,
  onToggle,
  onMove,
}) {
  const Icon = iconForCategory(category.name);
  const active = category.active !== false;

  return (
    <li className="rounded-xl border border-[#E5E7EB] bg-white p-3">
      <div className="flex items-center gap-3">
        <span className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[#FDECEC]">
          {category.image ? (
            <img src={category.image} alt="" className="h-full w-full object-cover" loading="lazy" />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-[#E5242A]">
              <Icon className="h-5 w-5" />
            </span>
          )}
        </span>

        <div className="min-w-0 flex-1">
          <p className={cn("truncate text-[13px] font-bold", active ? "text-[#111]" : "text-[#9CA3AF]")}>
            {category.name}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {count} produit{count > 1 ? "s" : ""} · {active ? "visible" : "masquée"}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onMove(-1)}
            disabled={first || busy}
            aria-label="Monter"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E5E7EB] text-[#111] disabled:opacity-30"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onMove(1)}
            disabled={last || busy}
            aria-label="Descendre"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E5E7EB] text-[#111] disabled:opacity-30"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex min-h-8 items-center gap-1 rounded-md border border-[#E5E7EB] px-2 text-[11px] font-semibold text-[#111]"
        >
          <Pencil className="h-3 w-3" /> Modifier
        </button>
        <button
          type="button"
          onClick={onToggle}
          disabled={busy}
          className={cn(
            "inline-flex min-h-8 items-center rounded-md border px-2 text-[11px] font-semibold",
            active ? "border-[#E5E7EB] text-[#4A4A4A]" : "border-[#BBF7D0] text-[#166534]"
          )}
        >
          {active ? "Désactiver" : "Activer"}
        </button>
        <button
          type="button"
          onClick={onDelete}
          disabled={busy}
          className="inline-flex min-h-8 items-center gap-1 rounded-md border border-[#E5E7EB] px-2 text-[11px] font-semibold text-[#991B1B]"
        >
          <Trash2 className="h-3 w-3" /> Supprimer
        </button>
      </div>
    </li>
  );
}

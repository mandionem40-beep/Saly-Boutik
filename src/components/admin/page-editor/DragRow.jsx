import { useState } from "react";
import { GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Ligne réorganisable par glisser-déposer (souris/tablette)
 * avec repli sur les flèches fournies par l'appelant.
 */
export default function DragRow({ index, onReorder, children, className }) {
  const [over, setOver] = useState(false);

  return (
    <li
      draggable
      onDragStart={(event) => event.dataTransfer.setData("text/plain", String(index))}
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        const from = Number(event.dataTransfer.getData("text/plain"));
        if (!Number.isNaN(from) && from !== index) onReorder(from, index);
      }}
      className={cn(
        "rounded-xl border bg-white p-2.5 transition-shadow",
        over ? "border-[#E5242A] shadow-[0_0_0_3px_rgba(229,36,42,0.12)]" : "border-[#E5E7EB]",
        className
      )}
    >
      <div className="flex items-start gap-1.5">
        <span className="mt-1 cursor-grab text-[#C7C7C7]" aria-hidden="true" title="Glisser pour réorganiser">
          <GripVertical className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </li>
  );
}

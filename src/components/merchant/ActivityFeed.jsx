import { Clock } from "lucide-react";
import { formatDate } from "@/lib/format";

/** Événements réels enregistrés sur la page du commerce. */
export default function ActivityFeed({ items = [] }) {
  if (!items.length) {
    return (
      <p className="rounded-xl border border-dashed border-[#E5E7EB] bg-white p-5 text-center text-[12px] text-muted-foreground">
        Aucune activité enregistrée pour le moment. Dès qu'un visiteur scanne votre QR Code ou ouvre votre page, cela
        apparaît ici.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-[#F1F2F4] overflow-hidden rounded-xl border border-[#E5E7EB] bg-white">
      {items.map((item) => (
        <li key={item.id} className="flex items-center gap-3 px-3 py-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F6F7F9] text-[#4A4A4A]">
            <Clock className="h-3.5 w-3.5" />
          </span>
          <p className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-[#111]">{item.label}</p>
          <span className="shrink-0 text-[10.5px] text-muted-foreground">
            {formatDate(item.at, true)}
          </span>
        </li>
      ))}
    </ul>
  );
}

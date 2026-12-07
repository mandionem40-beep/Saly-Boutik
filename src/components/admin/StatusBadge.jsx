import { cn } from "@/lib/utils";

export default function StatusBadge({ label, tone, className }) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold",
        tone || "bg-[#F1F2F4] text-[#111]",
        className
      )}
    >
      {label}
    </span>
  );
}

import { useState } from "react";
import { Monitor, Smartphone, Tablet } from "lucide-react";
import BusinessPageView from "@/components/public/BusinessPageView";
import { cn } from "@/lib/utils";

const DEVICES = [
  { key: "mobile", label: "Smartphone", icon: Smartphone, width: 390 },
  { key: "tablet", label: "Tablette", icon: Tablet, width: 768 },
  { key: "desktop", label: "Ordinateur", icon: Monitor, width: 1100 },
];

export default function PreviewFrame({ data, height = 720 }) {
  const [device, setDevice] = useState("mobile");
  const active = DEVICES.find((d) => d.key === device) || DEVICES[0];

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Aperçu en direct</p>
        <div className="flex gap-1">
          {DEVICES.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setDevice(key)}
              title={label}
              aria-label={label}
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-lg transition-colors",
                device === key ? "bg-[#111] text-white" : "bg-[#F5F6F8] text-[#4A4A4A]"
              )}
            >
              <Icon className="h-4 w-4" />
            </button>
          ))}
        </div>
      </div>
      <div className="mt-3 overflow-auto rounded-lg border border-[#EFEFEF] bg-[#F8F9FA]" style={{ maxHeight: height }}>
        <div className="mx-auto bg-white" style={{ width: active.width }}>
          <BusinessPageView data={data} preview />
        </div>
      </div>
    </div>
  );
}

import { Fragment } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  { n: 1, label: "Votre offre" },
  { n: 2, label: "Vos infos" },
  { n: 3, label: "Confirmation" },
];

/** Fil des étapes de la commande : 1 l'offre, 2 les informations, 3 la confirmation. */
export default function OrderSteps({ current = 1 }) {
  return (
    <ol className="mx-auto flex max-w-md items-start">
      {STEPS.map((step, i) => {
        const done = current > step.n;
        const active = current === step.n;
        return (
          <Fragment key={step.n}>
            {i > 0 && (
              <span
                className={cn("mt-4 h-0.5 flex-1 rounded-full", current > i ? "bg-[#E5242A]" : "bg-[#E5E7EB]")}
              />
            )}
            <li className="flex flex-col items-center gap-2">
              <span
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-full border text-xs font-bold",
                  done && "border-[#E5242A] bg-[#E5242A] text-white",
                  active && "border-[#E5242A] bg-[#FDECEC] text-[#E5242A] ring-2 ring-[#E5242A]/15",
                  !done && !active && "border-[#E5E7EB] bg-white text-muted-foreground"
                )}
              >
                {done ? <Check className="h-4 w-4" /> : step.n}
              </span>
              <span
                className={cn(
                  "whitespace-nowrap text-[11px] font-semibold",
                  done || active ? "text-[#111]" : "text-muted-foreground"
                )}
              >
                {step.label}
              </span>
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}

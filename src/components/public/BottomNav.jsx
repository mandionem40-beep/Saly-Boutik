import { Home, LayoutGrid, MessageCircle } from "lucide-react";
import { WhatsAppIcon } from "@/components/public/PlatformIcon";
import { cn } from "@/lib/utils";

const ICONS = { accueil: Home, catalogue: LayoutGrid, whatsapp: WhatsAppIcon, contact: MessageCircle };

/**
 * Barre flottante Saly Boutik : couleurs et icônes officielles, non modifiables.
 */
export default function BottomNav({ nav, active, onSelect }) {
  if (!nav?.length) return null;
  return (
    <div className="pointer-events-none px-4 pb-[max(0.625rem,env(safe-area-inset-bottom))] lg:hidden">
      <nav aria-label="Navigation de la boutique" className="glass glass-lifted pointer-events-auto mx-auto flex max-w-sm items-stretch gap-1 rounded-full p-1">
        {nav.map((item) => {
          const Icon = ICONS[item.key] || Home;
          const isActive = active === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelect(item.key)}
              className={cn("nav-pill", isActive && "is-active")}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon className="h-[19px] w-[19px]" strokeWidth={isActive ? 2.5 : 2} />
              <span className="max-w-full truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

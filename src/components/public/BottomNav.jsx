import { Home, LayoutGrid, MessageCircle } from "lucide-react";
import { WhatsAppIcon } from "@/components/public/PlatformIcon";
import { cn } from "@/lib/utils";

const ICONS = { accueil: Home, catalogue: LayoutGrid, whatsapp: WhatsAppIcon, contact: MessageCircle };

/**
 * Navigation inférieure Saly Boutik — couleurs et icônes officielles, non modifiables.
 */
export default function BottomNav({ nav, active, onSelect }) {
  if (!nav?.length) return null;
  return (
    <nav className="border-t border-[#EFEFEF] bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-10px_30px_-26px_rgba(17,17,17,0.7)] backdrop-blur lg:hidden">
      <div className="mx-auto flex max-w-md items-stretch px-1">
        {nav.map((item) => {
          const Icon = ICONS[item.key] || Home;
          const isActive = active === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelect(item.key)}
              className={cn(
                "group flex flex-1 flex-col items-center gap-1 py-2 text-[10px] font-semibold transition-colors",
                isActive ? "text-[#E5242A]" : "text-[#6B7280]"
              )}
              aria-current={isActive ? "page" : undefined}
            >
              <span
                className={cn(
                  "flex h-7 w-12 items-center justify-center rounded-full transition-colors",
                  isActive ? "bg-[#FDECEC]" : "group-hover:bg-[#F5F6F7]"
                )}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={isActive ? 2.5 : 2} />
              </span>
              {item.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

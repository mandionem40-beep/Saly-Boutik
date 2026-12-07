import { useEffect, useState } from "react";
import { ChevronRight, MapPin, Phone, ShoppingBag, Tag } from "lucide-react";
import QrCode from "@/components/QrCode";
import { WhatsAppIcon } from "@/components/public/PlatformIcon";
import { cn } from "@/lib/utils";

const LINKS = [
  { icon: WhatsAppIcon, label: "WhatsApp" },
  { icon: WhatsAppIcon, label: "Groupe WhatsApp" },
  { icon: ShoppingBag, label: "Catalogue produits" },
  { icon: Tag, label: "Promotions" },
  { icon: MapPin, label: "Localisation" },
  { icon: Phone, label: "Contact" },
];

export default function PhoneMockup({ businessName = "Boutique Awa Fashion", qrValue, className }) {
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  const value = qrValue || `${origin || "https://salyboutik.vercel.app"}/`;

  return (
    <div
      className={cn(
        "relative w-[286px] rounded-[2.75rem] border-[9px] border-[#141414] bg-[#141414] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.65)]",
        className
      )}
    >
      <div className="absolute left-1/2 top-2 z-10 h-5 w-24 -translate-x-1/2 rounded-b-2xl bg-[#141414]" />
      <div className="rounded-[2.1rem] bg-white px-4 pb-6 pt-7">
        <div className="text-center">
          <p className="font-display text-[13px] font-extrabold text-[#111]">{businessName}</p>
          <p className="mt-0.5 text-[9px] text-[#8A8A8A]">Prêt-à-porter & accessoires · Dakar</p>
        </div>

        <div className="mx-auto mt-3 w-32 rounded-lg border border-[#EFEFEF] p-1.5">
          <QrCode value={value} />
        </div>

        <div className="mt-3 rounded-lg bg-[#E5242A] py-2 text-center text-[11px] font-bold text-white">
          Scanner maintenant
        </div>

        <div className="mt-3 space-y-1.5">
          {LINKS.slice(0, 5).map(({ icon: Icon, label }) => (
            <div key={label} className="flex items-center gap-2.5 rounded-lg border border-[#EFEFEF] px-2.5 py-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#F7F7F7] text-[#111]">
                <Icon className="h-3.5 w-3.5" />
              </span>
              <span className="flex-1 text-[11px] font-semibold text-[#111]">{label}</span>
              <ChevronRight className="h-3.5 w-3.5 text-[#9A9A9A]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

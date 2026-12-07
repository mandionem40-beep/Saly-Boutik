import PlatformIcon from "@/components/public/PlatformIcon";

const NETWORKS = [
  { key: "instagram", icon: "instagram", label: "Instagram", hint: "@toncompte" },
  { key: "facebook", icon: "facebook", label: "Facebook", hint: "Nom de ta page" },
  { key: "tiktok", icon: "tiktok", label: "TikTok", hint: "@toncompte" },
  { key: "snapchat", icon: "snapchat", label: "Snapchat", hint: "@toncompte" },
  { key: "youtube", icon: "youtube", label: "YouTube", hint: "@tachaine" },
  { key: "linkedin", icon: "linkedin", label: "LinkedIn", hint: "Lien de ta page" },
  { key: "telegram", icon: "telegram", label: "Telegram", hint: "https://t.me/toncommerce" },
  { key: "messenger", icon: "messenger", label: "Messenger", hint: "https://m.me/toncommerce" },
  { key: "pinterest", icon: "pinterest", label: "Pinterest", hint: "@toncompte" },
  { key: "x_account", icon: "x", label: "X (Twitter)", hint: "@toncompte" },
];

// Étape 6 : réseaux. Seuls ceux renseignés apparaîtront sur la vitrine.
export default function StepSocials({ form, update }) {
  return (
    <div className="space-y-3.5 rounded-2xl border border-[#E5E7EB] bg-white p-4">
      {NETWORKS.map(({ key, icon, label, hint }) => (
        <div key={key}>
          <label htmlFor={`s-${key}`} className="flex items-center gap-1.5 text-[12.5px] font-bold text-[#111]">
            <PlatformIcon name={icon} className="h-3.5 w-3.5" />
            {label}
          </label>
          <input
            id={`s-${key}`}
            value={form[key] || ""}
            onChange={(event) => update({ [key]: event.target.value })}
            placeholder={hint}
            className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-[14px] font-medium text-[#111] outline-none focus:border-[#E5242A]"
          />
        </div>
      ))}
      <p className="text-[11px] leading-snug text-muted-foreground">
        Tu peux mettre un nom d'utilisateur ou un lien complet. Les réseaux vides n'apparaissent pas.
      </p>
    </div>
  );
}

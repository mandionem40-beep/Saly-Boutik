import { Eye, MousePointerClick, TrendingUp, Trophy } from "lucide-react";

const num = (value) => new Intl.NumberFormat("fr-FR").format(Number(value) || 0);

/** Statistiques des Stories du marchand : vues, clics, taux de clic et Story la plus vue. */
export default function StoryStats({ stories = [] }) {
  if (!stories.length) return null;

  const views = stories.reduce((sum, story) => sum + (Number(story.views) || 0), 0);
  const clicks = stories.reduce((sum, story) => sum + (Number(story.clicks) || 0), 0);
  const rate = views ? Math.round((clicks / views) * 1000) / 10 : 0;
  const best = [...stories].sort((a, b) => (Number(b.views) || 0) - (Number(a.views) || 0))[0];
  const bestViews = Number(best?.views) || 0;

  const cards = [
    { key: "views", icon: Eye, label: "Vues", value: num(views) },
    { key: "clicks", icon: MousePointerClick, label: "Clics", value: num(clicks) },
    { key: "rate", icon: TrendingUp, label: "Taux de clic", value: `${rate.toString().replace(".", ",")} %` },
  ];

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] font-bold text-[#111]">Statistiques des Stories</p>
        <span className="text-[10.5px] text-muted-foreground">Cumul de toutes vos Stories</span>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        {cards.map(({ key, icon: Icon, label, value }) => (
          <div key={key} className="rounded-xl bg-[#F7F8FA] p-2.5">
            <span className="flex items-center gap-1 text-[10.5px] font-semibold text-muted-foreground">
              <Icon className="h-3 w-3 text-[#E5242A]" />
              {label}
            </span>
            <p className="mt-1 font-display text-[15px] font-extrabold leading-none text-[#111]">{value}</p>
          </div>
        ))}
      </div>

      {bestViews > 0 && (
        <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-snug text-muted-foreground">
          <Trophy className="mt-0.5 h-3 w-3 shrink-0 text-[#E5242A]" />
          <span>
            Story la plus vue : <span className="font-semibold text-[#111]">{best.title}</span> ({num(bestViews)} vues)
          </span>
        </p>
      )}
    </div>
  );
}

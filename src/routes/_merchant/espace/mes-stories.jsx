import { createFileRoute } from "@tanstack/react-router";
import MyStoriesPanel from "@/components/merchant/MyStoriesPanel";

export const Route = createFileRoute("/_merchant/espace/mes-stories")({
  ssr: false,
  head: () => ({ meta: [{ title: "Mes stories — Saly Boutik" }] }),
  component: StoriesPage,
});

function StoriesPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-[18px] font-extrabold text-[#111]">Mes stories</h1>
        <p className="text-[12px] text-muted-foreground">Photos, vidéos, promotions et annonces : visibles en haut de votre page publique.</p>
      </div>
      <MyStoriesPanel />
    </div>
  );
}

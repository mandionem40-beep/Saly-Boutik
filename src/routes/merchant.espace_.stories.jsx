import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Loader2, Lock, Pencil, Plus, Power, Trash2, Zap } from "lucide-react";
import { toast } from "sonner";
import { useAsync } from "@/lib/use-async";
import {
  deleteMerchantStory,
  getMerchantSessionSpace,
  getMerchantStories,
  setMerchantStoriesEnabled,
  setMerchantStoryStatus,
} from "@/lib/merchant-space-fns";
import { STORY_TYPE_LABELS, storyStatusInfo } from "@/lib/plan-limits";
import { formatDate } from "@/lib/format";
import Logo from "@/components/site/Logo";
import MerchantStoryForm from "@/components/merchant/MerchantStoryForm";
import StoryStats from "@/components/merchant/StoryStats";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/merchant/espace_/stories")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Mes Stories — Saly Boutik" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: MerchantStoriesPage,
});

function statsLine(story) {
  const v = Number(story.views) || 0;
  const c = Number(story.clicks) || 0;
  const r = v ? String(Math.round((c / v) * 1000) / 10).replace(".", ",") : "";
  return `${v} vue${v > 1 ? "s" : ""} · ${c} clic${c > 1 ? "s" : ""}${r ? ` · ${r} %` : ""}`;
}

function MerchantStoriesPage() {
  const { data, loading, reload } = useAsync(() => getMerchantStories(), []);
  const space = useAsync(() => getMerchantSessionSpace(), []);
  const [dialog, setDialog] = useState(null);
  const [busy, setBusy] = useState("");

  if (loading || space.loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F9FA] px-5 text-center">
        <Logo to="/" />
        <h1 className="mt-4 font-display text-lg font-extrabold text-[#111]">Session terminée</h1>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          Votre lien d'accès n'est plus valide. Contactez Saly Boutik pour en recevoir un nouveau.
        </p>
        <Link to="/" className="btn-glass mt-5 inline-flex min-h-11 items-center rounded-full border border-[#E5E7EB] px-4 text-sm font-semibold text-[#111]">
          Retour au site
        </Link>
      </div>
    );
  }

  const { plan, stories, storiesEnabled, activeCount, business } = data;
  const products = space.data?.products || [];
  const included = plan.max_stories > 0;

  const run = async (key, fn, success) => {
    setBusy(key);
    try {
      await fn();
      if (success) toast.success(success);
      await reload();
    } catch (err) {
      toast.error(err?.message || "Action impossible");
    } finally {
      setBusy("");
    }
  };

  const remove = async (story) => {
    if (!window.confirm(`Supprimer « ${story.title} » ?`)) return;
    await run(`del-${story.id}`, () => deleteMerchantStory({ data: { id: story.id } }), "Story supprimée");
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA]">
      <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-3xl items-center gap-2 px-4 py-2.5">
          <Link
            to="/merchant/espace"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7EB] text-[#111]"
            aria-label="Retour à mon espace"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13.5px] font-bold text-[#111]">Stories & offres flash</p>
            <p className="truncate text-[10.5px] text-muted-foreground">{business.name}</p>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl space-y-4 px-4 py-4">
        {!included ? (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 text-center">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FDECEC] text-[#E5242A]">
              <Lock className="h-5 w-5" />
            </span>
            <h1 className="mt-3 font-display text-[16px] font-extrabold text-[#111]">Les Stories ne sont pas incluses dans votre forfait</h1>
            <p className="mx-auto mt-1 max-w-sm text-[12.5px] leading-relaxed text-muted-foreground">
              Passez à un forfait supérieur pour publier des promotions flash, des vidéos produit et des annonces
              directement sur votre vitrine.
            </p>
            <Link to="/espace/publier" className="btn-brand mt-4 inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold text-white">
              Découvrir les forfaits supérieurs
            </Link>
          </div>
        ) : (
          <>
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[13px] font-bold text-[#111]">
                    {activeCount} / {plan.max_stories} Stories actives
                  </p>
                  <p className="text-[11.5px] text-muted-foreground">Forfait {plan.name} · durée maximale selon votre offre</p>
                </div>
                <button
                  type="button"
                  onClick={() => run("toggle", () => setMerchantStoriesEnabled({ data: { enabled: !storiesEnabled } }), "Section mise à jour")}
                  disabled={busy === "toggle"}
                  className={cn(
                    "inline-flex min-h-9 items-center gap-2 rounded-lg border px-3 text-[12px] font-semibold",
                    storiesEnabled ? "border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]" : "border-[#E5E7EB] text-[#4A4A4A]"
                  )}
                >
                  <Power className="h-3.5 w-3.5" />
                  {storiesEnabled ? "Section active" : "Section désactivée"}
                </button>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#F1F2F4]">
                <div
                  className="h-2 rounded-full bg-[#E5242A]"
                  style={{ width: `${Math.min(100, Math.round((activeCount / plan.max_stories) * 100))}%` }}
                />
              </div>
              <button
                type="button"
                onClick={() => setDialog({ story: null })}
                disabled={activeCount >= plan.max_stories}
                className="btn-brand mt-3 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-full px-4 text-[13px] font-semibold text-white disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" /> Nouvelle Story
              </button>
              {activeCount >= plan.max_stories && (
                <p className="mt-2 text-[11px] text-muted-foreground">
                  Limite atteinte : désactivez ou supprimez une Story, ou passez à un forfait supérieur.
                </p>
              )}
            </div>

            <StoryStats stories={stories} />

            {stories.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#E5E7EB] bg-white p-6 text-center text-[12.5px] text-muted-foreground">
                Aucune Story pour le moment. Publiez une offre flash pour apparaître en haut de votre vitrine.
              </p>
            ) : (
              <ul className="space-y-2">
                {stories.map((story) => {
                  const info = storyStatusInfo(story.status);
                  return (
                    <li key={story.id} className="rounded-xl border border-[#E5E7EB] bg-white p-3">
                      <div className="flex items-start gap-3">
                        <span className="h-[74px] w-[44px] shrink-0 overflow-hidden rounded-lg bg-[#F1F2F4]">
                          {story.image ? (
                            <img src={story.image} alt="" className="h-full w-full object-cover" loading="lazy" />
                          ) : (
                            <span className="flex h-full w-full items-center justify-center text-[#E5242A]">
                              <Zap className="h-4 w-4" />
                            </span>
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate text-[13px] font-semibold text-[#111]">{story.title}</p>
                            <span className={cn("rounded-full px-1.5 py-0.5 text-[10px] font-bold", info.tone)}>{info.label}</span>
                          </div>
                          <p className="text-[11px] text-muted-foreground">
                            {STORY_TYPE_LABELS[story.type] || story.type}
                            {story.expires_at ? ` · fin ${formatDate(story.expires_at, true)}` : " · illimitée"}
                          </p>
                          <p className="text-[11px] text-muted-foreground">{statsLine(story)}</p>
                        </div>
                      </div>

                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDialog({ story })}
                          className="btn-glass inline-flex min-h-8 items-center gap-1 rounded-full border border-[#E5E7EB] px-2 text-[11px] font-semibold text-[#111]"
                        >
                          <Pencil className="h-3 w-3" /> Modifier
                        </button>
                        {story.status === "ACTIVE" ? (
                          <button
                            type="button"
                            onClick={() => run(story.id, () => setMerchantStoryStatus({ data: { id: story.id, status: "DISABLED" } }), "Story désactivée")}
                            disabled={busy === story.id}
                            className="btn-glass inline-flex min-h-8 items-center gap-1 rounded-full border border-[#E5E7EB] px-2 text-[11px] font-semibold text-[#4A4A4A]"
                          >
                            Désactiver
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => run(story.id, () => setMerchantStoryStatus({ data: { id: story.id, status: "ACTIVE" } }), "Story réactivée")}
                            disabled={busy === story.id}
                            className="inline-flex min-h-8 items-center gap-1 rounded-md border border-[#BBF7D0] px-2 text-[11px] font-semibold text-[#166534]"
                          >
                            Réactiver
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => remove(story)}
                          disabled={busy === `del-${story.id}`}
                          className="btn-glass inline-flex min-h-8 items-center gap-1 rounded-full border border-[#E5E7EB] px-2 text-[11px] font-semibold text-[#991B1B]"
                        >
                          <Trash2 className="h-3 w-3" /> Supprimer
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </main>

      {dialog && (
        <MerchantStoryForm
          story={dialog.story}
          plan={plan}
          products={products}
          onClose={() => setDialog(null)}
          onSaved={async () => {
            setDialog(null);
            await reload();
          }}
        />
      )}
    </div>
  );
}

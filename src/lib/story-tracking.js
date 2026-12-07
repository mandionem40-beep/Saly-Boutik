import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { isStoryLive } from "@/lib/plan-limits";
import { withinLimit } from "@/lib/security.server";

// Compteurs réels des Stories (vues et clics), appelés depuis la vitrine.
export const trackStoryEvent = createServerFn({ method: "POST" })
  .validator(
    z.object({
      businessId: z.string().trim().min(1).max(60),
      storyId: z.string().trim().min(1).max(60),
      kind: z.enum(["view", "click"]),
    })
  )
  .handler(async ({ data, context }) => {
    if (!withinLimit("story", { limit: 120, windowMs: 60_000 })) return { ok: true, throttled: true };
    const base44 = context.getBase44();
    const business = await base44.asServiceRole.entities.Business.get(data.businessId).catch(() => null);
    if (!business || business.status !== "PUBLISHED") return { ok: false };

    const story = await base44.asServiceRole.entities.BusinessStory.get(data.storyId).catch(() => null);
    if (!story || story.business_id !== business.id || !isStoryLive(story)) return { ok: false };

    // Incrément atomique en base (deux vues simultanées ne s'écrasent plus).
    const field = data.kind === "view" ? "views" : "clicks";
    await base44.asServiceRole.supabase.rpc("increment_counter", {
      p_table: "business_story",
      p_column: field,
      p_id: story.id,
      p_by: 1,
    });
    return { ok: true };
  });

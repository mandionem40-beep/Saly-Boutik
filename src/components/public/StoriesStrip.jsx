import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import StoryBar from "@/components/landing/StoryBar";
import StoryViewer from "@/components/landing/StoryViewer";
import { waLink } from "@/lib/format";
import { trackStoryEvent } from "@/lib/story-tracking";

/**
 * Section Stories / Flash de la vitrine, façon Snapchat : bande de cercles en
 * haut et lecteur plein écran à l'ouverture (avance automatique, CTA produit
 * et WhatsApp). Les vidéos ne sont chargées qu'à l'ouverture.
 */
export default function StoriesStrip({ stories = [], business, theme, preview = false }) {
  const navigate = useNavigate();
  const [openIndex, setOpenIndex] = useState(null);
  const [seen, setSeen] = useState([]);

  const list = useMemo(
    () =>
      stories.filter(Boolean).map((story) => ({
        ...story,
        label: story.title,
        ctaLabel: story.cta_url
          ? story.cta_label || "En savoir plus"
          : story.product_id
            ? story.cta_label || "Voir le produit"
            : "",
      })),
    [stories]
  );

  const markSeen = useCallback(
    (index) => setSeen((prev) => (prev.includes(index) ? prev : [...prev, index])),
    []
  );

  useEffect(() => {
    if (openIndex !== null) markSeen(openIndex);
  }, [openIndex, markSeen]);

  const track = useCallback(
    (story, kind) => {
      if (preview || !business?.id || !story) return;
      trackStoryEvent({ data: { businessId: business.id, storyId: story.id, kind } }).catch(() => {});
    },
    [business?.id, preview]
  );

  const open = useCallback(
    (index) => {
      setOpenIndex(index);
      track(list[index], "view");
    },
    [list, track]
  );

  const close = useCallback(() => setOpenIndex(null), []);

  const go = useCallback(
    (step) => {
      setOpenIndex((current) => {
        if (current === null) return current;
        const next = current + step;
        if (next < 0) return 0;
        if (next >= list.length) return null;
        return next;
      });
    },
    [list.length]
  );

  const handleCta = useCallback(
    (story, kind = "cta") => {
      track(story, "click");
      if (kind === "wa") return;
      if (story.product_id && !preview) {
        setOpenIndex(null);
        navigate({ to: "/b/$slug/p/$productId", params: { slug: business.slug, productId: story.product_id } });
        return;
      }
      if (story.cta_url) {
        setOpenIndex(null);
        window.open(story.cta_url, "_blank", "noopener,noreferrer");
      }
    },
    [business?.slug, navigate, preview, track]
  );

  const waHref = useCallback(
    (story) => {
      const phone = business?.whatsapp || business?.phone;
      if (!phone) return "";
      return waLink(
        phone,
        `Bonjour ${business.name}, je suis intéressé(e) par votre offre « ${story.title} » vue sur Saly Boutik.`
      );
    },
    [business?.whatsapp, business?.phone, business?.name]
  );

  if (!list.length) return null;

  return (
    <>
      <StoryBar stories={list} seen={seen} onOpen={open} accent={theme?.primary || "#E5242A"} />
      {openIndex !== null ? (
        <StoryViewer
          stories={list}
          index={openIndex}
          business={business}
          contained={preview}
          onClose={close}
          onNext={() => go(1)}
          onPrev={() => go(-1)}
          onCta={handleCta}
          waHref={waHref}
        />
      ) : null}
    </>
  );
}

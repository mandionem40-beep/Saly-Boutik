import { ogImageUrl } from "@/lib/image-url";
import { BRAND } from "@/lib/brand";
import { absoluteUrl } from "@/lib/whatsapp-order";
import { shopAppHead } from "@/lib/shop-app";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { getPublicBusiness } from "@/lib/server-fns";
import BusinessPageView from "@/components/public/BusinessPageView";
import DemoBackBar from "@/components/public/DemoBackBar";

export const Route = createFileRoute("/b/$slug")({
  validateSearch: (search) => ({
    demo: search?.demo === "1" ? "1" : undefined,
  }),
  loader: async ({ params }) => {
    const data = await getPublicBusiness({ data: { slug: params.slug } });
    if (!data) throw notFound();
    return data;
  },
  // Page publique : cache court côté plateforme pour un affichage immédiat.
  headers: () => ({
    "cache-control": "public, max-age=0, s-maxage=60, stale-while-revalidate=600",
  }),
  head: (ctx) => withShopApp(baseHead(ctx), ctx.loaderData?.business),
  component: PublicBusinessPage,
});

function PublicBusinessPage() {
  const data = Route.useLoaderData();
  const { demo } = Route.useSearch();
  return (
    <>
      {demo === "1" && <DemoBackBar />}
      <BusinessPageView data={data} />
    </>
  );
}

function baseHead({ loaderData }) {
  const b = loaderData?.business;
  if (!b) return { meta: [{ title: "Page introuvable — Saly Boutik" }] };
  const url = absoluteUrl(`/b/${b.slug}`, b.origin || "");
  const image = absoluteUrl(ogImageUrl(b.cover_image || b.logo || ""), b.origin || "") || BRAND.ogImage;
  return {
    meta: [
      { title: `${b.name} — Saly Boutik` },
      {
        name: "description",
        content: b.description || `${b.name} sur Saly Boutik. Ta boutique en une page.`,
      },
      { property: "og:title", content: `${b.name} — Saly Boutik` },
      {
        property: "og:description",
        content: b.description || "Retrouvez tous nos liens sur Saly Boutik.",
      },
      { property: "og:type", content: "profile" },
      ...(url ? [{ property: "og:url", content: url }] : []),
      { property: "og:image", content: image },
      { property: "og:image:secure_url", content: image },
      { property: "og:image:type", content: "image/jpeg" },
      { property: "og:image:alt", content: b.name },
      { name: "twitter:card", content: b.cover_image ? "summary_large_image" : "summary" },
      { name: "twitter:image", content: image },
    ],
  };
}

function withShopApp(head, business) {
  const app = shopAppHead(business);
  return {
    ...head,
    meta: [...(head.meta || []), ...app.meta],
    links: [...(head.links || []), ...app.links],
  };
}

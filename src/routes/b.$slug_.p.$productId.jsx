import { shopAppHead } from "@/lib/shop-app";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { getPublicProduct } from "@/lib/server-fns";
import { absoluteUrl, productPhotoUrl } from "@/lib/whatsapp-order";
import { ogImageUrl } from "@/lib/image-url";
import { BRAND } from "@/lib/brand";
import { formatMoney } from "@/lib/currencies";
import ProductDetailView from "@/components/public/ProductDetailView";

export const Route = createFileRoute("/b/$slug_/p/$productId")({
  headers: () => ({
    "cache-control": "public, max-age=0, s-maxage=60, stale-while-revalidate=600",
  }),
  loader: async ({ params }) => {
    const data = await getPublicProduct({
      data: { slug: params.slug, productId: params.productId },
    });
    if (!data) throw notFound();
    return data;
  },
  head: (ctx) => withShopApp(baseHead(ctx), ctx.loaderData?.business),
  component: PublicProductPage,
});

function PublicProductPage() {
  const data = Route.useLoaderData();
  return <ProductDetailView data={data} />;
}

function baseHead({ loaderData }) {
  const b = loaderData?.business;
  const p = loaderData?.product;
  if (!b || !p) return { meta: [{ title: "Produit — Saly Boutik" }] };

  const origin = b.origin || "";
  const url = absoluteUrl(`/b/${b.slug}/p/${p.id}`, origin);
  const photo = absoluteUrl(ogImageUrl(p.image || (Array.isArray(p.images) ? p.images[0] : "")), origin) || productPhotoUrl(b, p) || BRAND.ogImage;
  const title = `${p.name} — ${b.name}`;
  const price = p.on_quote || !Number.isFinite(Number(p.price)) ? "" : formatMoney(p.price, b.currency);
  const stock = p.stock_status === "out_of_stock" ? "Rupture de stock" : "Disponible";
  const description = [price, stock, p.description].filter(Boolean).join(" · ").slice(0, 200);

  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "product" },
      { property: "og:url", content: url },
      ...(photo
        ? [
            { property: "og:image", content: photo },
            { property: "og:image:alt", content: p.name },
            { property: "og:image:secure_url", content: photo },
            { property: "og:image:type", content: "image/jpeg" },
          ]
        : []),
      {
        name: "twitter:card",
        content: photo ? "summary_large_image" : "summary",
      },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      ...(photo ? [{ name: "twitter:image", content: photo }] : []),
    ],
    links: url ? [{ rel: "canonical", href: url }] : [],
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

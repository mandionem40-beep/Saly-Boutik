import { shopAppHead } from "@/lib/shop-app";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { getPublicBusiness } from "@/lib/server-fns";
import BusinessCatalogView from "@/components/public/BusinessCatalogView";

export const Route = createFileRoute("/b/$slug_/catalogue")({
  validateSearch: (search) => ({
    categorie: typeof search.categorie === "string" ? search.categorie : undefined,
  }),
  headers: () => ({
    "cache-control": "public, max-age=0, s-maxage=60, stale-while-revalidate=600",
  }),
  loader: async ({ params }) => {
    const data = await getPublicBusiness({ data: { slug: params.slug } });
    if (!data) throw notFound();
    return data;
  },
  head: (ctx) => withShopApp(baseHead(ctx), ctx.loaderData?.business),
  component: PublicCatalogPage,
});

function PublicCatalogPage() {
  const data = Route.useLoaderData();
  const { categorie } = Route.useSearch();
  return <BusinessCatalogView data={data} initialCategory={categorie} />;
}

function baseHead({ loaderData }) {
  const b = loaderData?.business;
  return {
    meta: [
      { title: b ? `Catalogue — ${b.name}` : "Catalogue — Saly Boutik" },
      {
        name: "description",
        content: b ? `Tous les produits de ${b.name} sur Saly Boutik.` : "Catalogue Saly Boutik.",
      },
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

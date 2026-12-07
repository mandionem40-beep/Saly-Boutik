import { createFileRoute, notFound } from "@tanstack/react-router";
import { getPublicBusiness } from "@/lib/server-fns";
import BusinessCatalogView from "@/components/public/BusinessCatalogView";

export const Route = createFileRoute("/b/$slug_/catalogue")({
  validateSearch: (search) => ({
    categorie: typeof search.categorie === "string" ? search.categorie : undefined,
  }),
  headers: () => ({ "cache-control": "public, max-age=0, s-maxage=60, stale-while-revalidate=600" }),
  loader: async ({ params }) => {
    const data = await getPublicBusiness({ data: { slug: params.slug } });
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData }) => {
    const b = loaderData?.business;
    return {
      meta: [
        { title: b ? `Catalogue — ${b.name}` : "Catalogue — Saly Boutik" },
        { name: "description", content: b ? `Tous les produits de ${b.name} sur Saly Boutik.` : "Catalogue Saly Boutik." },
      ],
    };
  },
  component: PublicCatalogPage,
});

function PublicCatalogPage() {
  const data = Route.useLoaderData();
  const { categorie } = Route.useSearch();
  return <BusinessCatalogView data={data} initialCategory={categorie} />;
}

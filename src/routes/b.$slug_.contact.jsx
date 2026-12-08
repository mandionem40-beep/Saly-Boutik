import { shopAppHead } from "@/lib/shop-app";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { getPublicBusiness } from "@/lib/server-fns";
import BusinessContactView from "@/components/public/BusinessContactView";

export const Route = createFileRoute("/b/$slug_/contact")({
  headers: () => ({
    "cache-control": "public, max-age=0, s-maxage=60, stale-while-revalidate=600",
  }),
  loader: async ({ params }) => {
    const data = await getPublicBusiness({ data: { slug: params.slug } });
    if (!data) throw notFound();
    return data;
  },
  head: (ctx) => withShopApp(baseHead(ctx), ctx.loaderData?.business),
  component: PublicContactPage,
});

function PublicContactPage() {
  const data = Route.useLoaderData();
  return <BusinessContactView data={data} />;
}

function baseHead({ loaderData }) {
  const b = loaderData?.business;
  return {
    meta: [
      { title: b ? `Contact — ${b.name}` : "Contact — Saly Boutik" },
      {
        name: "description",
        content: b
          ? `WhatsApp, téléphone, réseaux sociaux, adresse et horaires de ${b.name}.`
          : "Contact et informations d'un commerce sur Saly Boutik.",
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

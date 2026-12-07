import { createFileRoute } from "@tanstack/react-router";
import CategoryManager from "@/components/merchant/CategoryManager";

export const Route = createFileRoute("/_merchant/espace/categories")({
  ssr: false,
  head: () => ({ meta: [{ title: "Mes catégories — Saly Boutik" }] }),
  component: CategoriesPage,
});

function CategoriesPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-[18px] font-extrabold text-[#111]">Mes catégories</h1>
        <p className="text-[12px] text-muted-foreground">
          Nom, image, ordre et visibilité : tout apparaît immédiatement sur votre page publique.
        </p>
      </div>
      <CategoryManager />
    </div>
  );
}

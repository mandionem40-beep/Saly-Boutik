import { iconForCategory } from "@/lib/category-icons";

/**
 * Catégories de produits : tuiles visuelles (image du commerçant, sinon icône
 * claire du type). Un appui ouvre le catalogue déjà filtré sur la catégorie.
 */
export default function CategoryStrip({ categories, items, theme, layout = "square", onSelect }) {
  const tile =
    layout === "landscape" ? "aspect-[16/10]" : layout === "compact" ? "h-[58px]" : "aspect-square";
  const iconSize = layout === "compact" ? "h-5 w-5" : "h-6 w-6 sm:h-7 sm:w-7";

  const list = (items?.length ? items : (categories || []).map((name) => ({ name, image: "" }))).filter(
    (c) => c && c.name
  );
  if (!list.length) return null;

  return (
    <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-4 sm:gap-3 sm:overflow-visible sm:px-0">
      {list.map((category) => {
        const name = category.name;
        const Icon = iconForCategory(name);
        return (
          <button
            key={name}
            type="button"
            onClick={() => onSelect(name)}
            className="group flex w-[92px] shrink-0 flex-col items-center text-center transition-transform duration-150 active:scale-[0.95] sm:w-auto"
          >
            <span
              className={`relative flex w-full items-center justify-center overflow-hidden rounded-2xl ${tile}`}
              style={{ background: `${theme.primary}0F`, border: `1px solid ${theme.primary}1F` }}
            >
              {category.image ? (
                <img
                  src={category.image}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <span
                  className="flex h-11 w-11 items-center justify-center rounded-full transition-transform duration-200 group-hover:scale-110"
                  style={{ background: `${theme.primary}14`, color: theme.primary }}
                >
                  <Icon className={iconSize} strokeWidth={2} />
                </span>
              )}
            </span>
            <span
              className="mt-1.5 line-clamp-2 w-full px-0.5 text-[11.5px] font-bold leading-tight"
              style={{ color: theme.text }}
            >
              {name}
            </span>
          </button>
        );
      })}
    </div>
  );
}

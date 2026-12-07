import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Layers, Loader2, MapPin, Store, Trophy } from "lucide-react";
import PageHeader from "@/components/admin/PageHeader";
import { getMapShops } from "@/lib/server-fns";
import { shopZones } from "@/lib/shop-zones";
import { useAsync } from "@/lib/use-async";

export const Route = createFileRoute("/_authed/admin/carte")({
  head: () => ({ meta: [{ title: "Zones des boutiques — Saly Boutik" }] }),
  component: ShopZonesPage,
});

function StatTile({ icon: Icon, label, value, hint, accent = false }) {
  return (
    <div className="rounded-2xl border border-[#EDEFF2] bg-white p-4 shadow-[0_14px_30px_-28px_rgba(17,17,17,0.7)]">
      <div className="flex items-center gap-2">
        <span className={`flex h-8 w-8 items-center justify-center rounded-xl ${accent ? "bg-[#E5242A] text-white" : "bg-[#FDECEC] text-[#E5242A]"}`}>
          <Icon className="h-4 w-4" />
        </span>
        <p className="text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">{label}</p>
      </div>
      <p className={`mt-2.5 truncate font-display text-[22px] font-extrabold ${accent ? "text-[#E5242A]" : "text-[#111]"}`}>{value}</p>
      <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{hint}</p>
    </div>
  );
}

function ShopZonesPage() {
  const fetchShops = useServerFn(getMapShops);
  const { data, loading } = useAsync(() => fetchShops(), []);

  const shops = data || [];
  const zones = shopZones(shops);
  const total = shops.length;
  const top = zones[0];
  const maxCount = top?.count || 1;

  return (
    <>
      <PageHeader
        title="Zones des boutiques"
        description="Où se trouvent les boutiques publiées et quels quartiers de Dakar sont les plus présents."
      />

      {loading && !data ? (
        <div className="flex items-center justify-center py-24 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-2.5 sm:grid-cols-3">
            <StatTile icon={Store} label="Boutiques" value={total} hint="Points publiés" />
            <StatTile icon={Layers} label="Zones" value={zones.length} hint="Quartiers couverts" />
            <StatTile
              icon={Trophy}
              label="Zone n°1"
              value={top?.area || "—"}
              hint={top ? `${top.count} boutique${top.count > 1 ? "s" : ""}` : "Aucune boutique"}
              accent
            />
          </div>

          <div className="rounded-2xl border border-[#EDEFF2] bg-white p-4 shadow-[0_14px_30px_-30px_rgba(17,17,17,0.6)]">
            <p className="font-display text-[14px] font-extrabold text-[#111]">Zones les plus présentes</p>
            <p className="mt-0.5 text-[11.5px] text-muted-foreground">
              Classement des quartiers par nombre de boutiques : utile pour cibler les flyers et la prospection.
            </p>

            <div className="mt-3 space-y-2">
              {zones.map((zone, index) => (
                <div key={zone.area} className="rounded-xl border border-[#F1F2F4] bg-[#FAFBFC] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="flex min-w-0 items-center gap-2 text-[12.5px] font-semibold text-[#111]">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-extrabold text-[#E5242A]">
                        {index + 1}
                      </span>
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#E5242A]" />
                      <span className="truncate">{zone.area}</span>
                    </p>
                    <span className="shrink-0 rounded-full bg-[#FDECEC] px-2 py-0.5 text-[10.5px] font-bold text-[#E5242A]">{zone.count}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E9EBEF]">
                    <span
                      className="block h-full rounded-full bg-gradient-to-r from-[#F26D72] to-[#E5242A]"
                      style={{ width: `${Math.max(6, Math.round((zone.count / Math.max(maxCount, 1)) * 100))}%` }}
                    />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {zone.shops.map((shop) => (
                      <Link
                        key={shop.id}
                        to="/b/$slug"
                        params={{ slug: shop.slug }}
                        className="rounded-full border border-[#E5E7EB] bg-white px-2 py-0.5 text-[10.5px] font-semibold text-[#111] hover:border-[#E5242A] hover:text-[#E5242A]"
                      >
                        {shop.name}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
              {!zones.length && (
                <p className="rounded-lg bg-[#FAFBFC] px-3 py-6 text-center text-[12px] text-muted-foreground">
                  Les zones apparaîtront dès la première boutique publiée.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

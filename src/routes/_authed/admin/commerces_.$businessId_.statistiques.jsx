import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/admin/PageHeader";
import BusinessStats from "@/components/admin/BusinessStats";
import { useAsync } from "@/lib/use-async";

export const Route = createFileRoute("/_authed/admin/commerces_/$businessId_/statistiques")({
  head: () => ({ meta: [{ title: "Statistiques — Saly Boutik" }] }),
  component: BusinessStatsPage,
});

function BusinessStatsPage() {
  const { businessId } = Route.useParams();
  const { data, loading } = useAsync(() => base44.entities.Business.get(businessId).catch(() => null), [businessId]);

  return (
    <>
      <Link
        to="/admin/commerces/$businessId"
        params={{ businessId }}
        className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-[#111]"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Retour au commerce
      </Link>

      <PageHeader
        title={data ? `Statistiques · ${data.name}` : "Statistiques"}
        description="Trafic, scans et clics de cette page commerciale uniquement."
        actions={
          data ? (
            <a
              href={`/b/${data.slug}`}
              target="_blank"
              rel="noreferrer"
              className="btn-glass inline-flex min-h-10 items-center gap-2 rounded-full border border-[#E5E7EB] px-3 text-[13px] font-semibold text-[#111]"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Page publique
            </a>
          ) : null
        }
      />

      {loading ? (
        <p className="text-[13px] text-muted-foreground">Chargement…</p>
      ) : !data ? (
        <p className="text-[13px] text-muted-foreground">Ce commerce est introuvable.</p>
      ) : (
        <BusinessStats businessId={businessId} mode="admin" />
      )}
    </>
  );
}

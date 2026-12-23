import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { ArrowLeft, ExternalLink, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import BusinessForm from "@/components/admin/BusinessForm";
import BusinessCatalog from "@/components/admin/BusinessCatalog";
import QrPanel from "@/components/admin/QrPanel";
import FlyerPreview from "@/components/admin/FlyerPreview";
import MerchantLinkPanel from "@/components/admin/MerchantLinkPanel";
import MerchantAccessPanel from "@/components/admin/MerchantAccessPanel";
import VipAccessPanel from "@/components/admin/VipAccessPanel";
import { useAsync, rowsOf } from "@/lib/use-async";

export const Route = createFileRoute("/_authed/admin/commerces_/$businessId")({
  head: () => ({ meta: [{ title: "Commerce — Saly Boutik" }] }),
  component: BusinessDetailPage,
});

function BusinessDetailPage() {
  const { businessId } = Route.useParams();

  const { data, loading, reload } = useAsync(async () => {
    const business = await base44.entities.Business.get(businessId);
    const [qrPage, settingsPage] = await Promise.all([
      base44.entities.QrCode.filter({ business_id: businessId }, { sort: "-created_date", limit: 10 }),
      base44.entities.Settings.list({ limit: 1 }),
    ]);
    return { business, qrCodes: rowsOf(qrPage), settings: rowsOf(settingsPage)[0] || null };
  }, [businessId]);

  if (loading) {
    return (
      <div className="flex justify-center py-20 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }
  const business = data?.business;
  if (!business) throw notFound();

  const statusTone =
    business.status === "PUBLISHED"
      ? "bg-[#DCFCE7] text-[#166534]"
      : business.status === "INACTIVE"
      ? "bg-[#FEE2E2] text-[#991B1B]"
      : "bg-[#F1F2F4] text-[#111]";
  const statusLabel = business.status === "PUBLISHED" ? "Publié" : business.status === "INACTIVE" ? "Inactif" : "Brouillon";

  return (
    <>
      <Link
        to="/admin/commerces"
        className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-[#111]"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Retour aux boutiques
      </Link>

      <PageHeader
        title={business.name}
        description={`Page commerciale · /b/${business.slug}`}
        actions={
          <>
            <StatusBadge label={statusLabel} tone={statusTone} />
            <Link
              to="/admin/commerces/$businessId/personnaliser"
              params={{ businessId }}
              className="btn-brand inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-[13px] font-semibold text-white"
            >
              Personnaliser la page
            </Link>
            <a
              href={`/b/${business.slug}`}
              target="_blank"
              rel="noreferrer"
              className="btn-glass inline-flex min-h-10 items-center gap-2 rounded-full border border-[#E5E7EB] px-3 text-[13px] font-semibold text-[#111]"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Prévisualiser
            </a>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div className="space-y-4">
          <BusinessForm business={business} onSaved={reload} />
          <BusinessCatalog business={business} onChanged={reload} />
        </div>
        <div className="space-y-4">
          <VipAccessPanel business={business} onChanged={reload} />
          <MerchantAccessPanel business={business} onChanged={reload} />
          <MerchantLinkPanel business={business} />
          <QrPanel business={business} />
          <FlyerPreview business={business} qrCode={data.qrCodes?.[0]} settings={data.settings} />
        </div>
      </div>
    </>
  );
}

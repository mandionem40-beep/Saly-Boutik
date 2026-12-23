import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { ArrowLeft, ExternalLink, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import PageEditor from "@/components/admin/page-editor/PageEditor";
import { useAsync, rowsOf } from "@/lib/use-async";
import { formatDate } from "@/lib/format";

const PAGE_STATUS = {
  DRAFT: { label: "Brouillon", tone: "bg-[#F1F2F4] text-[#111]" },
  CONFIGURING: { label: "En configuration", tone: "bg-[#FEF3C7] text-[#92400E]" },
  READY: { label: "Prête", tone: "bg-[#DBEAFE] text-[#1E40AF]" },
  PUBLISHED: { label: "Publiée", tone: "bg-[#DCFCE7] text-[#166534]" },
  SUSPENDED: { label: "Suspendue", tone: "bg-[#FEE2E2] text-[#991B1B]" },
};

export const Route = createFileRoute("/_authed/admin/commerces_/$businessId_/personnaliser")({
  head: () => ({ meta: [{ title: "Personnaliser la page — Saly Boutik" }] }),
  component: CustomizeBusinessPage,
});

function CustomizeBusinessPage() {
  const { businessId } = Route.useParams();

  const { data, loading, reload } = useAsync(async () => {
    const business = await base44.entities.Business.get(businessId);
    const [draftPage, productsPage, promosPage, updatesPage] = await Promise.all([
      base44.entities.BusinessPageDraft.filter({ business_id: businessId }, { limit: 1 }),
      base44.entities.BusinessProduct.filter({ business_id: businessId }, { sort: "sort_order", limit: 100 }),
      base44.entities.BusinessPromotion.filter({ business_id: businessId }, { sort: "-created_date", limit: 50 }),
      base44.entities.BusinessUpdate.filter({ business_id: businessId }, { sort: "-created_date", limit: 20 }),
    ]);

    let offer = null;
    if (business.order_id) {
      const order = await base44.entities.Order.get(business.order_id).catch(() => null);
      if (order?.offer_id) {
        offer = await base44.entities.Offer.get(order.offer_id).catch(() => null);
      }
    }

    return {
      business,
      draft: rowsOf(draftPage)[0] || null,
      products: rowsOf(productsPage),
      promotions: rowsOf(promosPage),
      updates: rowsOf(updatesPage),
      offer,
    };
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

  const pageStatus = PAGE_STATUS[business.page_status || "DRAFT"] || PAGE_STATUS.DRAFT;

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
        title={`Personnaliser — ${business.name}`}
        description={`Page publique /b/${business.slug}`}
        actions={
          <>
            <StatusBadge label={pageStatus.label} tone={pageStatus.tone} />
            <a
              href={`/b/${business.slug}`}
              target="_blank"
              rel="noreferrer"
              className="btn-glass inline-flex min-h-10 items-center gap-2 rounded-full border border-[#E5E7EB] px-3 text-[13px] font-semibold text-[#111]"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Voir la page
            </a>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-[12px] text-muted-foreground">
        <span>Dernière publication : {business.published_at ? formatDate(business.published_at, true) : "jamais"}</span>
        <span>Dernière modification : {business.updated_date ? formatDate(business.updated_date, true) : "—"}</span>
        {business.updated_by && <span>Par : {business.updated_by}</span>}
        {data.offer && (
          <span>
            Offre : {data.offer.name}
            {data.offer.max_links ? ` · ${data.offer.max_links} boutons max` : ""}
          </span>
        )}
      </div>

      <PageEditor
        business={business}
        draft={data.draft}
        products={data.products}
        promotions={data.promotions}
        updates={data.updates}
        offer={data.offer}
        onSaved={reload}
      />
    </>
  );
}

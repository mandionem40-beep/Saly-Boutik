import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { Check, CloudUpload, Loader2, Save, ShieldOff } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import BusinessCatalog from "@/components/admin/BusinessCatalog";
import BusinessStats from "@/components/admin/BusinessStats";
import { businessPatchFromConfig, configFromBusiness, pageDataFromBusiness } from "@/lib/business-page";
import { rowsOf } from "@/lib/use-async";
import { cn } from "@/lib/utils";
import IdentityTab from "./IdentityTab";
import ThemeTab from "./ThemeTab";
import LinksTab from "./LinksTab";
import HoursTab from "./HoursTab";
import SectionsTab from "./SectionsTab";
import NavigationTab from "./NavigationTab";
import PreviewFrame from "./PreviewFrame";
import QrPanel from "@/components/admin/QrPanel";

const TABS = [
  { key: "identite", label: "Identité" },
  { key: "apparence", label: "Apparence" },
  { key: "contacts", label: "Réseaux sociaux" },
  { key: "horaires", label: "Horaires" },
  { key: "produits", label: "Produits & promotions" },
  { key: "sections", label: "Sections" },
  { key: "navigation", label: "Navigation" },
  { key: "statistiques", label: "Statistiques" },
  { key: "qr", label: "QR Code" },
  { key: "apercu", label: "Aperçu" },
];

function initialConfig(business, draft) {
  const base = configFromBusiness(business);
  if (!draft?.data) return base;
  try {
    const parsed = typeof draft.data === "string" ? JSON.parse(draft.data) : draft.data;
    return { ...base, ...parsed, theme: { ...base.theme, ...(parsed.theme || {}) } };
  } catch {
    return base;
  }
}

export default function PageEditor({ business, draft, products, promotions, updates, offer, onSaved }) {
  const router = useRouter();
  const [tab, setTab] = useState("identite");
  const [config, setConfig] = useState(() => initialConfig(business, draft));
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [autoSavedAt, setAutoSavedAt] = useState(null);
  const draftIdRef = useRef(draft?.id || null);
  const firstRun = useRef(true);

  const previewData = useMemo(() => {
    const businessLike = { ...business, ...businessPatchFromConfig(config) };
    return pageDataFromBusiness(businessLike, { products, promotions, updates });
  }, [business, config, products, promotions, updates]);

  const currentUser = async () => {
    const me = await base44.auth.me().catch(() => null);
    return me?.full_name || me?.email || "Administrateur";
  };

  const writeDraft = async (data, author) => {
    if (draftIdRef.current) {
      await base44.entities.BusinessPageDraft.update(draftIdRef.current, { data, updated_by: author });
    } else {
      const created = await base44.entities.BusinessPageDraft.create({ business_id: business.id, data, updated_by: author });
      draftIdRef.current = created.id;
    }
  };

  // Brouillon enregistré automatiquement pendant la saisie.
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    const timer = setTimeout(async () => {
      try {
        await writeDraft(JSON.stringify(config), "Brouillon auto");
        setAutoSavedAt(new Date());
      } catch {
        /* le brouillon manuel reste disponible */
      }
    }, 1800);
    return () => clearTimeout(timer);
  }, [config, business.id]);

  const saveDraft = async () => {
    setSaving(true);
    try {
      const author = await currentUser();
      await writeDraft(JSON.stringify(config), author);
      if (business.page_status !== "PUBLISHED") {
        await base44.entities.Business.update(business.id, { page_status: "CONFIGURING", updated_by: author });
      }
      toast.success("Brouillon enregistré — la page publique n'a pas changé");
      onSaved?.();
    } catch (err) {
      toast.error(err?.message || "Enregistrement impossible");
    } finally {
      setSaving(false);
    }
  };

  const publish = async () => {
    if (!config.name?.trim()) {
      toast.error("Le nom du commerce est obligatoire.");
      return;
    }
    setPublishing(true);
    try {
      const author = await currentUser();
      const patch = businessPatchFromConfig(config);
      await base44.entities.Business.update(business.id, {
        ...patch,
        slug: (config.slug || business.slug).trim(),
        status: "PUBLISHED",
        page_status: "PUBLISHED",
        published_at: new Date().toISOString(),
        updated_by: author,
      });
      await writeDraft(JSON.stringify(config), author);
      const qrPage = await base44.entities.QrCode.filter({ business_id: business.id }, { limit: 20 });
      await Promise.all(rowsOf(qrPage).map((qr) => base44.entities.QrCode.update(qr.id, { destination_path: `/b/${patch.slug}` })));
      toast.success("Page publiée — le QR Code pointe déjà vers cette version");
      router.invalidate();
      onSaved?.();
    } catch (err) {
      toast.error(err?.message || "Publication impossible (adresse déjà utilisée ?)");
    } finally {
      setPublishing(false);
    }
  };

  const suspend = async () => {
    try {
      await base44.entities.Business.update(business.id, { status: "SUSPENDED", page_status: "SUSPENDED" });
      toast.success("Page suspendue : elle n'est plus accessible publiquement");
      router.invalidate();
      onSaved?.();
    } catch (err) {
      toast.error(err?.message || "Action impossible");
    }
  };

  const maxLinks = offer?.max_links || null;

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_440px]">
      <div className="space-y-4">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 sm:p-5">
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={cn(
                  "min-h-9 shrink-0 rounded-full px-3 text-[12px] font-semibold transition-colors",
                  tab === t.key ? "bg-[#111] text-white" : "bg-[#F5F6F8] text-[#4A4A4A] hover:text-[#111]"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="mt-4">
            {tab === "identite" && <IdentityTab config={config} onChange={setConfig} />}
            {tab === "apparence" && <ThemeTab config={config} onChange={setConfig} />}
            {tab === "contacts" && <LinksTab config={config} onChange={setConfig} maxLinks={maxLinks} />}
            {tab === "horaires" && <HoursTab config={config} onChange={setConfig} />}
            {tab === "produits" && <BusinessCatalog business={business} onChanged={onSaved} />}
            {tab === "sections" && <SectionsTab config={config} onChange={setConfig} />}
            {tab === "navigation" && <NavigationTab config={config} onChange={setConfig} />}
            {tab === "statistiques" && <BusinessStats businessId={business.id} mode="admin" />}
            {tab === "qr" && <QrPanel business={business} />}
            {tab === "apercu" && (
              <p className="text-[12px] leading-relaxed text-muted-foreground">
                L'aperçu se met à jour en direct à chaque modification. Utilisez les boutons smartphone, tablette et
                ordinateur pour vérifier l'affichage. Rien n'est publié tant que vous ne cliquez pas sur « Publier ».
              </p>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#F1F2F4] pt-4">
            <button
              type="button"
              onClick={saveDraft}
              disabled={saving || publishing}
              className="btn-glass inline-flex min-h-11 items-center gap-2 rounded-full border border-[#E5E7EB] px-4 text-sm font-semibold text-[#111] disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Enregistrer le brouillon
            </button>
            <button
              type="button"
              onClick={publish}
              disabled={saving || publishing}
              className="btn-brand inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-white disabled:opacity-50"
            >
              {publishing ? <Loader2 className="h-4 w-4 animate-spin" /> : <CloudUpload className="h-4 w-4" />}
              Publier les modifications
            </button>
            {business.status === "PUBLISHED" && (
              <button type="button" onClick={suspend} className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-[#991B1B]">
                <ShieldOff className="h-4 w-4" /> Suspendre la page
              </button>
            )}
            {autoSavedAt && (
              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                <Check className="h-3 w-3 text-[#166534]" /> Brouillon enregistré à{" "}
                {autoSavedAt.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
              </span>
            )}
          </div>
        </div>

        {tab === "apercu" && (
          <div className="xl:hidden">
            <PreviewFrame data={previewData} height={640} />
          </div>
        )}
      </div>

      <div className="hidden xl:block">
        <div className="sticky top-4">
          <PreviewFrame data={previewData} height={780} />
        </div>
      </div>
    </div>
  );
}

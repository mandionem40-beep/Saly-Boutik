import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/admin/PageHeader";
import PaymentProvidersPanel from "@/components/admin/payments/PaymentProvidersPanel";
import MediaStoragePanel from "@/components/admin/MediaStoragePanel";
import { useAsync, rowsOf } from "@/lib/use-async";

export const Route = createFileRoute("/_authed/admin/parametres")({
  head: () => ({ meta: [{ title: "Paramètres — Saly Boutik" }] }),
  component: SettingsPage,
});

const FIELDS = [
  ["brand_name", "Nom de la marque"],
  ["slogan", "Slogan"],
  ["phone", "Téléphone Saly Boutik"],
  ["whatsapp", "WhatsApp Saly Boutik"],
  ["email", "Email"],
  ["address", "Adresse"],
  ["instagram", "Instagram (URL)"],
  ["facebook", "Facebook (URL)"],
  ["tiktok", "TikTok (URL)"],
  ["wave_number", "Numéro Wave de réception"],
  ["orange_money_number", "Numéro Orange Money de réception"],
  ["secondary_qr_url", "URL du QR secondaire (flyer)"],
];

const FORM_KEYS = [
  "brand_name", "slogan", "phone", "whatsapp", "email", "address", "instagram", "facebook", "tiktok",
  "wave_number", "orange_money_number", "payment_instructions", "secondary_qr_url", "sales_phone",
  "printer_name", "printer_whatsapp", "flyer_message", "flyer_instruction", "footer_text", "default_city",
];

const labelCls = "text-[11px] font-semibold uppercase tracking-wide text-muted-foreground";
const inputCls =
  "mt-1 min-h-11 w-full rounded-lg border border-[#E5E7EB] px-3 text-base outline-none focus:border-[#E5242A] sm:text-sm";
const areaCls = "mt-1 w-full rounded-lg border border-[#E5E7EB] p-3 text-base outline-none focus:border-[#E5242A] sm:text-sm";
const cardCls = "rounded-xl border border-[#E5E7EB] bg-white p-5";
const titleCls = "font-display text-sm font-extrabold uppercase tracking-wide text-muted-foreground";

function SettingsPage() {
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);

  const { data, loading, reload } = useAsync(async () => {
    const page = await base44.entities.Settings.list({ limit: 1 });
    return rowsOf(page)[0] || null;
  }, []);

  useEffect(() => {
    if (loading) return;
    const src = data || {};
    setForm(Object.fromEntries(FORM_KEYS.map((k) => [k, src[k] || ""])));
  }, [data, loading]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const save = async () => {
    if (!form) return;
    setBusy(true);
    try {
      if (data?.id) {
        await base44.entities.Settings.update(data.id, form);
      } else {
        await base44.entities.Settings.create(form);
      }
      toast.success("Paramètres enregistrés");
      await reload();
    } catch (err) {
      toast.error(err?.message || "Enregistrement impossible");
    } finally {
      setBusy(false);
    }
  };

  if (loading || !form) {
    return (
      <div className="flex justify-center py-20 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title="Paramètres"
        description="Coordonnées officielles, images, paiement et contenu des supports imprimés."
        actions={
          <button
            type="button"
            onClick={save}
            disabled={busy}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#E5242A] px-4 text-[13px] font-semibold text-white disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} Enregistrer
          </button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <div className={cardCls}>
          <h2 className={titleCls}>Informations Saly Boutik</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {FIELDS.slice(0, 9).map(([key, label]) => (
              <div key={key} className={key === "address" ? "sm:col-span-2" : ""}>
                <label className={labelCls}>{label}</label>
                <input value={form[key]} onChange={set(key)} className={inputCls} />
              </div>
            ))}
            <div>
              <label className={labelCls}>Ville par défaut</label>
              <input value={form.default_city} onChange={set("default_city")} className={inputCls} />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <MediaStoragePanel />
          <PaymentProvidersPanel />

          <div className={cardCls}>
            <h2 className={titleCls}>Numéros de secours (paiement manuel)</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {FIELDS.slice(9, 11).map(([key, label]) => (
                <div key={key}>
                  <label className={labelCls}>{label}</label>
                  <input value={form[key]} onChange={set(key)} placeholder="77 000 00 00" className={inputCls} />
                </div>
              ))}
              <div className="sm:col-span-2">
                <label className={labelCls}>Instructions de paiement</label>
                <textarea value={form.payment_instructions} onChange={set("payment_instructions")} rows={4} className={areaCls} />
              </div>
            </div>
          </div>

          <div className={cardCls}>
            <h2 className={titleCls}>Supports imprimés</h2>
            <div className="mt-3 space-y-3">
              <div>
                <label className={labelCls}>Numéro du service commercial (flyer)</label>
                <input value={form.sales_phone} onChange={set("sales_phone")} placeholder="70 674 46 51" className={inputCls} />
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Imprimé sur tous les flyers générés. Laisser vide pour utiliser le téléphone Saly Boutik.
                </p>
              </div>
              <div>
                <label className={labelCls}>Message destiné aux futurs commerçants</label>
                <textarea value={form.flyer_message} onChange={set("flyer_message")} rows={3} className={areaCls} />
              </div>
              <div>
                <label className={labelCls}>URL du QR secondaire</label>
                <input
                  value={form.secondary_qr_url}
                  onChange={set("secondary_qr_url")}
                  placeholder="https://…"
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          <div className={cardCls}>
            <h2 className={titleCls}>Imprimeur</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Nom de l'imprimeur</label>
                <input value={form.printer_name} onChange={set("printer_name")} placeholder="Imprimerie Dakar" className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>WhatsApp de l'imprimeur</label>
                <input
                  value={form.printer_whatsapp}
                  onChange={set("printer_whatsapp")}
                  placeholder="77 000 00 00"
                  className={inputCls}
                />
              </div>
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground">
              Destinataire des envois groupés de flyers depuis la page Flyers.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}

import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { saveMerchantSessionInfo } from "@/lib/merchant-space-fns";

const FIELDS = [
  { key: "name", label: "Nom du commerce", placeholder: "Tech Store Dakar" },
  { key: "tagline", label: "Slogan", placeholder: "Le meilleur de la tech à Dakar" },
  { key: "phone", label: "Téléphone", placeholder: "+221 77 000 00 00" },
  { key: "whatsapp", label: "WhatsApp", placeholder: "+221 77 000 00 00" },
  { key: "city", label: "Ville", placeholder: "Dakar" },
  { key: "address", label: "Adresse", placeholder: "Saly, quartier…" },
];

// Modification des informations de la vitrine depuis l'espace ouvert par lien.
export default function MerchantInfoForm({ business, onSaved }) {
  const save = useServerFn(saveMerchantSessionInfo);
  const [form, setForm] = useState(() => {
    const initial = {};
    [...FIELDS.map((f) => f.key), "description"].forEach((key) => {
      initial[key] = business?.[key] || "";
    });
    return initial;
  });
  const [busy, setBusy] = useState(false);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (!form.name.trim()) {
      toast.error("Le nom du commerce est obligatoire.");
      return;
    }
    setBusy(true);
    try {
      await save({ data: { patch: form } });
      toast.success("Informations enregistrées");
      await onSaved?.();
    } catch (err) {
      toast.error(err?.message || "Enregistrement impossible");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-xl border border-[#E5E7EB] bg-white p-4">
      <p className="font-display text-sm font-extrabold text-[#111]">Informations de ma vitrine</p>
      <p className="mt-0.5 text-[11.5px] text-muted-foreground">
        Ces informations apparaissent sur votre page publique, accessible par votre QR Code.
      </p>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {FIELDS.map((field) => (
          <label key={field.key} className="block">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {field.label}
            </span>
            <input
              value={form[field.key]}
              onChange={set(field.key)}
              placeholder={field.placeholder}
              className="mt-1 min-h-11 w-full rounded-lg border border-[#E5E7EB] px-3 text-base outline-none focus:border-[#E5242A] sm:text-[13px]"
            />
          </label>
        ))}
        <label className="block sm:col-span-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Description</span>
          <textarea
            value={form.description}
            onChange={set("description")}
            rows={3}
            placeholder="Présentez votre commerce en quelques lignes."
            className="mt-1 w-full rounded-lg border border-[#E5E7EB] px-3 py-2 text-base outline-none focus:border-[#E5242A] sm:text-[13px]"
          />
        </label>
      </div>

      <button
        type="submit"
        disabled={busy}
        className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#E5242A] px-4 text-[13px] font-semibold text-white disabled:opacity-50"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        Enregistrer
      </button>
    </form>
  );
}

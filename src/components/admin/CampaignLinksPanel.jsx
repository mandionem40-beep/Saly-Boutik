import { useState } from "react";
import { Copy, Link2, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { rowsOf, useAsync } from "@/lib/use-async";

const CHANNELS = [
  { value: "tiktok", label: "TikTok" },
  { value: "qr", label: "QR Code" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "instagram", label: "Instagram" },
  { value: "facebook", label: "Facebook" },
  { value: "other", label: "Autre" },
];

const slug = (text) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32);

export default function CampaignLinksPanel({ onChanged }) {
  const { data, loading, reload } = useAsync(
    () => base44.entities.CampaignLink.list({ sort: "-created_date", limit: 50 }).then(rowsOf),
    []
  );
  const [label, setLabel] = useState("");
  const [channel, setChannel] = useState("tiktok");
  const [saving, setSaving] = useState(false);

  const links = data || [];

  const create = async (event) => {
    event.preventDefault();
    const code = slug(label);
    if (!code) {
      toast.error("Donnez un nom au lien (ex. TikTok compte 1).");
      return;
    }
    setSaving(true);
    try {
      const existing = rowsOf(await base44.entities.CampaignLink.filter({ code }, { limit: 1 }));
      if (existing.length) throw new Error("Ce lien existe déjà, choisissez un autre nom.");
      await base44.entities.CampaignLink.create({ label: label.trim(), code, channel, is_active: true });
      setLabel("");
      reload();
      onChanged?.();
      toast.success("Lien de campagne créé");
    } catch (err) {
      toast.error(err?.message || "Impossible de créer le lien");
    } finally {
      setSaving(false);
    }
  };

  const copy = async (link) => {
    const url = `${window.location.origin}/l/${link.code}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Lien copié");
    } catch {
      toast.error(url);
    }
  };

  const toggle = async (link) => {
    await base44.entities.CampaignLink.update(link.id, { is_active: !link.is_active });
    reload();
  };

  const remove = async (link) => {
    await base44.entities.CampaignLink.delete(link.id);
    reload();
    onChanged?.();
    toast.success("Lien supprimé");
  };

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
      <p className="font-display text-sm font-bold text-[#111]">Liens de campagne</p>
      <p className="mt-1 text-[12px] text-muted-foreground">
        Un lien par compte TikTok, QR Code ou réseau : les visites sont classées automatiquement.
      </p>

      <form onSubmit={create} className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Ex. TikTok compte 1"
          className="min-h-10 flex-1 rounded-lg border border-[#E5E7EB] px-3 text-[13px] text-[#111] outline-none focus:border-[#E5242A]"
        />
        <select
          value={channel}
          onChange={(e) => setChannel(e.target.value)}
          className="min-h-10 rounded-lg border border-[#E5E7EB] bg-white px-3 text-[13px] font-medium text-[#111]"
        >
          {CHANNELS.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-[#E5242A] px-4 text-[13px] font-semibold text-white disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Link2 className="h-3.5 w-3.5" />}
          Créer
        </button>
      </form>

      {loading ? (
        <p className="mt-3 text-[13px] text-muted-foreground">Chargement…</p>
      ) : links.length === 0 ? (
        <p className="mt-3 text-[13px] text-muted-foreground">Aucun lien pour le moment.</p>
      ) : (
        <ul className="mt-3 divide-y divide-[#F5F5F5]">
          {links.map((link) => (
            <li key={link.id} className="flex items-center justify-between gap-2 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-[#111]">{link.label}</p>
                <p className="truncate text-[11px] text-muted-foreground">
                  /l/{link.code} · {CHANNELS.find((c) => c.value === link.channel)?.label || link.channel}
                  {link.is_active === false ? " · désactivé" : ""}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => copy(link)}
                  aria-label="Copier le lien"
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E5E7EB] text-[#111]"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => toggle(link)}
                  className="min-h-8 rounded-md border border-[#E5E7EB] px-2 text-[11px] font-semibold text-[#4A4A4A]"
                >
                  {link.is_active === false ? "Activer" : "Désactiver"}
                </button>
                <button
                  type="button"
                  onClick={() => remove(link)}
                  aria-label="Supprimer le lien"
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E5E7EB] text-[#991B1B]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

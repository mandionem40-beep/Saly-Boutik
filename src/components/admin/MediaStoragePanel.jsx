import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, CloudUpload, ImageIcon, Loader2, PlugZap, Save } from "lucide-react";
import { toast } from "sonner";
import {
  countImagesToMigrate,
  getMediaSettings,
  migrateImagesToCloudinary,
  saveMediaSettings,
  testMediaSettings,
} from "@/lib/media-fns";

const cardCls = "rounded-xl border border-[#E5E7EB] bg-white p-4";
const labelCls = "block text-[11.5px] font-semibold text-[#4A4A4A]";
const inputCls =
  "mt-1 h-10 w-full rounded-lg border border-[#E5E7EB] px-3 text-[13px] outline-none focus:border-[#111]";
const btnCls =
  "inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#E5E7EB] px-3 text-[12.5px] font-semibold text-[#111] hover:bg-[#F8F9FA] disabled:opacity-50";

/** Paramètres → Images : stockage Cloudinary (clés, test, transfert des photos). */
export default function MediaStoragePanel() {
  const load = useServerFn(getMediaSettings);
  const save = useServerFn(saveMediaSettings);
  const test = useServerFn(testMediaSettings);
  const migrate = useServerFn(migrateImagesToCloudinary);
  const count = useServerFn(countImagesToMigrate);

  const [state, setState] = useState(null);
  const [form, setForm] = useState({ cloudName: "", apiKey: "", apiSecret: "" });
  const [busy, setBusy] = useState("");
  const [pending, setPending] = useState(null);
  const [progress, setProgress] = useState(null);

  const refresh = async () => {
    const next = await load();
    setState(next);
    setForm((f) => ({ ...f, cloudName: f.cloudName || next.cloudName || "" }));
    if (next.enabled) count().then((r) => setPending(r.total)).catch(() => {});
  };

  useEffect(() => {
    refresh().catch((err) => toast.error(err?.message || "Chargement impossible"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const onSave = async (enabled = true) => {
    setBusy("save");
    try {
      const res = await save({ data: { ...form, enabled } });
      setForm((f) => ({ ...f, apiKey: "", apiSecret: "" }));
      await refresh();
      if (res.configured && enabled) {
        const check = await test();
        check.ok ? toast.success(check.message) : toast.error(check.message);
        await refresh();
      } else {
        toast.success(enabled ? "Enregistré" : "Cloudinary mis en pause : les photos vont dans Supabase.");
      }
    } catch (err) {
      toast.error(err?.message || "Enregistrement impossible");
    } finally {
      setBusy("");
    }
  };

  const onTest = async () => {
    setBusy("test");
    try {
      const res = await test();
      res.ok ? toast.success(res.message) : toast.error(res.message);
      await refresh();
    } catch (err) {
      toast.error(err?.message || "Test impossible");
    } finally {
      setBusy("");
    }
  };

  const onMigrate = async () => {
    setBusy("migrate");
    let done = 0;
    let failed = 0;
    try {
      for (let round = 0; round < 40; round += 1) {
        const res = await migrate({ data: { batch: 12 } });
        done += res.migrated;
        failed = res.failed.length;
        setProgress({ done, remaining: res.remaining, failed });
        if (!res.migrated || res.remaining <= 0) break;
      }
      toast.success(`${done} image(s) transférée(s) vers Cloudinary${failed ? ` · ${failed} introuvable(s), laissée(s) en place` : ""}.`);
      const r = await count();
      setPending(r.total);
    } catch (err) {
      toast.error(err?.message || "Transfert interrompu");
    } finally {
      setBusy("");
    }
  };

  if (!state) {
    return (
      <div className={cardCls}>
        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className={cardCls}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-[15px] font-extrabold text-[#111]">
            <ImageIcon className="h-4 w-4 text-[#E5242A]" /> Images · Cloudinary
          </h2>
          <p className="mt-0.5 text-[11.5px] text-muted-foreground">
            Photos des boutiques, produits, stories et profils : envoyées et servies par Cloudinary (format et taille
            optimisés automatiquement).
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-bold ${
            state.enabled ? "bg-[#E8F7EE] text-[#15803D]" : state.failing ? "bg-[#FDECEC] text-[#E5242A]" : state.configured ? "bg-[#FFF4E5] text-[#B45309]" : "bg-[#F1F2F4] text-[#4A4A4A]"
          }`}
        >
          {state.enabled ? "Actif" : state.failing ? "Clés refusées" : state.configured ? "En pause" : "Non configuré"}
        </span>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <div>
          <label className={labelCls}>Cloud name</label>
          <input value={form.cloudName} onChange={set("cloudName")} placeholder="ex. dxyz123" className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>API key</label>
          <input
            value={form.apiKey}
            onChange={set("apiKey")}
            placeholder={state.apiKeyMasked || "123456789012345"}
            autoComplete="off"
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>API secret</label>
          <input
            type="password"
            value={form.apiSecret}
            onChange={set("apiSecret")}
            placeholder={state.apiSecretMasked || "••••••••"}
            autoComplete="new-password"
            className={inputCls}
          />
        </div>
      </div>
      <p className="mt-1.5 text-[11px] text-muted-foreground">
        Dans Cloudinary : Settings → API Keys. Le secret est chiffré et n'est jamais réaffiché.
        {state.source === "env" ? " Clés actuellement lues depuis les variables Vercel." : ""}
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onSave(true)}
          disabled={Boolean(busy)}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#111] px-3 text-[12.5px] font-semibold text-white disabled:opacity-50"
        >
          {busy === "save" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          Enregistrer et activer
        </button>
        {state.configured && (
          <button type="button" onClick={onTest} disabled={Boolean(busy)} className={btnCls}>
            {busy === "test" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <PlugZap className="h-3.5 w-3.5" />}
            Tester
          </button>
        )}
        {state.enabled && (
          <button type="button" onClick={() => onSave(false)} disabled={Boolean(busy)} className={btnCls}>
            Mettre en pause
          </button>
        )}
      </div>

      {state.lastTestMessage && (
        <p className={`mt-2 flex items-start gap-1.5 text-[11.5px] ${state.failing ? "text-[#E5242A]" : "text-[#4A4A4A]"}`}>
          <CheckCircle2 className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${state.failing ? "text-[#E5242A]" : "text-[#15803D]"}`} />
          {state.failing
            ? `${state.lastTestMessage} — vérifie que l'API key et l'API secret viennent bien de la page API Keys de ce Cloud name, puis enregistre à nouveau.`
            : state.lastTestMessage}
        </p>
      )}

      {state.enabled && (
        <div className="mt-3 rounded-lg bg-[#F8F9FA] p-3">
          <p className="text-[12.5px] font-semibold text-[#111]">Images existantes</p>
          <p className="mt-0.5 text-[11.5px] text-muted-foreground">
            {pending === null
              ? "Calcul…"
              : pending === 0
                ? "Toutes les images sont déjà sur Cloudinary."
                : `${pending} image(s) encore hors de Cloudinary (anciennes photos, démonstrations).`}
          </p>
          {progress && (
            <p className="mt-1 text-[11.5px] text-[#111]">
              {progress.done} transférée(s) · {progress.remaining} restante(s)
              {progress.failed ? ` · ${progress.failed} introuvable(s)` : ""}
            </p>
          )}
          {pending > 0 && (
            <button type="button" onClick={onMigrate} disabled={Boolean(busy)} className={`${btnCls} mt-2 bg-white`}>
              {busy === "migrate" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CloudUpload className="h-3.5 w-3.5" />}
              Transférer vers Cloudinary
            </button>
          )}
        </div>
      )}
    </div>
  );
}

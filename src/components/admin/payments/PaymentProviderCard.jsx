import { useState } from "react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Copy, Eye, EyeOff, Loader2, PlugZap, Power, PowerOff } from "lucide-react";
import {
  activatePaymentProvider,
  deactivatePaymentProvider,
  savePaymentProvider,
  testPaymentProvider,
} from "@/lib/payment-providers-fns";
import { statusOf } from "@/lib/payment-providers";
import { cn } from "@/lib/utils";

const labelClass = "text-[11px] font-semibold uppercase tracking-wide text-muted-foreground";
const urlInput = "min-h-11 rounded-lg border border-[#E5E7EB] px-3 font-mono text-[12px] outline-none focus:border-[#E5242A]";

export default function PaymentProviderCard({ provider, onChanged }) {
  const save = useServerFn(savePaymentProvider);
  const test = useServerFn(testPaymentProvider);
  const activate = useServerFn(activatePaymentProvider);
  const deactivate = useServerFn(deactivatePaymentProvider);

  const [values, setValues] = useState({});
  const [env, setEnv] = useState(provider.env);
  const [ipnUrl, setIpnUrl] = useState(provider.ipnUrlCustom);
  const [successUrl, setSuccessUrl] = useState(provider.successUrl);
  const [cancelUrl, setCancelUrl] = useState(provider.cancelUrl);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState("");
  const [result, setResult] = useState(
    provider.lastTestMessage ? { ok: provider.status !== "ERROR", message: provider.lastTestMessage } : null
  );
  const [copied, setCopied] = useState(false);

  const badge = statusOf(provider.status);

  const run = async (key, action, successMessage) => {
    setBusy(key);
    try {
      await action();
      if (successMessage) toast.success(successMessage);
      await onChanged();
    } catch (err) {
      toast.error(err?.message || "Action impossible");
    } finally {
      setBusy("");
    }
  };

  const onSave = () =>
    run("save", () => save({ data: { provider: provider.id, env, credentials: values, ipnUrl, successUrl, cancelUrl } }), "Configuration enregistrée");

  const onTest = async () => {
    setBusy("test");
    try {
      const res = await test({ data: { provider: provider.id } });
      setResult(res);
      if (res.ok) toast.success(res.message);
      else toast.error(res.message);
      await onChanged();
    } catch (err) {
      toast.error(err?.message || "Test impossible");
    } finally {
      setBusy("");
    }
  };

  const copyIpn = () => {
    const value = ipnUrl || provider.autoIpnUrl;
    if (!value) return;
    navigator.clipboard?.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (!provider.available) {
    return (
      <div className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#FAFAFB] p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[13px] font-bold text-[#111]">{provider.label}</p>
          <span className="rounded-full bg-[#F1F2F4] px-2 py-0.5 text-[10.5px] font-semibold text-[#6B7280]">Indisponible</span>
        </div>
        <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">{provider.reason}</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[13.5px] font-bold text-[#111]">{provider.label}</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">Devise {provider.currency} (FCFA)</p>
        </div>
        <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-bold", badge.tone)}>{badge.label}</span>
      </div>

      <div className="mt-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className={labelClass}>Identifiants</span>
          <button type="button" onClick={() => setShow((v) => !v)} className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#E5242A]">
            {show ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {show ? "Masquer" : "Afficher"}
          </button>
        </div>

        {provider.setup && (
          <p className="rounded-lg bg-[#F8F9FA] px-3 py-2 text-[11px] leading-relaxed text-[#4A4A4A]">{provider.setup}</p>
        )}

        {provider.fields.map((field) => (
          <div key={field.key}>
            <label className={labelClass}>{field.label}</label>
            <input
              type={show ? "text" : "password"}
              autoComplete="off"
              value={values[field.key] || ""}
              onChange={(e) => setValues((v) => ({ ...v, [field.key]: e.target.value }))}
              placeholder={field.hint ? `Enregistré ••••${field.hint}` : "Coller la valeur"}
              className="mt-1 min-h-11 w-full rounded-lg border border-[#E5E7EB] px-3 font-mono text-base outline-none focus:border-[#E5242A] sm:text-sm"
            />
          </div>
        ))}
        <p className="text-[10.5px] leading-relaxed text-muted-foreground">
          Laisser vide conserve la valeur déjà enregistrée. Les clés sont chiffrées côté serveur et ne sont jamais renvoyées
          au navigateur.
        </p>

        <div>
          <label className={labelClass}>Environnement</label>
          <select
            value={env}
            onChange={(e) => setEnv(e.target.value)}
            className="mt-1 min-h-11 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-base outline-none focus:border-[#E5242A] sm:text-sm"
          >
            <option value="test">TEST (sandbox)</option>
            <option value="prod">PRODUCTION</option>
          </select>
        </div>

        <div>
          <label className={labelClass}>{provider.id === "CHARIOW" ? "URL du Pulse (à coller dans Chariow)" : provider.id === "SASPAY" ? "URL du webhook (à coller dans SasPay)" : "URL de notification IPN"}</label>
          <div className="mt-1 flex items-center gap-2">
            <input value={ipnUrl} onChange={(e) => setIpnUrl(e.target.value)} placeholder={provider.autoIpnUrl} className={`${urlInput} min-w-0 flex-1`} />
            <button
              type="button"
              onClick={copyIpn}
              aria-label="Copier l'URL IPN"
              className="inline-flex h-11 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E5E7EB] text-muted-foreground"
            >
              {copied ? <CheckCircle2 className="h-4 w-4 text-[#166534]" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>
          <p className="mt-1 text-[10.5px] text-muted-foreground">Vide = URL automatique. {provider.verification}</p>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <div>
            <label className={labelClass}>URL de succès</label>
            <input value={successUrl} onChange={(e) => setSuccessUrl(e.target.value)} placeholder="Automatique" className={`${urlInput} mt-1 w-full`} />
          </div>
          <div>
            <label className={labelClass}>URL d'annulation</label>
            <input value={cancelUrl} onChange={(e) => setCancelUrl(e.target.value)} placeholder="Automatique" className={`${urlInput} mt-1 w-full`} />
          </div>
        </div>
      </div>

      {result && (
        <p className={cn("mt-3 rounded-lg px-3 py-2 text-[11.5px] font-medium", result.ok ? "bg-[#F0FDF4] text-[#166534]" : "bg-[#FEE2E2] text-[#991B1B]")}>
          {result.message}
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onSave}
          disabled={busy === "save"}
          className="btn-brand inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold text-white disabled:opacity-50"
        >
          {busy === "save" && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Enregistrer
        </button>
        <button
          type="button"
          onClick={onTest}
          disabled={busy === "test" || !provider.configured}
          className="btn-glass inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#E5E7EB] px-3 text-[12.5px] font-semibold text-[#111] disabled:opacity-50"
        >
          {busy === "test" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <PlugZap className="h-3.5 w-3.5" />}
          Tester
        </button>
        {provider.isActive ? (
          <button
            type="button"
            onClick={() => run("toggle", () => deactivate({ data: { provider: provider.id } }), "Fournisseur désactivé")}
            disabled={busy === "toggle"}
            className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3 text-[12.5px] font-semibold text-[#991B1B] disabled:opacity-50"
          >
            {busy === "toggle" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <PowerOff className="h-3.5 w-3.5" />}
            Désactiver
          </button>
        ) : (
          <button
            type="button"
            onClick={() => run("toggle", () => activate({ data: { provider: provider.id } }), "Fournisseur activé")}
            disabled={busy === "toggle" || !provider.configured}
            className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3 text-[12.5px] font-semibold text-[#166534] disabled:opacity-50"
          >
            {busy === "toggle" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Power className="h-3.5 w-3.5" />}
            Activer
          </button>
        )}
      </div>
    </div>
  );
}

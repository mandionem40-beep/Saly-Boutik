import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Ban, Check, Copy, Link2, Loader2, Play, RefreshCw, ShieldOff } from "lucide-react";
import { toast } from "sonner";
import {
  generateMerchantAccessLink,
  getMerchantAccessState,
  resumeMerchantAccess,
  revokeMerchantAccess,
  suspendMerchantAccess,
} from "@/lib/merchant-access-fns";
import { formatDate, waLink } from "@/lib/format";

const STATUS = {
  NONE: { label: "Aucun lien", tone: "bg-[#F1F2F4] text-[#4A4A4A]" },
  ACTIVE: { label: "Actif", tone: "bg-[#DCFCE7] text-[#166534]" },
  SUSPENDED: { label: "Suspendu", tone: "bg-[#FEF3C7] text-[#92400E]" },
  EXPIRED: { label: "Expiré", tone: "bg-[#FEE2E2] text-[#991B1B]" },
  REVOKED: { label: "Révoqué", tone: "bg-[#FEE2E2] text-[#991B1B]" },
};

const outlineBtn =
  "btn-glass inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#E5E7EB] px-3 text-[11.5px] font-semibold disabled:opacity-50";

/**
 * ACCÈS ESPACE COMMERÇANT — lien personnel sécurisé.
 * Le secret n'est affiché qu'au moment de sa génération : seule son empreinte
 * est conservée côté serveur, et il peut être révoqué à tout instant.
 */
export default function MerchantAccessPanel({ business, onChanged }) {
  const [state, setState] = useState(null);
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(null);

  const loadState = useServerFn(getMerchantAccessState);
  const generate = useServerFn(generateMerchantAccessLink);
  const revoke = useServerFn(revokeMerchantAccess);
  const suspend = useServerFn(suspendMerchantAccess);
  const resume = useServerFn(resumeMerchantAccess);

  useEffect(() => {
    if (!business?.id) return;
    let alive = true;
    loadState({ data: { businessId: business.id } })
      .then((data) => {
        if (alive) setState(data);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [business?.id, loadState]);

  const run = async (key, action, successMessage) => {
    setBusy(key);
    try {
      const next = await action();
      if (next) setState(next);
      if (successMessage) toast.success(successMessage);
      await onChanged?.();
    } catch (err) {
      toast.error(err?.message || "Action impossible");
    } finally {
      setBusy(null);
    }
  };

  const createLink = async () => {
    if (state?.status === "ACTIVE" && !window.confirm("Un nouveau lien va invalider l'ancien. Continuer ?")) return;
    setBusy("generate");
    try {
      const result = await generate({ data: { businessId: business.id } });
      setLink(result.url);
      setState(result.state);
      toast.success("Nouveau lien généré");
      await onChanged?.();
    } catch (err) {
      toast.error(err?.message || "Génération impossible");
    } finally {
      setBusy(null);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Lien copié");
    } catch {
      toast.error("Copie impossible");
    }
  };

  const status = STATUS[state?.status] || STATUS.NONE;
  const active = state?.status === "ACTIVE";
  const suspended = state?.status === "SUSPENDED";
  const waHref = link
    ? waLink(
        business?.whatsapp || business?.phone,
        `Bonjour ${business?.name || ""}, voici votre lien personnel Saly Boutik pour gérer votre vitrine : ${link}`
      )
    : "";

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
      <h2 className="font-display text-sm font-extrabold uppercase tracking-wide text-muted-foreground">Accès espace commerçant</h2>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${status.tone}`}>{status.label}</span>
        {state?.last_used_at && (
          <span className="text-[11px] text-muted-foreground">Dernière ouverture : {formatDate(state.last_used_at, true)}</span>
        )}
      </div>

      <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
        Le commerçant ouvre ce lien et arrive directement dans son espace : aucun email, aucun mot de passe. Le lien ne
        donne accès qu'à ce commerce, jamais à l'administration.
      </p>

      {state?.created_date && (
        <dl className="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-[#F8F9FA] p-3 text-[11px]">
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Généré le</dt>
            <dd className="mt-0.5 font-semibold text-[#111]">{formatDate(state.created_date)}</dd>
          </div>
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Expire le</dt>
            <dd className="mt-0.5 font-semibold text-[#111]">{state.expires_at ? formatDate(state.expires_at) : "—"}</dd>
          </div>
        </dl>
      )}

      {link && (
        <div className="mt-3 rounded-lg border border-[#E5242A]/30 bg-[#FDECEC] p-3">
          <p className="text-[10px] font-bold uppercase tracking-wide text-[#991B1B]">Lien personnel — à envoyer maintenant</p>
          <p className="mt-1 break-all font-mono text-[10.5px] text-[#111]">{link}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={copyLink}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-white px-3 text-[11.5px] font-semibold text-[#111]"
            >
              <Copy className="h-3.5 w-3.5" /> Copier
            </button>
            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#166534] px-3 text-[11.5px] font-semibold text-white"
              >
                Envoyer sur WhatsApp
              </a>
            )}
          </div>
          <p className="mt-2 text-[10.5px] leading-relaxed text-[#991B1B]">
            Pour votre sécurité, ce lien ne sera plus affiché après avoir quitté cette page.
          </p>
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={createLink}
          disabled={!!busy}
          className="btn-brand inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-[11.5px] font-semibold text-white disabled:opacity-50"
        >
          {busy === "generate" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Link2 className="h-3.5 w-3.5" />}
          {state?.created_date ? "Régénérer un lien" : "Générer un lien"}
        </button>

        {suspended && (
          <button
            type="button"
            onClick={() => run("resume", () => resume({ data: { businessId: business.id } }), "Accès réactivé")}
            disabled={!!busy}
            className={`${outlineBtn} text-[#166534]`}
          >
            {busy === "resume" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
            Réactiver
          </button>
        )}

        {active && (
          <button
            type="button"
            onClick={() => run("suspend", () => suspend({ data: { businessId: business.id } }), "Accès suspendu")}
            disabled={!!busy}
            className={`${outlineBtn} text-[#92400E]`}
          >
            {busy === "suspend" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Ban className="h-3.5 w-3.5" />}
            Suspendre
          </button>
        )}

        {state?.created_date && state.status !== "REVOKED" && (
          <button
            type="button"
            onClick={() => {
              if (!window.confirm("Révoquer ce lien ? Les sessions ouvertes seront fermées.")) return;
              run("revoke", () => revoke({ data: { businessId: business.id } }), "Lien révoqué");
              setLink("");
            }}
            disabled={!!busy}
            className={`${outlineBtn} text-[#991B1B]`}
          >
            {busy === "revoke" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldOff className="h-3.5 w-3.5" />}
            Révoquer
          </button>
        )}

        {active && !link && (
          <span className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#F8F9FA] px-3 text-[11px] font-medium text-muted-foreground">
            <RefreshCw className="h-3.5 w-3.5" /> Le lien n'est plus affichable : régénérez-le si besoin.
          </span>
        )}
      </div>

      <p className="mt-2 flex items-start gap-1.5 text-[10.5px] leading-relaxed text-muted-foreground">
        <Check className="mt-0.5 h-3 w-3 shrink-0" />
        Vérification serveur à chaque accès, session sécurisée de 30 jours et révocation immédiate. Un lien révoqué ou
        régénéré ne fonctionne plus.
      </p>
    </div>
  );
}

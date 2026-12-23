import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, Loader2 } from "lucide-react";
import Logo from "@/components/site/Logo";
import { WhatsAppIcon } from "@/components/public/PlatformIcon";

export const Route = createFileRoute("/merchant/access/$token")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Accès commerçant — Saly Boutik" },
      { name: "robots", content: "noindex, nofollow" },
      { name: "referrer", content: "no-referrer" },
    ],
  }),
  component: MerchantAccessPage,
});

// Le lien personnel ouvre une session côté serveur puis disparaît de l'URL :
// le token n'est jamais conservé dans l'historique ni dans les requêtes suivantes.
function MerchantAccessPage() {
  const { token } = Route.useParams();
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;

    try {
      window.history.replaceState(null, "", "/merchant/access");
    } catch {
      /* historique indisponible */
    }

    fetch("/api/merchant/session", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data?.error || "Ce lien d'accès n'est pas valide.");
        window.location.replace("/merchant/espace");
      })
      .catch((err) => {
        if (alive) setError(err?.message || "Ce lien d'accès n'est pas valide.");
      });

    return () => {
      alive = false;
    };
  }, [token]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F9FA] px-5 text-center">
      <div className="mb-6">
        <Logo to="/" />
      </div>

      {error ? (
        <div className="w-full max-w-sm rounded-2xl border border-[#E5E7EB] bg-white p-6">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FDECEC] text-[#E5242A]">
            <AlertTriangle className="h-5 w-5" />
          </span>
          <h1 className="mt-4 font-display text-lg font-extrabold text-[#111]">Lien d'accès indisponible</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{error}</p>
          <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
            Demandez un nouveau lien à Saly Boutik : votre boutique et vos produits restent intacts.
          </p>
          <div className="mt-5 flex flex-col gap-2">
            <a
              href="https://wa.me/221706744651"
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#25D366] px-4 text-[13px] font-semibold text-white"
            >
              <WhatsAppIcon className="h-4 w-4" /> Contacter Saly Boutik
            </a>
            <Link
              to="/"
              className="btn-glass inline-flex min-h-11 items-center justify-center rounded-full border border-[#E5E7EB] px-4 text-[13px] font-semibold text-[#111]"
            >
              Retour au site
            </Link>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-6 w-6 animate-spin text-[#E5242A]" />
          <p className="text-[13px] font-semibold text-[#111]">Ouverture de votre espace…</p>
          <p className="text-[11.5px] text-muted-foreground">Vérification sécurisée de votre lien d'accès.</p>
        </div>
      )}
    </div>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle } from "lucide-react";
import Logo from "@/components/site/Logo";
import { WhatsAppIcon } from "@/components/public/PlatformIcon";

export const Route = createFileRoute("/merchant/access/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Accès commerçant — Saly Boutik" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AccessIncompletePage,
});

function AccessIncompletePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F9FA] px-5 text-center">
      <div className="mb-6">
        <Logo to="/" />
      </div>
      <div className="w-full max-w-sm rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FDECEC] text-[#E5242A]">
          <AlertTriangle className="h-5 w-5" />
        </span>
        <h1 className="mt-4 font-display text-lg font-extrabold text-[#111]">Lien d'accès incomplet</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
          Ouvrez le lien personnel complet reçu de Saly Boutik. Si vous ne le retrouvez pas, demandez-nous un nouveau lien.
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
    </div>
  );
}

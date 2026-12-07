import { createFileRoute, redirect } from "@tanstack/react-router";
import { resolveQrCode } from "@/lib/server-fns";
import Logo from "@/components/site/Logo";

export const Route = createFileRoute("/q/$code")({
  loader: async ({ params }) => {
    const result = await resolveQrCode({ data: { code: params.code } });
    if (result?.slug) {
      throw redirect({ to: "/b/$slug", params: { slug: result.slug } });
    }
    return { ok: false };
  },
  head: () => ({ meta: [{ title: "QR Code — Saly Boutik" }, { name: "robots", content: "noindex" }] }),
  component: QrRedirectPage,
});

function QrRedirectPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F9FA] px-5 text-center">
      <Logo />
      <h1 className="mt-6 font-display text-xl font-extrabold text-[#111]">Ce QR Code n'est pas actif</h1>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
        Ce QR Code est introuvable, désactivé, ou la page associée n'est pas encore publiée. Contactez le commerçant pour
        obtenir un lien valide.
      </p>
      <a href="/" className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-[#E5242A] px-5 text-sm font-semibold text-white">
        Découvrir Saly Boutik
      </a>
    </div>
  );
}

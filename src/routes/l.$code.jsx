import { useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import Logo from "@/components/site/Logo";

// Lien de campagne : /l/tiktok-1 → accueil avec attribution ?ref=tiktok-1
export const Route = createFileRoute("/l/$code")({
  head: () => ({ meta: [{ title: "Saly Boutik" }, { name: "robots", content: "noindex" }] }),
  component: CampaignRedirect,
});

function CampaignRedirect() {
  const { code } = Route.useParams();

  useEffect(() => {
    window.location.replace(`/?ref=${encodeURIComponent(code)}`);
  }, [code]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-white px-5">
      <Logo to="" />
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        Redirection…
      </p>
    </div>
  );
}

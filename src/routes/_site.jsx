import { Outlet, createFileRoute } from "@tanstack/react-router";
import PublicHeader from "@/components/site/PublicHeader";
import PublicFooter from "@/components/site/PublicFooter";
import SiteTracker from "@/components/site/SiteTracker";
import { getPublicSettings } from "@/lib/server-fns";

export const Route = createFileRoute("/_site")({
  loader: async () => {
    try {
      return await getPublicSettings();
    } catch {
      return null;
    }
  },
  component: SiteLayout,
});

function SiteLayout() {
  const settings = Route.useLoaderData();
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-white">
      <SiteTracker />
      <PublicHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <PublicFooter settings={settings} />
    </div>
  );
}

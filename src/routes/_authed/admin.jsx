import { Outlet, createFileRoute } from "@tanstack/react-router";

// Le panel administrateur est la seule partie installable : le manifest et le
// service worker ne sont exposés que sous /admin.
export const Route = createFileRoute("/_authed/admin")({
  head: () => ({
    meta: [{ name: "application-name", content: "Saly Boutik Admin" }],
    links: [
      { rel: "manifest", href: "/admin/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/icons/apple-touch-icon.png?v=6" },
    ],
  }),
  component: () => <Outlet />,
});

import { createFileRoute } from "@tanstack/react-router";
import { UsersPage } from "./utilisateurs";

// Relances WhatsApp : la liste des utilisateurs filtrée sur ceux à recontacter.
export const Route = createFileRoute("/_authed/admin/relances")({
  head: () => ({ meta: [{ title: "Relances — Saly Boutik" }] }),
  component: RelancesPage,
});

function RelancesPage() {
  return <UsersPage mode="relances" />;
}

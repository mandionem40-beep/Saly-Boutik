import { Navigate, Outlet, createFileRoute } from "@tanstack/react-router";
import { AuthGateError, requireSignedIn } from "@/components/auth/AuthGate";
import AdminShell from "@/components/admin/AdminShell";
import { useAuth } from "@/lib/AuthContext";

export const Route = createFileRoute("/_authed")({
  ssr: false,
  beforeLoad: requireSignedIn,
  errorComponent: AuthGateError,
  component: AuthedLayout,
});

function AuthedLayout() {
  const { user } = useAuth();
  const contextUser = Route.useRouteContext()?.user;
  const current = user || contextUser;

  // Un commerçant n'entre jamais dans l'administration : il est renvoyé vers son espace.
  if (current && current.role !== "admin") {
    return <Navigate to="/espace" replace />;
  }

  return (
    <AdminShell>
      <Outlet />
    </AdminShell>
  );
}

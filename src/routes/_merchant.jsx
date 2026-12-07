import { Outlet, createFileRoute } from "@tanstack/react-router";
import { AuthGateError, requireSignedIn } from "@/components/auth/AuthGate";
import MerchantShell from "@/components/merchant/MerchantShell";

export const Route = createFileRoute("/_merchant")({
  ssr: false,
  beforeLoad: requireSignedIn,
  errorComponent: AuthGateError,
  component: MerchantLayout,
});

function MerchantLayout() {
  return (
    <MerchantShell>
      <Outlet />
    </MerchantShell>
  );
}

import { redirect } from "@tanstack/react-router";
import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";
import { UserNotRegistered } from "@/components/auth/UserNotRegistered";
import { authQuery } from "@/lib/AuthContext";

class NotRegisteredError extends Error {}

/**
 * The login gate for a pathless layout route (src/routes/_authed.jsx).
 * Signed out → /login with the way back; signed in but not a user of this
 * app → the not-registered screen. `ssr: false` on the layout: these pages
 * render in the browser only.
 */
export async function requireSignedIn({ context, location }) {
  const { user, error } = await context.queryClient.ensureQueryData(authQuery);
  if (user) return { user };
  if (error?.type === "user_not_registered") throw new NotRegisteredError(error.message);
  throw redirect({ to: "/login", search: { returnTo: location.href }, reloadDocument: true });
}

export function AuthGateError({ error }) {
  return error instanceof NotRegisteredError ? <UserNotRegistered /> : <DefaultCatchBoundary error={error} />;
}

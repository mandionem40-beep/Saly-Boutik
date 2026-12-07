import { UserX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/AuthContext";
import { AuthLayout } from "./AuthLayout";

// Connecté, mais le compte n'est pas autorisé sur cette application.
export function UserNotRegistered() {
  const { logout } = useAuth();
  return (
    <AuthLayout icon={UserX} title="Accès refusé" subtitle="Ton compte n'est pas autorisé sur cette application.">
      <p className="mb-6 text-center text-sm text-foreground">Demande une invitation à l'administrateur, ou connecte-toi avec un autre compte.</p>
      <Button variant="outline" className="h-12 w-full font-medium" onClick={logout}>
        Se déconnecter
      </Button>
    </AuthLayout>
  );
}

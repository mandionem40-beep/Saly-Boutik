import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import Logo from "@/components/site/Logo";

export function NotFound({ children }) {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4 py-24 text-center">
      <Logo to="/" />
      <p className="text-6xl font-semibold tracking-tight">404</p>
      <p className="text-muted-foreground">{children ?? "La page que vous cherchez n'existe pas."}</p>
      <div className="flex gap-2">
        <Button variant="outline" onClick={() => window.history.back()}>
          Retour
        </Button>
        <Button asChild>
          <Link to="/">Accueil</Link>
        </Button>
      </div>
    </div>
  );
}

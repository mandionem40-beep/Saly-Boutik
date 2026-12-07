import { useServerFn } from "@tanstack/react-start";
import { Download } from "lucide-react";
import KpiSection from "@/components/admin/KpiSection";
import { getInstallStats } from "@/lib/install-fns";
import { useAsync } from "@/lib/use-async";

const num = (value) => Number(value || 0).toLocaleString("fr-FR");

/** Nombre d'appareils ayant installé l'application, par système. */
export default function InstallStats() {
  const fetchStats = useServerFn(getInstallStats);
  const { data } = useAsync(() => fetchStats(), []);

  if (!data) return null;

  return (
    <KpiSection
      title="Application installée"
      hint="Un appareil compté une fois, dès la première ouverture depuis l'écran d'accueil."
      columns={4}
      items={[
        { label: "Total installés", value: num(data.total), icon: Download, tone: "primary" },
        { label: "iPhone / iPad", value: num(data.ios) },
        { label: "Android", value: num(data.android) },
        { label: "Ordinateur", value: num(data.desktop) },
        { label: "7 derniers jours", value: num(data.last7) },
      ]}
    />
  );
}

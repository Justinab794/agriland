import { Flag, Package, ShieldOff, Sprout, UserCheck, Users, Wrench } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { AdminMetricCard } from "@/components/admin/admin-metric-card";
import type { AdminOverviewStats } from "@/lib/admin/types";

/** Compact real-count cards for the admin Overview tab — every number comes straight from `getAdminOverviewStats()`, never fabricated. Icons only add scannability; no query or count logic changes here. */
export function AdminOverview({ stats }: { stats: AdminOverviewStats }) {
  const cards: { icon: LucideIcon; label: string; value: number; sub?: string }[] = [
    { icon: Users, label: "Total Users", value: stats.totalUsers },
    { icon: UserCheck, label: "Active Users", value: stats.activeUsers },
    { icon: ShieldOff, label: "Suspended Users", value: stats.suspendedUsers },
    { icon: Flag, label: "Open Reports", value: stats.openReports },
    {
      icon: Sprout,
      label: "Land Listings",
      value: stats.listings.total,
      sub: `${stats.listings.published} published · ${stats.listings.archived} archived`,
    },
    {
      icon: Package,
      label: "Products",
      value: stats.products.total,
      sub: `${stats.products.published} published · ${stats.products.archived} archived`,
    },
    {
      icon: Wrench,
      label: "Equipment & Services",
      value: stats.equipmentServices.total,
      sub: `${stats.equipmentServices.published} published · ${stats.equipmentServices.archived} archived`,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
      {cards.map((card) => (
        <AdminMetricCard key={card.label} icon={card.icon} label={card.label} value={card.value} sub={card.sub} />
      ))}
    </div>
  );
}

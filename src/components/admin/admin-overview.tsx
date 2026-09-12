import { Card, CardContent } from "@/components/ui/card";
import type { AdminOverviewStats } from "@/lib/admin/types";

/** Compact real-count cards for the admin Overview tab — every number comes straight from `getAdminOverviewStats()`, never fabricated. */
export function AdminOverview({ stats }: { stats: AdminOverviewStats }) {
  const cards: { label: string; value: number; sub?: string }[] = [
    { label: "Total Users", value: stats.totalUsers },
    { label: "Active Users", value: stats.activeUsers },
    { label: "Suspended Users", value: stats.suspendedUsers },
    { label: "Open Reports", value: stats.openReports },
    {
      label: "Land Listings",
      value: stats.listings.total,
      sub: `${stats.listings.published} published · ${stats.listings.archived} archived`,
    },
    {
      label: "Products",
      value: stats.products.total,
      sub: `${stats.products.published} published · ${stats.products.archived} archived`,
    },
    {
      label: "Equipment & Services",
      value: stats.equipmentServices.total,
      sub: `${stats.equipmentServices.published} published · ${stats.equipmentServices.archived} archived`,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.label}>
          <CardContent className="flex flex-col gap-0.5 p-3.5">
            <p className="text-xs text-muted-foreground">{card.label}</p>
            <p className="text-2xl font-semibold tabular-nums text-foreground">{card.value}</p>
            {card.sub && <p className="text-xs text-muted-foreground">{card.sub}</p>}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

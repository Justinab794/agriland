"use client";

import { useState } from "react";

import { AdminEquipmentManager } from "@/components/admin/admin-equipment-manager";
import { AdminLandManager } from "@/components/admin/admin-land-manager";
import { AdminOverview } from "@/components/admin/admin-overview";
import { AdminProductManager } from "@/components/admin/admin-product-manager";
import { AdminUsersManager } from "@/components/admin/admin-users-manager";
import { ReportList } from "@/components/admin/report-list";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type {
  AdminEquipmentServiceRow,
  AdminListingRow,
  AdminOverviewStats,
  AdminProductRow,
  AdminUserRow,
  ReportWithTarget,
} from "@/lib/admin/types";

type Section = "overview" | "land" | "products" | "equipment-services" | "users" | "reports";

/**
 * `/admin`'s top-level tabbed layout (Pre-Launch Admin Foundation, Part 3)
 * — mirrors `SellerDashboard`'s pattern exactly: every section's data is
 * preloaded once, server-side, in parallel (see `/admin/page.tsx`), and
 * switching tabs here is pure client state — no refetch, no flicker. At
 * the marketplace's current scale (dozens of rows per content type) this
 * is the right tradeoff; a future scale-up would want per-tab server
 * pagination instead.
 *
 * UI redesign note: the tab row scrolls horizontally on one line instead of
 * wrapping (the previous `flex-wrap` was the exact cause of the reported
 * awkward mobile wrapping) — same `-mx-4 px-4` edge-to-edge bleed pattern
 * already used by `ProductCategoryFilter`'s scrollable chip row, with the
 * scrollbar itself hidden since this is a tab control, not a content list.
 */
export function AdminDashboard({
  overview,
  listings,
  products,
  equipmentServices,
  users,
  reports,
}: {
  overview: AdminOverviewStats;
  listings: AdminListingRow[];
  products: AdminProductRow[];
  equipmentServices: AdminEquipmentServiceRow[];
  users: AdminUserRow[];
  reports: ReportWithTarget[];
}) {
  const [section, setSection] = useState<Section>("overview");

  const tabs: { value: Section; label: string; count?: number }[] = [
    { value: "overview", label: "Overview" },
    { value: "land", label: "Land", count: listings.length },
    { value: "products", label: "Products", count: products.length },
    { value: "equipment-services", label: "Equipment", count: equipmentServices.length },
    { value: "users", label: "Users", count: users.length },
    { value: "reports", label: "Reports", count: reports.length },
  ];

  return (
    <div className="flex flex-col gap-4">
      <Tabs value={section} onValueChange={(value) => value && setSection(value as Section)}>
        <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
          <TabsList className="h-9 w-max min-w-full justify-start gap-1 bg-muted/60 sm:w-fit sm:min-w-0">
            {tabs.map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="shrink-0 gap-1.5 px-2.5 text-sm font-semibold"
              >
                {tab.label}
                {tab.count !== undefined && (
                  <span className="text-xs font-normal text-muted-foreground">{tab.count}</span>
                )}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
      </Tabs>

      {section === "overview" && <AdminOverview stats={overview} />}
      {section === "land" && <AdminLandManager listings={listings} />}
      {section === "products" && <AdminProductManager products={products} />}
      {section === "equipment-services" && <AdminEquipmentManager listings={equipmentServices} />}
      {section === "users" && <AdminUsersManager users={users} />}
      {section === "reports" && <ReportList reports={reports} />}
    </div>
  );
}

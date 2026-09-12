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

  return (
    <div className="flex flex-col gap-4">
      <Tabs value={section} onValueChange={(value) => value && setSection(value as Section)}>
        <TabsList className="h-9 w-full flex-wrap sm:w-fit">
          <TabsTrigger value="overview" className="text-sm font-semibold">
            Overview
          </TabsTrigger>
          <TabsTrigger value="land" className="gap-1.5 text-sm font-semibold">
            Land
            <span className="text-xs font-normal text-muted-foreground">{listings.length}</span>
          </TabsTrigger>
          <TabsTrigger value="products" className="gap-1.5 text-sm font-semibold">
            Products
            <span className="text-xs font-normal text-muted-foreground">{products.length}</span>
          </TabsTrigger>
          <TabsTrigger value="equipment-services" className="gap-1.5 text-sm font-semibold">
            Equipment
            <span className="text-xs font-normal text-muted-foreground">
              {equipmentServices.length}
            </span>
          </TabsTrigger>
          <TabsTrigger value="users" className="gap-1.5 text-sm font-semibold">
            Users
            <span className="text-xs font-normal text-muted-foreground">{users.length}</span>
          </TabsTrigger>
          <TabsTrigger value="reports" className="gap-1.5 text-sm font-semibold">
            Reports
            <span className="text-xs font-normal text-muted-foreground">{reports.length}</span>
          </TabsTrigger>
        </TabsList>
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

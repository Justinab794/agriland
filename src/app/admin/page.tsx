import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { Container } from "@/components/layout/container";
import { isCurrentUserAdmin } from "@/lib/admin/auth";
import { getAllEquipmentServicesForAdmin } from "@/lib/admin/equipment-services";
import { getAllListingsForAdmin } from "@/lib/admin/land";
import { getAdminOverviewStats } from "@/lib/admin/overview";
import { getAllProductsForAdmin } from "@/lib/admin/products";
import { getOpenReportsWithTargets } from "@/lib/admin/queries";
import type {
  AdminEquipmentServiceRow,
  AdminListingRow,
  AdminOverviewStats,
  AdminProductRow,
  AdminUserRow,
  ReportWithTarget,
} from "@/lib/admin/types";
import { getAllUsersForAdmin } from "@/lib/admin/users";
import { getAuthUser } from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "Admin",
};

/**
 * Compact admin dashboard (Pre-Launch Admin Foundation, Part 3) — Overview /
 * Land / Products / Equipment & Services / Users / Reports, all in this one
 * route (no second admin system). Deliberately 404s for a non-admin rather
 * than showing an access-denied message — the panel's existence isn't
 * advertised to a random signed-in user who navigates here.
 * `isCurrentUserAdmin()` is the real security boundary; every mutating
 * action anywhere in this dashboard independently re-checks it server-side
 * too (see `src/lib/admin/*-actions.ts`) — this page-level gate alone is
 * never sufficient on its own.
 *
 * Every data source is fetched once, in parallel, server-side via the
 * service-role client (bypassing RLS deliberately — an admin must see
 * every status, not just `published`) and handed down as plain props; a
 * failure in any one of them degrades that section's tab rather than the
 * whole page (a slow/broken Reports query shouldn't take down Land/Products
 * moderation, and vice versa).
 */
export default async function AdminPage() {
  const user = await getAuthUser();
  if (!user) {
    redirect("/login");
  }

  const isAdmin = await isCurrentUserAdmin();
  if (!isAdmin) {
    notFound();
  }

  const [overviewResult, listingsResult, productsResult, equipmentResult, usersResult, reportsResult] =
    await Promise.allSettled([
      getAdminOverviewStats(),
      getAllListingsForAdmin(),
      getAllProductsForAdmin(),
      getAllEquipmentServicesForAdmin(),
      getAllUsersForAdmin(),
      getOpenReportsWithTargets(),
    ]);

  function unwrap<T>(result: PromiseSettledResult<T>, label: string, fallback: T): T {
    if (result.status === "fulfilled") return result.value;
    console.error(`AdminPage: failed to load ${label}`, result.reason);
    return fallback;
  }

  const overview = unwrap<AdminOverviewStats>(overviewResult, "overview stats", {
    totalUsers: 0,
    activeUsers: 0,
    suspendedUsers: 0,
    listings: { published: 0, archived: 0, total: 0 },
    products: { published: 0, archived: 0, total: 0 },
    equipmentServices: { published: 0, archived: 0, total: 0 },
    openReports: 0,
  });
  const listings = unwrap<AdminListingRow[]>(listingsResult, "listings", []);
  const products = unwrap<AdminProductRow[]>(productsResult, "products", []);
  const equipmentServices = unwrap<AdminEquipmentServiceRow[]>(equipmentResult, "equipment/services", []);
  const users = unwrap<AdminUserRow[]>(usersResult, "users", []);
  const reports = unwrap<ReportWithTarget[]>(reportsResult, "reports", []);

  return (
    <>
      {/* pb-24 clears the fixed mobile bottom nav (see MobileBottomNav — not
          modified here, only this route's own bottom padding); md:pb-8 is
          the normal amount once that nav is hidden at the md breakpoint. */}
      <main className="flex-1 py-5 pb-24 sm:py-6 md:pb-8">
        <Container className="mx-auto flex max-w-5xl flex-col gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">Admin</h1>
            <p className="text-sm text-muted-foreground">Marketplace management</p>
            <p className="mt-0.5 text-xs text-muted-foreground/80">
              Land, products, equipment, users &amp; reports
            </p>
          </div>

          <AdminDashboard
            overview={overview}
            listings={listings}
            products={products}
            equipmentServices={equipmentServices}
            users={users}
            reports={reports}
          />
        </Container>
      </main>
    </>
  );
}

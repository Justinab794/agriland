import "server-only";

import type { AdminOverviewStats } from "@/lib/admin/types";
import { withRetry, withRetryCount } from "@/lib/admin/with-retry";
import { createAdminClient } from "@/lib/supabase/admin-client";

/**
 * Compact real-data counts for the admin Overview tab (Pre-Launch Admin
 * Foundation, Part 3). Every count is a real query result — nothing here
 * is estimated or fabricated. `totalUsers`/`activeUsers` use the same
 * "profiles ∪ suspended" roster as `getAllUsersForAdmin` (see that file's
 * doc comment for why `auth.users` is never queried directly).
 *
 * Admin-dashboard-loading-bug fix: this used to fire a fifth, SEQUENTIAL
 * round-trip after the initial `Promise.all` — re-fetching
 * `suspended_users.user_id` a second time, having already fetched its
 * `count` in the same batch. Fetching the actual rows once (in the initial
 * parallel batch) and deriving the count from `.length` removes that whole
 * extra round-trip — one less thing on the critical path, and one less
 * place a transient failure could hit. Every query here also goes through
 * `withRetry`/`withRetryCount` now (see that file's doc comment for why —
 * this is the actual root cause of the "shows 0, refresh fixes it" bug).
 */
export async function getAdminOverviewStats(): Promise<AdminOverviewStats> {
  const admin = createAdminClient();

  const [
    { data: profileIds, error: profileError },
    { data: suspendedIdRows, error: suspendedError },
    { data: listingStatuses, error: listingError },
    { data: productStatuses, error: productError },
    { data: equipmentStatuses, error: equipmentError },
    { count: openReportsCount, error: reportsError },
  ] = await Promise.all([
    withRetry(() => admin.from("profiles").select("id"), "profiles"),
    withRetry(() => admin.from("suspended_users").select("user_id"), "suspended_users"),
    withRetry(() => admin.from("listings").select("status"), "listing statuses"),
    withRetry(() => admin.from("products").select("status"), "product statuses"),
    withRetry(() => admin.from("equipment_services").select("status"), "equipment/service statuses"),
    withRetryCount(
      () => admin.from("reports").select("id", { count: "exact", head: true }).eq("status", "open"),
      "open reports count",
    ),
  ]);
  if (profileError) throw profileError;
  if (suspendedError) throw suspendedError;
  if (listingError) throw listingError;
  if (productError) throw productError;
  if (equipmentError) throw equipmentError;
  if (reportsError) throw reportsError;

  const suspendedCount = suspendedIdRows.length;
  const totalUsers = new Set([...profileIds.map((row) => row.id), ...suspendedIdRows.map((row) => row.user_id)])
    .size;

  return {
    totalUsers,
    activeUsers: totalUsers - suspendedCount,
    suspendedUsers: suspendedCount,
    listings: countStatuses(listingStatuses.map((row) => row.status)),
    products: countStatuses(productStatuses.map((row) => row.status)),
    equipmentServices: countStatuses(equipmentStatuses.map((row) => row.status)),
    openReports: openReportsCount ?? 0,
  };
}

function countStatuses(statuses: string[]): { published: number; archived: number; total: number } {
  return {
    published: statuses.filter((status) => status === "published").length,
    archived: statuses.filter((status) => status === "archived").length,
    total: statuses.length,
  };
}

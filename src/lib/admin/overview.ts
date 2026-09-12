import "server-only";

import type { AdminOverviewStats } from "@/lib/admin/types";
import { createAdminClient } from "@/lib/supabase/admin-client";

/**
 * Compact real-data counts for the admin Overview tab (Pre-Launch Admin
 * Foundation, Part 3). Every count is a real query result — nothing here
 * is estimated or fabricated. `totalUsers`/`activeUsers` use the same
 * "profiles ∪ suspended" roster as `getAllUsersForAdmin` (see that file's
 * doc comment for why `auth.users` is never queried directly).
 */
export async function getAdminOverviewStats(): Promise<AdminOverviewStats> {
  const admin = createAdminClient();

  const [
    { data: profileIds, error: profileError },
    { count: suspendedCount, error: suspendedError },
    { data: listingStatuses, error: listingError },
    { data: productStatuses, error: productError },
    { data: equipmentStatuses, error: equipmentError },
    { count: openReportsCount, error: reportsError },
  ] = await Promise.all([
    admin.from("profiles").select("id"),
    admin.from("suspended_users").select("user_id", { count: "exact", head: true }),
    admin.from("listings").select("status"),
    admin.from("products").select("status"),
    admin.from("equipment_services").select("status"),
    admin.from("reports").select("id", { count: "exact", head: true }).eq("status", "open"),
  ]);
  if (profileError) throw profileError;
  if (suspendedError) throw suspendedError;
  if (listingError) throw listingError;
  if (productError) throw productError;
  if (equipmentError) throw equipmentError;
  if (reportsError) throw reportsError;

  const { data: suspendedIdRows, error: suspendedIdsError } = await admin
    .from("suspended_users")
    .select("user_id");
  if (suspendedIdsError) throw suspendedIdsError;

  const totalUsers = new Set([...profileIds.map((row) => row.id), ...suspendedIdRows.map((row) => row.user_id)])
    .size;

  return {
    totalUsers,
    activeUsers: totalUsers - (suspendedCount ?? 0),
    suspendedUsers: suspendedCount ?? 0,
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

import "server-only";

import type { AdminUserRow } from "@/lib/admin/types";
import { withRetry } from "@/lib/admin/with-retry";
import { createAdminClient } from "@/lib/supabase/admin-client";

/**
 * Admin-scoped user browsing/moderation (Pre-Launch Admin Foundation, Part
 * 3). Deliberately never touches `auth.users` or the Supabase Auth admin
 * API (no `auth.admin.listUsers()`/`getUserById()`) — the same "profiles
 * only, no email/phone/OTP" boundary already established in
 * `src/lib/admin/queries.ts`'s `getOpenReportsWithTargets`. That means the
 * roster here is every user with a `public.profiles` row (i.e. has ever set
 * a display name) unioned with every currently-suspended user (so a
 * suspension always stays reachable/reversible even if the user never set
 * a display name) — a buyer-only account that never listed anything and
 * never set a display name has no public footprint anywhere else in this
 * app either, so it does not appear here. This is a deliberate scope limit
 * of the "profiles only" privacy boundary, not a bug.
 */
export async function getAllUsersForAdmin(): Promise<AdminUserRow[]> {
  const admin = createAdminClient();

  const [
    { data: profileRows, error: profileError },
    { data: suspendedRows, error: suspendedError },
    { data: listingOwners, error: listingError },
    { data: productVendors, error: productError },
    { data: equipmentOwners, error: equipmentError },
  ] = await Promise.all([
    withRetry(() => admin.from("profiles").select("id, display_name, created_at"), "profiles"),
    withRetry(() => admin.from("suspended_users").select("user_id"), "suspended users"),
    withRetry(() => admin.from("listings").select("owner_id"), "listing owners"),
    withRetry(() => admin.from("products").select("vendor_id"), "product vendors"),
    withRetry(() => admin.from("equipment_services").select("owner_id"), "equipment/service owners"),
  ]);
  if (profileError) throw profileError;
  if (suspendedError) throw suspendedError;
  if (listingError) throw listingError;
  if (productError) throw productError;
  if (equipmentError) throw equipmentError;

  const suspendedIds = new Set(suspendedRows.map((row) => row.user_id));

  const listingCountByOwner = countBy(listingOwners.map((row) => row.owner_id));
  const productCountByVendor = countBy(productVendors.map((row) => row.vendor_id));
  const equipmentCountByOwner = countBy(equipmentOwners.map((row) => row.owner_id));

  const userIds = new Set<string>([...profileRows.map((row) => row.id), ...suspendedIds]);
  const profileById = new Map(profileRows.map((row) => [row.id, row]));

  return Array.from(userIds)
    .map((id): AdminUserRow => {
      const profile = profileById.get(id);
      return {
        id,
        displayName: profile?.display_name ?? null,
        createdAt: profile?.created_at ?? "",
        isSuspended: suspendedIds.has(id),
        listingCount: listingCountByOwner.get(id) ?? 0,
        productCount: productCountByVendor.get(id) ?? 0,
        equipmentServiceCount: equipmentCountByOwner.get(id) ?? 0,
      };
    })
    .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
}

function countBy(ids: string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
  return counts;
}

/**
 * Direct admin action, not tied to a report — reuses the exact same
 * `public.suspended_users` mechanism as `adminSuspendUserAndResolveReport`
 * (see `src/lib/admin/queries.ts`), just without a report to resolve
 * alongside it.
 */
export async function adminSuspendUser(userId: string, adminUserId: string): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin
    .from("suspended_users")
    .upsert({ user_id: userId, suspended_by: adminUserId }, { onConflict: "user_id" });
  if (error) throw error;
}

/** Un-suspends a user — removes their `suspended_users` row. Does not touch `auth.users`. */
export async function adminRestoreUser(userId: string): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin.from("suspended_users").delete().eq("user_id", userId);
  if (error) throw error;
}

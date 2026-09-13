import "server-only";

import type { ReportWithTarget } from "@/lib/admin/types";
import { withRetry } from "@/lib/admin/with-retry";
import type { Report } from "@/lib/reports/types";
import { createAdminClient } from "@/lib/supabase/admin-client";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Privileged reads/writes for Phase 2F admin operations. Every export here
 * uses the service-role client (bypasses RLS) — only ever call these after
 * `isCurrentUserAdmin()` has confirmed the caller is allowed to, from
 * `src/lib/admin/actions.ts`. Never used for ordinary user-scoped
 * operations the regular RLS-respecting clients already handle safely.
 *
 * IMPORTANT: display names shown to admins come only from
 * `public.profiles.display_name` — never from `auth.users` (no email, no
 * phone, no `auth.admin.getUserById()`). `profiles` structurally has no
 * private fields to leak even with RLS bypassed.
 */

type AdminClient = ReturnType<typeof createAdminClient>;
type ReportRow = Database["public"]["Tables"]["reports"]["Row"];

function mapReportRow(row: ReportRow): Report {
  return {
    id: row.id,
    reporterId: row.reporter_id,
    targetType: row.target_type,
    listingId: row.listing_id,
    productId: row.product_id,
    equipmentServiceId: row.equipment_service_id,
    reportedUserId: row.reported_user_id,
    reason: row.reason,
    status: row.status,
    resolvedAt: row.resolved_at,
    resolvedBy: row.resolved_by,
    createdAt: row.created_at,
  };
}

async function getListingTitlesById(
  admin: AdminClient,
  listingIds: string[],
): Promise<Map<string, string>> {
  if (listingIds.length === 0) return new Map();
  const { data, error } = await withRetry(
    () => admin.from("listings").select("id, title").in("id", listingIds),
    "report target listing titles",
  );
  if (error) throw error;
  return new Map(data.map((row) => [row.id, row.title]));
}

async function getProductTitlesById(
  admin: AdminClient,
  productIds: string[],
): Promise<Map<string, string>> {
  if (productIds.length === 0) return new Map();
  const { data, error } = await withRetry(
    () => admin.from("products").select("id, title").in("id", productIds),
    "report target product titles",
  );
  if (error) throw error;
  return new Map(data.map((row) => [row.id, row.title]));
}

async function getEquipmentServiceTitlesById(
  admin: AdminClient,
  listingIds: string[],
): Promise<Map<string, string>> {
  if (listingIds.length === 0) return new Map();
  const { data, error } = await withRetry(
    () => admin.from("equipment_services").select("id, title").in("id", listingIds),
    "report target equipment/service titles",
  );
  if (error) throw error;
  return new Map(data.map((row) => [row.id, row.title]));
}

async function getProfileDisplayNamesById(
  admin: AdminClient,
  userIds: string[],
): Promise<Map<string, string>> {
  if (userIds.length === 0) return new Map();
  const { data, error } = await withRetry(
    () => admin.from("profiles").select("id, display_name").in("id", userIds),
    "report participant display names",
  );
  if (error) throw error;
  return new Map(
    data
      .filter((row): row is { id: string; display_name: string } => row.display_name !== null)
      .map((row) => [row.id, row.display_name]),
  );
}

/**
 * Open reports, newest first, with target/reporter context resolved.
 * Bypasses RLS deliberately (an admin must be able to review a report
 * about a draft/rejected listing, or a user profile that isn't publicly
 * visible) — but only ever reads `listings.title` and
 * `profiles.display_name`, never `auth.users`.
 */
export async function getOpenReportsWithTargets(): Promise<ReportWithTarget[]> {
  const admin = createAdminClient();

  const { data: reportRows, error } = await withRetry(
    () => admin.from("reports").select().eq("status", "open").order("created_at", { ascending: false }),
    "open reports",
  );
  if (error) throw error;
  if (reportRows.length === 0) return [];

  const listingIds = Array.from(
    new Set(reportRows.filter((row) => row.listing_id).map((row) => row.listing_id as string)),
  );
  const productIds = Array.from(
    new Set(reportRows.filter((row) => row.product_id).map((row) => row.product_id as string)),
  );
  const equipmentServiceIds = Array.from(
    new Set(
      reportRows
        .filter((row) => row.equipment_service_id)
        .map((row) => row.equipment_service_id as string),
    ),
  );
  const profileIds = Array.from(
    new Set([
      ...reportRows.map((row) => row.reporter_id),
      ...reportRows
        .filter((row) => row.reported_user_id)
        .map((row) => row.reported_user_id as string),
    ]),
  );

  const [listingTitleById, productTitleById, equipmentServiceTitleById, displayNameById] =
    await Promise.all([
      getListingTitlesById(admin, listingIds),
      getProductTitlesById(admin, productIds),
      getEquipmentServiceTitlesById(admin, equipmentServiceIds),
      getProfileDisplayNamesById(admin, profileIds),
    ]);

  return reportRows.map((row) => {
    const report = mapReportRow(row);
    return {
      ...report,
      listingTitle: report.listingId ? (listingTitleById.get(report.listingId) ?? null) : null,
      productTitle: report.productId ? (productTitleById.get(report.productId) ?? null) : null,
      equipmentServiceTitle: report.equipmentServiceId
        ? (equipmentServiceTitleById.get(report.equipmentServiceId) ?? null)
        : null,
      reportedUserDisplayName: report.reportedUserId
        ? (displayNameById.get(report.reportedUserId) ?? null)
        : null,
      reporterDisplayName: displayNameById.get(report.reporterId) ?? null,
    };
  });
}

/**
 * Admin-only: sets a listing's status to `rejected` — the existing
 * moderation-distinct status from Phase 2A (deliberately not `archived`,
 * which means owner-initiated unpublish) — and resolves the report in one
 * operation.
 */
export async function adminRemoveListingAndResolveReport(
  reportId: string,
  listingId: string,
  adminUserId: string,
): Promise<void> {
  const admin = createAdminClient();

  const { error: listingError } = await admin
    .from("listings")
    .update({ status: "rejected" })
    .eq("id", listingId);
  if (listingError) throw listingError;

  const { error: reportError } = await admin
    .from("reports")
    .update({ status: "resolved", resolved_at: new Date().toISOString(), resolved_by: adminUserId })
    .eq("id", reportId);
  if (reportError) throw reportError;
}

/**
 * Admin-only: sets a product's status to `rejected` (same moderation-hide
 * semantics as `adminRemoveListingAndResolveReport`) and resolves the
 * report in one operation.
 */
export async function adminRemoveProductAndResolveReport(
  reportId: string,
  productId: string,
  adminUserId: string,
): Promise<void> {
  const admin = createAdminClient();

  const { error: productError } = await admin
    .from("products")
    .update({ status: "rejected" })
    .eq("id", productId);
  if (productError) throw productError;

  const { error: reportError } = await admin
    .from("reports")
    .update({ status: "resolved", resolved_at: new Date().toISOString(), resolved_by: adminUserId })
    .eq("id", reportId);
  if (reportError) throw reportError;
}

/**
 * Admin-only: sets an equipment/service listing's status to `rejected`
 * (same moderation-hide semantics as `adminRemoveListingAndResolveReport`)
 * and resolves the report in one operation.
 */
export async function adminRemoveEquipmentServiceAndResolveReport(
  reportId: string,
  equipmentServiceId: string,
  adminUserId: string,
): Promise<void> {
  const admin = createAdminClient();

  const { error: listingError } = await admin
    .from("equipment_services")
    .update({ status: "rejected" })
    .eq("id", equipmentServiceId);
  if (listingError) throw listingError;

  const { error: reportError } = await admin
    .from("reports")
    .update({ status: "resolved", resolved_at: new Date().toISOString(), resolved_by: adminUserId })
    .eq("id", reportId);
  if (reportError) throw reportError;
}

/**
 * Admin-only: application-level suspension only (see
 * `public.suspended_users` — `auth.users` is never touched, Supabase
 * Auth's ban mechanism is never used) — and resolves the report in one
 * operation.
 */
export async function adminSuspendUserAndResolveReport(
  reportId: string,
  userId: string,
  adminUserId: string,
): Promise<void> {
  const admin = createAdminClient();

  const { error: suspendError } = await admin
    .from("suspended_users")
    .upsert({ user_id: userId, suspended_by: adminUserId }, { onConflict: "user_id" });
  if (suspendError) throw suspendError;

  const { error: reportError } = await admin
    .from("reports")
    .update({ status: "resolved", resolved_at: new Date().toISOString(), resolved_by: adminUserId })
    .eq("id", reportId);
  if (reportError) throw reportError;
}

/** Admin-only: dismisses a report with no further action taken. */
export async function adminDismissReport(reportId: string, adminUserId: string): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin
    .from("reports")
    .update({ status: "dismissed", resolved_at: new Date().toISOString(), resolved_by: adminUserId })
    .eq("id", reportId);
  if (error) throw error;
}

/**
 * Used by the suspension gate in `src/lib/listings/actions.ts` and
 * `enquiry-actions.ts` before allowing a user to create a listing or
 * submit an enquiry. Fails open (returns `false`) on any failure —
 * including `createAdminClient()` itself throwing (e.g. `SUPABASE_SECRET_KEY`
 * not configured yet) — moderation is reactive and non-critical-path; it
 * must never take down "List Your Land" or "Contact Owner" for every
 * legitimate user just because the admin feature isn't fully set up.
 */
export async function isUserSuspended(userId: string): Promise<boolean> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("suspended_users")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw error;
    return data !== null;
  } catch (error) {
    console.error("isUserSuspended: lookup failed", error);
    return false;
  }
}

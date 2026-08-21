"use server";

import { revalidatePath } from "next/cache";

import { isCurrentUserAdmin } from "@/lib/admin/auth";
import {
  adminDismissReport,
  adminRemoveListingAndResolveReport,
  adminSuspendUserAndResolveReport,
} from "@/lib/admin/queries";
import { getAuthUser } from "@/lib/supabase/auth";

export type AdminActionResult = { ok: true } | { ok: false; message: string };

/**
 * Every admin Server Action calls this first — independent of whatever the
 * UI shows or hides. `/admin` returning 404 for non-admins is not the
 * security boundary; this check, run again on every mutating request, is.
 */
async function requireAdmin(): Promise<
  { ok: true; adminUserId: string } | { ok: false; message: string }
> {
  const user = await getAuthUser();
  if (!user) {
    return { ok: false, message: "You must be signed in." };
  }
  const isAdmin = await isCurrentUserAdmin();
  if (!isAdmin) {
    return { ok: false, message: "You don't have permission to do this." };
  }
  return { ok: true, adminUserId: user.id };
}

export async function removeListingAction(
  reportId: string,
  listingId: string,
): Promise<AdminActionResult> {
  const auth = await requireAdmin();
  if (!auth.ok) return auth;

  try {
    await adminRemoveListingAndResolveReport(reportId, listingId, auth.adminUserId);
  } catch (error) {
    console.error("removeListingAction failed", error);
    return { ok: false, message: "Couldn't remove this listing. Please try again." };
  }

  revalidatePath("/admin");
  return { ok: true };
}

export async function suspendUserAction(
  reportId: string,
  userId: string,
): Promise<AdminActionResult> {
  const auth = await requireAdmin();
  if (!auth.ok) return auth;

  try {
    await adminSuspendUserAndResolveReport(reportId, userId, auth.adminUserId);
  } catch (error) {
    console.error("suspendUserAction failed", error);
    return { ok: false, message: "Couldn't suspend this user. Please try again." };
  }

  revalidatePath("/admin");
  return { ok: true };
}

export async function dismissReportAction(reportId: string): Promise<AdminActionResult> {
  const auth = await requireAdmin();
  if (!auth.ok) return auth;

  try {
    await adminDismissReport(reportId, auth.adminUserId);
  } catch (error) {
    console.error("dismissReportAction failed", error);
    return { ok: false, message: "Couldn't dismiss this report. Please try again." };
  }

  revalidatePath("/admin");
  return { ok: true };
}

"use server";

import { revalidatePath } from "next/cache";

import { requireAdminUser } from "@/lib/admin/auth";
import {
  adminArchiveListing,
  adminDeleteListing,
  adminHideListing,
  adminRestoreListing,
} from "@/lib/admin/land";

export type AdminActionResult = { ok: true } | { ok: false; message: string };

/** Every export here independently re-verifies admin status via `requireAdminUser()` — see that function's own doc comment. */

export async function adminArchiveListingAction(listingId: string): Promise<AdminActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth;
  try {
    await adminArchiveListing(listingId);
  } catch (error) {
    console.error("adminArchiveListingAction failed", error);
    return { ok: false, message: "Couldn't archive this listing. Please try again." };
  }
  revalidatePath("/admin");
  return { ok: true };
}

export async function adminRestoreListingAction(listingId: string): Promise<AdminActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth;
  try {
    await adminRestoreListing(listingId);
  } catch (error) {
    console.error("adminRestoreListingAction failed", error);
    return { ok: false, message: "Couldn't restore this listing. Please try again." };
  }
  revalidatePath("/admin");
  return { ok: true };
}

export async function adminHideListingAction(listingId: string): Promise<AdminActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth;
  try {
    await adminHideListing(listingId);
  } catch (error) {
    console.error("adminHideListingAction failed", error);
    return { ok: false, message: "Couldn't hide this listing. Please try again." };
  }
  revalidatePath("/admin");
  return { ok: true };
}

export async function adminDeleteListingAction(listingId: string): Promise<AdminActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth;
  try {
    await adminDeleteListing(listingId);
  } catch (error) {
    console.error("adminDeleteListingAction failed", error);
    return { ok: false, message: "Couldn't delete this listing. Please try again." };
  }
  revalidatePath("/admin");
  return { ok: true };
}

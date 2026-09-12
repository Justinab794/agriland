"use server";

import { revalidatePath } from "next/cache";

import { requireAdminUser } from "@/lib/admin/auth";
import {
  adminDismissReport,
  adminRemoveEquipmentServiceAndResolveReport,
  adminRemoveListingAndResolveReport,
  adminRemoveProductAndResolveReport,
  adminSuspendUserAndResolveReport,
} from "@/lib/admin/queries";

export type AdminActionResult = { ok: true } | { ok: false; message: string };

export async function removeListingAction(
  reportId: string,
  listingId: string,
): Promise<AdminActionResult> {
  const auth = await requireAdminUser();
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

export async function removeProductAction(
  reportId: string,
  productId: string,
): Promise<AdminActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth;

  try {
    await adminRemoveProductAndResolveReport(reportId, productId, auth.adminUserId);
  } catch (error) {
    console.error("removeProductAction failed", error);
    return { ok: false, message: "Couldn't remove this product. Please try again." };
  }

  revalidatePath("/admin");
  return { ok: true };
}

export async function removeEquipmentServiceAction(
  reportId: string,
  equipmentServiceId: string,
): Promise<AdminActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth;

  try {
    await adminRemoveEquipmentServiceAndResolveReport(reportId, equipmentServiceId, auth.adminUserId);
  } catch (error) {
    console.error("removeEquipmentServiceAction failed", error);
    return { ok: false, message: "Couldn't remove this listing. Please try again." };
  }

  revalidatePath("/admin");
  return { ok: true };
}

export async function suspendUserAction(
  reportId: string,
  userId: string,
): Promise<AdminActionResult> {
  const auth = await requireAdminUser();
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
  const auth = await requireAdminUser();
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

"use server";

import { revalidatePath } from "next/cache";

import { requireAdminUser } from "@/lib/admin/auth";
import {
  adminArchiveEquipmentService,
  adminDeleteEquipmentService,
  adminHideEquipmentService,
  adminRestoreEquipmentService,
} from "@/lib/admin/equipment-services";

export type AdminActionResult = { ok: true } | { ok: false; message: string };

export async function adminArchiveEquipmentServiceAction(
  listingId: string,
): Promise<AdminActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth;
  try {
    await adminArchiveEquipmentService(listingId);
  } catch (error) {
    console.error("adminArchiveEquipmentServiceAction failed", error);
    return { ok: false, message: "Couldn't archive this listing. Please try again." };
  }
  revalidatePath("/admin");
  return { ok: true };
}

export async function adminRestoreEquipmentServiceAction(
  listingId: string,
): Promise<AdminActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth;
  try {
    await adminRestoreEquipmentService(listingId);
  } catch (error) {
    console.error("adminRestoreEquipmentServiceAction failed", error);
    return { ok: false, message: "Couldn't restore this listing. Please try again." };
  }
  revalidatePath("/admin");
  return { ok: true };
}

export async function adminHideEquipmentServiceAction(
  listingId: string,
): Promise<AdminActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth;
  try {
    await adminHideEquipmentService(listingId);
  } catch (error) {
    console.error("adminHideEquipmentServiceAction failed", error);
    return { ok: false, message: "Couldn't hide this listing. Please try again." };
  }
  revalidatePath("/admin");
  return { ok: true };
}

export async function adminDeleteEquipmentServiceAction(
  listingId: string,
): Promise<AdminActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth;
  try {
    await adminDeleteEquipmentService(listingId);
  } catch (error) {
    console.error("adminDeleteEquipmentServiceAction failed", error);
    return { ok: false, message: "Couldn't delete this listing. Please try again." };
  }
  revalidatePath("/admin");
  return { ok: true };
}

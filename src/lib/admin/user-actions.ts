"use server";

import { revalidatePath } from "next/cache";

import { requireAdminUser } from "@/lib/admin/auth";
import { adminRestoreUser, adminSuspendUser } from "@/lib/admin/users";

export type AdminActionResult = { ok: true } | { ok: false; message: string };

export async function adminSuspendUserDirectAction(userId: string): Promise<AdminActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth;
  if (userId === auth.adminUserId) {
    return { ok: false, message: "You can't suspend your own admin account." };
  }
  try {
    await adminSuspendUser(userId, auth.adminUserId);
  } catch (error) {
    console.error("adminSuspendUserDirectAction failed", error);
    return { ok: false, message: "Couldn't suspend this user. Please try again." };
  }
  revalidatePath("/admin");
  return { ok: true };
}

export async function adminRestoreUserAction(userId: string): Promise<AdminActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth;
  try {
    await adminRestoreUser(userId);
  } catch (error) {
    console.error("adminRestoreUserAction failed", error);
    return { ok: false, message: "Couldn't restore this user. Please try again." };
  }
  revalidatePath("/admin");
  return { ok: true };
}

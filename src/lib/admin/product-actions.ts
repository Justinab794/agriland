"use server";

import { revalidatePath } from "next/cache";

import { requireAdminUser } from "@/lib/admin/auth";
import {
  adminArchiveProduct,
  adminDeleteProduct,
  adminHideProduct,
  adminRestoreProduct,
} from "@/lib/admin/products";

export type AdminActionResult = { ok: true } | { ok: false; message: string };

export async function adminArchiveProductAction(productId: string): Promise<AdminActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth;
  try {
    await adminArchiveProduct(productId);
  } catch (error) {
    console.error("adminArchiveProductAction failed", error);
    return { ok: false, message: "Couldn't archive this product. Please try again." };
  }
  revalidatePath("/admin");
  return { ok: true };
}

export async function adminRestoreProductAction(productId: string): Promise<AdminActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth;
  try {
    await adminRestoreProduct(productId);
  } catch (error) {
    console.error("adminRestoreProductAction failed", error);
    return { ok: false, message: "Couldn't restore this product. Please try again." };
  }
  revalidatePath("/admin");
  return { ok: true };
}

export async function adminHideProductAction(productId: string): Promise<AdminActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth;
  try {
    await adminHideProduct(productId);
  } catch (error) {
    console.error("adminHideProductAction failed", error);
    return { ok: false, message: "Couldn't hide this product. Please try again." };
  }
  revalidatePath("/admin");
  return { ok: true };
}

export async function adminDeleteProductAction(productId: string): Promise<AdminActionResult> {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth;
  try {
    await adminDeleteProduct(productId);
  } catch (error) {
    console.error("adminDeleteProductAction failed", error);
    return { ok: false, message: "Couldn't delete this product. Please try again." };
  }
  revalidatePath("/admin");
  return { ok: true };
}

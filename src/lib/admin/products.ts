import "server-only";

import type { AdminProductRow } from "@/lib/admin/types";
import { adminDeleteStorageObjects } from "@/lib/admin/storage";
import type { ProductStatus } from "@/lib/products/types";
import { createAdminClient } from "@/lib/supabase/admin-client";
import { productImagePathFromUrl } from "@/lib/supabase/storage";

/** See `src/lib/admin/land.ts`'s top comment — same shape and status semantics, for products. */

const PRODUCT_IMAGES_BUCKET = "product-images";

type AdminClient = ReturnType<typeof createAdminClient>;

export interface AdminProductFilters {
  status?: ProductStatus;
  categoryId?: string;
  search?: string;
}

export async function getAllProductsForAdmin(
  filters: AdminProductFilters = {},
): Promise<AdminProductRow[]> {
  const admin = createAdminClient();

  let query = admin
    .from("products")
    .select("id, title, vendor_id, category_id, price, status, created_at")
    .order("created_at", { ascending: false });
  if (filters.status) query = query.eq("status", filters.status);
  if (filters.categoryId) query = query.eq("category_id", filters.categoryId);
  if (filters.search) query = query.ilike("title", `%${filters.search}%`);

  const { data, error } = await query;
  if (error) throw error;
  if (data.length === 0) return [];

  const productIds = data.map((row) => row.id);
  const vendorIds = Array.from(new Set(data.map((row) => row.vendor_id)));
  const categoryIds = Array.from(new Set(data.map((row) => row.category_id)));

  const [
    { data: profileRows, error: profileError },
    { data: categoryRows, error: categoryError },
    coverImageById,
  ] = await Promise.all([
    admin.from("profiles").select("id, display_name").in("id", vendorIds),
    admin.from("product_categories").select("id, name").in("id", categoryIds),
    getCoverImagesByProductId(admin, productIds),
  ]);
  if (profileError) throw profileError;
  if (categoryError) throw categoryError;

  const displayNameById = new Map(profileRows.map((row) => [row.id, row.display_name]));
  const categoryNameById = new Map(categoryRows.map((row) => [row.id, row.name]));

  return data.map((row) => ({
    id: row.id,
    title: row.title,
    vendorId: row.vendor_id,
    vendorDisplayName: displayNameById.get(row.vendor_id) ?? null,
    categoryName: categoryNameById.get(row.category_id) ?? "Other",
    price: row.price,
    status: row.status,
    createdAt: row.created_at,
    coverImageUrl: coverImageById.get(row.id) ?? null,
  }));
}

/** See `getCoverImagesByListingId` in `src/lib/admin/land.ts` — same one-query-for-the-batch reasoning, for products. */
async function getCoverImagesByProductId(
  admin: AdminClient,
  productIds: string[],
): Promise<Map<string, string>> {
  if (productIds.length === 0) return new Map();
  const { data, error } = await admin
    .from("product_images")
    .select("product_id, image_url, sort_order")
    .in("product_id", productIds)
    .order("sort_order", { ascending: true });
  if (error) throw error;

  const coverByProductId = new Map<string, string>();
  for (const row of data) {
    if (!coverByProductId.has(row.product_id)) coverByProductId.set(row.product_id, row.image_url);
  }
  return coverByProductId;
}

async function setProductStatus(productId: string, status: ProductStatus): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin.from("products").update({ status }).eq("id", productId);
  if (error) throw error;
}

export async function adminArchiveProduct(productId: string): Promise<void> {
  await setProductStatus(productId, "archived");
}

export async function adminRestoreProduct(productId: string): Promise<void> {
  await setProductStatus(productId, "published");
}

export async function adminHideProduct(productId: string): Promise<void> {
  await setProductStatus(productId, "rejected");
}

/** See `adminDeleteListing`'s doc comment — identical reasoning, for products. */
export async function adminDeleteProduct(productId: string): Promise<void> {
  const admin = createAdminClient();

  const { data: images, error: imagesError } = await admin
    .from("product_images")
    .select("image_url")
    .eq("product_id", productId);
  if (imagesError) throw imagesError;

  const { error: deleteError } = await admin.from("products").delete().eq("id", productId);
  if (deleteError) throw deleteError;

  const paths = images
    .map((row) => productImagePathFromUrl(row.image_url))
    .filter((path): path is string => path !== null);
  await adminDeleteStorageObjects(PRODUCT_IMAGES_BUCKET, paths);
}

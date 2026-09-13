import "server-only";

import type { AdminEquipmentServiceRow } from "@/lib/admin/types";
import { adminDeleteStorageObjects } from "@/lib/admin/storage";
import { withRetry } from "@/lib/admin/with-retry";
import type { EquipmentServiceStatus } from "@/lib/equipment-services/types";
import { createAdminClient } from "@/lib/supabase/admin-client";
import { equipmentServiceImagePathFromUrl } from "@/lib/supabase/storage";

/** See `src/lib/admin/land.ts`'s top comment — same shape and status semantics, for equipment/services. */

const EQUIPMENT_SERVICE_IMAGES_BUCKET = "equipment-service-images";

type AdminClient = ReturnType<typeof createAdminClient>;

export interface AdminEquipmentServiceFilters {
  status?: EquipmentServiceStatus;
  categoryId?: string;
  listingType?: "equipment" | "service";
  search?: string;
}

export async function getAllEquipmentServicesForAdmin(
  filters: AdminEquipmentServiceFilters = {},
): Promise<AdminEquipmentServiceRow[]> {
  const admin = createAdminClient();

  const { data, error } = await withRetry(() => {
    let query = admin
      .from("equipment_services")
      .select("id, title, owner_id, category_id, listing_type, price_amount, status, created_at")
      .order("created_at", { ascending: false });
    if (filters.status) query = query.eq("status", filters.status);
    if (filters.categoryId) query = query.eq("category_id", filters.categoryId);
    if (filters.listingType) query = query.eq("listing_type", filters.listingType);
    if (filters.search) query = query.ilike("title", `%${filters.search}%`);
    return query;
  }, "equipment/services");
  if (error) throw error;
  if (data.length === 0) return [];

  const listingIds = data.map((row) => row.id);
  const ownerIds = Array.from(new Set(data.map((row) => row.owner_id)));
  const categoryIds = Array.from(new Set(data.map((row) => row.category_id)));

  const [
    { data: profileRows, error: profileError },
    { data: categoryRows, error: categoryError },
    coverImageById,
  ] = await Promise.all([
    withRetry(
      () => admin.from("profiles").select("id, display_name").in("id", ownerIds),
      "equipment/service owner profiles",
    ),
    withRetry(
      () => admin.from("equipment_service_categories").select("id, name").in("id", categoryIds),
      "equipment/service categories",
    ),
    getCoverImagesByListingId(admin, listingIds),
  ]);
  if (profileError) throw profileError;
  if (categoryError) throw categoryError;

  const displayNameById = new Map(profileRows.map((row) => [row.id, row.display_name]));
  const categoryNameById = new Map(categoryRows.map((row) => [row.id, row.name]));

  return data.map((row) => ({
    id: row.id,
    title: row.title,
    ownerId: row.owner_id,
    ownerDisplayName: displayNameById.get(row.owner_id) ?? null,
    categoryName: categoryNameById.get(row.category_id) ?? "Other",
    listingType: row.listing_type,
    priceAmount: row.price_amount,
    status: row.status,
    createdAt: row.created_at,
    coverImageUrl: coverImageById.get(row.id) ?? null,
  }));
}

/** See `getCoverImagesByListingId` in `src/lib/admin/land.ts` — same one-query-for-the-batch reasoning, for equipment/services. */
async function getCoverImagesByListingId(
  admin: AdminClient,
  listingIds: string[],
): Promise<Map<string, string>> {
  if (listingIds.length === 0) return new Map();
  const { data, error } = await withRetry(
    () =>
      admin
        .from("equipment_service_images")
        .select("listing_id, image_url, sort_order")
        .in("listing_id", listingIds)
        .order("sort_order", { ascending: true }),
    "equipment/service cover images",
  );
  if (error) throw error;

  const coverByListingId = new Map<string, string>();
  for (const row of data) {
    if (!coverByListingId.has(row.listing_id)) coverByListingId.set(row.listing_id, row.image_url);
  }
  return coverByListingId;
}

async function setEquipmentServiceStatus(
  listingId: string,
  status: EquipmentServiceStatus,
): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin.from("equipment_services").update({ status }).eq("id", listingId);
  if (error) throw error;
}

export async function adminArchiveEquipmentService(listingId: string): Promise<void> {
  await setEquipmentServiceStatus(listingId, "archived");
}

export async function adminRestoreEquipmentService(listingId: string): Promise<void> {
  await setEquipmentServiceStatus(listingId, "published");
}

export async function adminHideEquipmentService(listingId: string): Promise<void> {
  await setEquipmentServiceStatus(listingId, "rejected");
}

/** See `adminDeleteListing`'s doc comment — identical reasoning, for equipment/services. */
export async function adminDeleteEquipmentService(listingId: string): Promise<void> {
  const admin = createAdminClient();

  const { data: images, error: imagesError } = await admin
    .from("equipment_service_images")
    .select("image_url")
    .eq("listing_id", listingId);
  if (imagesError) throw imagesError;

  const { error: deleteError } = await admin.from("equipment_services").delete().eq("id", listingId);
  if (deleteError) throw deleteError;

  const paths = images
    .map((row) => equipmentServiceImagePathFromUrl(row.image_url))
    .filter((path): path is string => path !== null);
  await adminDeleteStorageObjects(EQUIPMENT_SERVICE_IMAGES_BUCKET, paths);
}

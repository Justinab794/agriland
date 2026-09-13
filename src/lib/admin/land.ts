import "server-only";

import type { AdminListingRow } from "@/lib/admin/types";
import { listingImagePathFromUrl } from "@/lib/supabase/storage";
import { adminDeleteStorageObjects } from "@/lib/admin/storage";
import { withRetry } from "@/lib/admin/with-retry";
import { createAdminClient } from "@/lib/supabase/admin-client";
import type { ListingStatus } from "@/lib/listings/types";

/**
 * Admin-scoped land-listing moderation (Pre-Launch Admin Foundation, Part
 * 3). Every export here uses the service-role client — only ever call
 * these after `requireAdminUser()` has confirmed the caller, from
 * `src/lib/admin/land-actions.ts`.
 *
 * Status semantics deliberately reuse the existing enum rather than
 * inventing new columns: `archived` is the owner-initiated hidden state
 * (unchanged), `rejected` is the admin/moderation-initiated hidden state
 * (already used by `adminRemoveListingAndResolveReport`), and `published`
 * is "visible/restored". A direct admin "hide" action and a report-driven
 * "remove" both land on `rejected` — same state, different entry point.
 */

const LISTING_IMAGES_BUCKET = "listing-images";

type AdminClient = ReturnType<typeof createAdminClient>;

export interface AdminListingFilters {
  status?: ListingStatus;
  search?: string;
}

export async function getAllListingsForAdmin(
  filters: AdminListingFilters = {},
): Promise<AdminListingRow[]> {
  const admin = createAdminClient();

  const { data, error } = await withRetry(() => {
    let query = admin
      .from("listings")
      .select("id, title, owner_id, deal_type, land_type, state, district, price, status, created_at")
      .order("created_at", { ascending: false });
    if (filters.status) query = query.eq("status", filters.status);
    if (filters.search) query = query.ilike("title", `%${filters.search}%`);
    return query;
  }, "listings");
  if (error) throw error;
  if (data.length === 0) return [];

  const listingIds = data.map((row) => row.id);
  const ownerIds = Array.from(new Set(data.map((row) => row.owner_id)));

  const [{ data: profileRows, error: profileError }, coverImageById] = await Promise.all([
    withRetry(() => admin.from("profiles").select("id, display_name").in("id", ownerIds), "listing owner profiles"),
    getCoverImagesByListingId(admin, listingIds),
  ]);
  if (profileError) throw profileError;
  const displayNameById = new Map(profileRows.map((row) => [row.id, row.display_name]));

  return data.map((row) => ({
    id: row.id,
    title: row.title,
    ownerId: row.owner_id,
    ownerDisplayName: displayNameById.get(row.owner_id) ?? null,
    dealType: row.deal_type,
    landType: row.land_type,
    state: row.state,
    district: row.district,
    price: row.price,
    status: row.status,
    createdAt: row.created_at,
    coverImageUrl: coverImageById.get(row.id) ?? null,
  }));
}

/**
 * One extra query for the whole batch (never per-row — avoids N+1),
 * returning only the first image (lowest `sort_order`) per listing. `.in()`
 * plus a single client-side reduce is used instead of Postgres `DISTINCT
 * ON` since supabase-js has no builtin for it; at this marketplace's scale
 * (dozens of rows, a handful of images each) this is negligible.
 */
async function getCoverImagesByListingId(
  admin: AdminClient,
  listingIds: string[],
): Promise<Map<string, string>> {
  if (listingIds.length === 0) return new Map();
  const { data, error } = await withRetry(
    () =>
      admin
        .from("listing_images")
        .select("listing_id, image_url, sort_order")
        .in("listing_id", listingIds)
        .order("sort_order", { ascending: true }),
    "listing cover images",
  );
  if (error) throw error;

  const coverByListingId = new Map<string, string>();
  for (const row of data) {
    if (!coverByListingId.has(row.listing_id)) coverByListingId.set(row.listing_id, row.image_url);
  }
  return coverByListingId;
}

async function setListingStatus(listingId: string, status: ListingStatus): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin.from("listings").update({ status }).eq("id", listingId);
  if (error) throw error;
}

export async function adminArchiveListing(listingId: string): Promise<void> {
  await setListingStatus(listingId, "archived");
}

export async function adminRestoreListing(listingId: string): Promise<void> {
  await setListingStatus(listingId, "published");
}

export async function adminHideListing(listingId: string): Promise<void> {
  await setListingStatus(listingId, "rejected");
}

/**
 * Permanently deletes a listing. `listing_images` rows are removed
 * automatically (`ON DELETE CASCADE` from `listings`); the Storage objects
 * behind them are not, so their URLs are read first and cleaned up via the
 * admin Storage helper — best-effort, after the DB row is already gone, so
 * a Storage hiccup never blocks the actual deletion the admin asked for.
 */
export async function adminDeleteListing(listingId: string): Promise<void> {
  const admin = createAdminClient();

  const { data: images, error: imagesError } = await admin
    .from("listing_images")
    .select("image_url")
    .eq("listing_id", listingId);
  if (imagesError) throw imagesError;

  const { error: deleteError } = await admin.from("listings").delete().eq("id", listingId);
  if (deleteError) throw deleteError;

  const paths = images
    .map((row) => listingImagePathFromUrl(row.image_url))
    .filter((path): path is string => path !== null);
  await adminDeleteStorageObjects(LISTING_IMAGES_BUCKET, paths);
}

import { createClient } from "@/lib/supabase/server";

/**
 * Server-side helper for the `listing-images` Storage bucket (see
 * supabase/migrations/20260821000000_create_listing_images_storage_bucket.sql).
 * Storage-specific, kept separate from `src/lib/listings/queries.ts`, which
 * only talks to Postgres tables.
 *
 * Uploading is handled entirely client-side now — see
 * `src/lib/supabase/storage-client.ts` — so image bytes never pass through
 * a Server Action (fixes the "Body exceeded 1 MB limit" production bug:
 * Next.js's default Server Action body-size cap was being hit by
 * multi-megabyte photo uploads). This file only still needs to *delete*
 * objects server-side, for orphan cleanup after a listing/`listing_images`
 * write fails partway through (see `src/lib/listings/actions.ts`).
 */

const LISTING_IMAGES_BUCKET = "listing-images";

/**
 * Best-effort cleanup for an object that was uploaded successfully but
 * whose listing row or `listing_images` row failed to insert afterward —
 * avoids an orphaned file with no database reference. Swallows its own
 * errors; this is already the cleanup path, so there's nowhere further to
 * report a failure to. Uses the authenticated server client (cookie-based,
 * respects RLS) — the same "owner can delete their own folder" policy that
 * governs the browser upload also governs this.
 */
export async function deleteListingImageObject(path: string): Promise<void> {
  try {
    const supabase = await createClient();
    await supabase.storage.from(LISTING_IMAGES_BUCKET).remove([path]);
  } catch {
    // Best effort — an orphaned Storage object is a minor cleanup task,
    // not worth failing the user-facing action over.
  }
}

/**
 * Recovers a Storage object's path from its public URL (`listing_images.image_url`
 * only ever stores the full public URL, not the path — see `addListingImage`).
 * Used when removing an existing image (Phase 4B — Edit Listing) to clean up
 * the underlying Storage object, not just the `listing_images` row. Returns
 * `null` for anything that doesn't look like a URL this bucket generated,
 * so the caller can skip Storage cleanup rather than mis-deleting.
 */
export function listingImagePathFromUrl(imageUrl: string): string | null {
  const marker = `/${LISTING_IMAGES_BUCKET}/`;
  const index = imageUrl.indexOf(marker);
  if (index === -1) return null;
  const path = imageUrl.slice(index + marker.length);
  return path || null;
}

/**
 * Server-side helper for the `avatars` Storage bucket (see
 * supabase/migrations/20260827000000_add_profile_avatar.sql) — same shape
 * as the `listing-images` helpers above, for the same reason: uploads
 * happen client-side (see storage-client.ts), this file only ever needs to
 * delete objects server-side (replacing/removing an avatar, or cleaning up
 * a newly-uploaded file when saving it to the profile fails).
 */
const AVATARS_BUCKET = "avatars";

/** Best-effort cleanup — same reasoning as `deleteListingImageObject`. */
export async function deleteAvatarObject(path: string): Promise<void> {
  try {
    const supabase = await createClient();
    await supabase.storage.from(AVATARS_BUCKET).remove([path]);
  } catch {
    // Best effort — an orphaned Storage object is a minor cleanup task,
    // not worth failing the user-facing action over.
  }
}

/** Recovers a Storage object's path from its public URL — same reasoning as `listingImagePathFromUrl`. */
export function avatarPathFromUrl(imageUrl: string): string | null {
  const marker = `/${AVATARS_BUCKET}/`;
  const index = imageUrl.indexOf(marker);
  if (index === -1) return null;
  const path = imageUrl.slice(index + marker.length);
  return path || null;
}

/**
 * Server-side helper for the `product-images` Storage bucket (see
 * supabase/migrations/20260829000000_create_agri_products_foundation.sql) —
 * same shape as the `listing-images` helpers above: uploads happen
 * client-side (see storage-client.ts), this file only ever needs to delete
 * objects server-side, for orphan cleanup after a product/`product_images`
 * write fails partway through (see `src/lib/products/actions.ts`).
 */
const PRODUCT_IMAGES_BUCKET = "product-images";

/** Best-effort cleanup — same reasoning as `deleteListingImageObject`. */
export async function deleteProductImageObject(path: string): Promise<void> {
  try {
    const supabase = await createClient();
    await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove([path]);
  } catch {
    // Best effort — an orphaned Storage object is a minor cleanup task,
    // not worth failing the user-facing action over.
  }
}

/** Recovers a Storage object's path from its public URL — same reasoning as `listingImagePathFromUrl`. Used by `updateProductAction` (edit) to actually delete the Storage object behind a `product_images` row the owner removed, never just the database row. */
export function productImagePathFromUrl(imageUrl: string): string | null {
  const marker = `/${PRODUCT_IMAGES_BUCKET}/`;
  const index = imageUrl.indexOf(marker);
  if (index === -1) return null;
  const path = imageUrl.slice(index + marker.length);
  return path || null;
}

/**
 * Server-side helper for the `equipment-service-images` Storage bucket (see
 * supabase/migrations/20260912000000_create_equipment_services_foundation.sql) —
 * same shape as the `product-images` helpers above: uploads happen
 * client-side (see storage-client.ts), this file only ever needs to delete
 * objects server-side, for orphan cleanup after an equipment/service
 * listing or `equipment_service_images` write fails partway through (see
 * `src/lib/equipment-services/actions.ts`).
 */
const EQUIPMENT_SERVICE_IMAGES_BUCKET = "equipment-service-images";

/** Best-effort cleanup — same reasoning as `deleteProductImageObject`. */
export async function deleteEquipmentServiceImageObject(path: string): Promise<void> {
  try {
    const supabase = await createClient();
    await supabase.storage.from(EQUIPMENT_SERVICE_IMAGES_BUCKET).remove([path]);
  } catch {
    // Best effort — an orphaned Storage object is a minor cleanup task,
    // not worth failing the user-facing action over.
  }
}

/** Recovers a Storage object's path from its public URL — same reasoning as `productImagePathFromUrl`. */
export function equipmentServiceImagePathFromUrl(imageUrl: string): string | null {
  const marker = `/${EQUIPMENT_SERVICE_IMAGES_BUCKET}/`;
  const index = imageUrl.indexOf(marker);
  if (index === -1) return null;
  const path = imageUrl.slice(index + marker.length);
  return path || null;
}

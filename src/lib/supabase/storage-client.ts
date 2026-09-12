import { createClient } from "@/lib/supabase/client";
import { generateUUID } from "@/lib/uuid";

/**
 * Browser-side counterpart to the (now-removed) server-side image upload —
 * see `src/lib/supabase/storage.ts` for why: Next.js's default Server
 * Action body-size limit (1 MB) was being hit by real photo uploads, since
 * every image's raw bytes had to pass through the Server Action's request
 * body. This module uploads straight from the browser to Supabase Storage
 * instead, using only the public browser client (`@/lib/supabase/client.ts`,
 * anon/publishable key — never the service-role key, which must never be
 * referenced from browser code at all).
 *
 * Only ever called from `list-your-land-form.tsx` (a Client Component).
 * The Server Action (`createListingAction`) subsequently receives just the
 * resulting `{ path, url }` pairs — plain strings, never a `File`.
 *
 * Security note: RLS on `storage.objects` (see
 * supabase/migrations/20260821000000_create_listing_images_storage_bucket.sql)
 * is the real authorization boundary here, not anything in this file or its
 * caller — a signed-in user can only write under a top-level folder equal
 * to their own `auth.uid()`, checked against their real Supabase session on
 * the server side of the Storage API, independent of whatever `ownerId`
 * value a compromised client might pass in. The path below is otherwise
 * entirely generated here (only the file extension is derived from the
 * user-supplied filename), so there's no path-traversal/injection surface.
 */

const LISTING_IMAGES_BUCKET = "listing-images";

export interface UploadedListingImage {
  path: string;
  publicUrl: string;
}

// Duplicated from the (server-only) src/lib/supabase/storage.ts rather than
// shared: that file transitively imports `next/headers` via the server
// Supabase client, which cannot be imported into a Client Component's
// module graph at all. Three lines is cheaper than restructuring the
// server/client boundary for one pure helper.
function safeExtension(fileName: string): string {
  const extension = fileName.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "");
  return extension && extension.length <= 5 ? extension : "jpg";
}

/**
 * Uploads one listing image to `{ownerId}/{listingId}/{index}-{random}.{ext}`
 * — same path convention as the original server-side implementation. Throws
 * on failure; the caller (`list-your-land-form.tsx`) decides how to handle
 * a partial multi-image upload failure (stop, and clean up whatever
 * uploaded successfully so far in this attempt — see
 * `deleteListingImageObjectFromBrowser`).
 */
export async function uploadListingImageFromBrowser(
  ownerId: string,
  listingId: string,
  index: number,
  file: File,
): Promise<UploadedListingImage> {
  const supabase = createClient();
  const path = `${ownerId}/${listingId}/${index}-${generateUUID()}.${safeExtension(file.name)}`;

  const { error } = await supabase.storage
    .from(LISTING_IMAGES_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });

  if (error) throw error;

  const { data } = supabase.storage.from(LISTING_IMAGES_BUCKET).getPublicUrl(path);
  return { path, publicUrl: data.publicUrl };
}

/**
 * Best-effort cleanup, from the browser, of an image this same session just
 * uploaded — used only when a *later* image in the same multi-image
 * submission fails to upload, before the Server Action is ever called (so
 * there is nothing server-side yet that could clean these up). Protected by
 * the same RLS delete policy as the upload itself (own folder only), so
 * this can never touch another user's or a previous listing's images.
 * Swallows its own errors — this is already the cleanup path.
 */
export async function deleteListingImageObjectFromBrowser(path: string): Promise<void> {
  try {
    const supabase = createClient();
    await supabase.storage.from(LISTING_IMAGES_BUCKET).remove([path]);
  } catch {
    // Best effort — an orphaned Storage object is a minor cleanup task,
    // not worth failing the user-facing action over.
  }
}

/**
 * Browser-side counterpart for the `avatars` Storage bucket (see
 * supabase/migrations/20260827000000_add_profile_avatar.sql) — same
 * client-side-upload reasoning as `uploadListingImageFromBrowser` above (a
 * profile photo is small, but this keeps every image upload in this app on
 * one consistent path). RLS on `storage.objects` (own top-level folder
 * only) is the real authorization boundary, exactly as for listing images.
 */
const AVATARS_BUCKET = "avatars";

export interface UploadedAvatar {
  path: string;
  publicUrl: string;
}

/** Uploads to `{userId}/{random}.{ext}` — a fresh, never-colliding filename every time; the caller is responsible for cleaning up the previous avatar object afterward (see `updateAvatarAction`). */
export async function uploadAvatarFromBrowser(userId: string, file: File): Promise<UploadedAvatar> {
  const supabase = createClient();
  const path = `${userId}/${generateUUID()}.${safeExtension(file.name)}`;

  const { error } = await supabase.storage
    .from(AVATARS_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });

  if (error) throw error;

  const { data } = supabase.storage.from(AVATARS_BUCKET).getPublicUrl(path);
  return { path, publicUrl: data.publicUrl };
}

export async function deleteAvatarObjectFromBrowser(path: string): Promise<void> {
  try {
    const supabase = createClient();
    await supabase.storage.from(AVATARS_BUCKET).remove([path]);
  } catch {
    // Best effort — an orphaned Storage object is a minor cleanup task,
    // not worth failing the user-facing action over.
  }
}

/**
 * Browser-side counterpart for the `product-images` Storage bucket (see
 * supabase/migrations/20260829000000_create_agri_products_foundation.sql) —
 * same client-side-upload reasoning and path convention as
 * `uploadListingImageFromBrowser` above (`{vendorId}/{productId}/{index}-{random}.{ext}`).
 * RLS on `storage.objects` (own top-level folder only, keyed by
 * `auth.uid()`) is the real authorization boundary, exactly as for listing
 * images — never anything this file or its caller asserts.
 */
const PRODUCT_IMAGES_BUCKET = "product-images";

export interface UploadedProductImage {
  path: string;
  publicUrl: string;
}

/** Uploads one product image to `{vendorId}/{productId}/{index}-{random}.{ext}` — same path convention as `uploadListingImageFromBrowser`. Throws on failure; the caller (`list-product-form.tsx`) decides how to handle a partial multi-image upload failure. */
export async function uploadProductImageFromBrowser(
  vendorId: string,
  productId: string,
  index: number,
  file: File,
): Promise<UploadedProductImage> {
  const supabase = createClient();
  const path = `${vendorId}/${productId}/${index}-${generateUUID()}.${safeExtension(file.name)}`;

  const { error } = await supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });

  if (error) throw error;

  const { data } = supabase.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(path);
  return { path, publicUrl: data.publicUrl };
}

/** Best-effort cleanup — same reasoning as `deleteListingImageObjectFromBrowser`. */
export async function deleteProductImageObjectFromBrowser(path: string): Promise<void> {
  try {
    const supabase = createClient();
    await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove([path]);
  } catch {
    // Best effort — an orphaned Storage object is a minor cleanup task,
    // not worth failing the user-facing action over.
  }
}

/**
 * Browser-side counterpart for the `equipment-service-images` Storage
 * bucket (see
 * supabase/migrations/20260912000000_create_equipment_services_foundation.sql) —
 * same client-side-upload reasoning and path convention as
 * `uploadProductImageFromBrowser` above (`{ownerId}/{listingId}/{index}-{random}.{ext}`).
 */
const EQUIPMENT_SERVICE_IMAGES_BUCKET = "equipment-service-images";

export interface UploadedEquipmentServiceImage {
  path: string;
  publicUrl: string;
}

/** Uploads one equipment/service image to `{ownerId}/{listingId}/{index}-{random}.{ext}` — same path convention as `uploadProductImageFromBrowser`. */
export async function uploadEquipmentServiceImageFromBrowser(
  ownerId: string,
  listingId: string,
  index: number,
  file: File,
): Promise<UploadedEquipmentServiceImage> {
  const supabase = createClient();
  const path = `${ownerId}/${listingId}/${index}-${generateUUID()}.${safeExtension(file.name)}`;

  const { error } = await supabase.storage
    .from(EQUIPMENT_SERVICE_IMAGES_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });

  if (error) throw error;

  const { data } = supabase.storage.from(EQUIPMENT_SERVICE_IMAGES_BUCKET).getPublicUrl(path);
  return { path, publicUrl: data.publicUrl };
}

/** Best-effort cleanup — same reasoning as `deleteProductImageObjectFromBrowser`. */
export async function deleteEquipmentServiceImageObjectFromBrowser(path: string): Promise<void> {
  try {
    const supabase = createClient();
    await supabase.storage.from(EQUIPMENT_SERVICE_IMAGES_BUCKET).remove([path]);
  } catch {
    // Best effort — an orphaned Storage object is a minor cleanup task,
    // not worth failing the user-facing action over.
  }
}

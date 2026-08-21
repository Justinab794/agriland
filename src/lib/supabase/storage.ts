import { randomUUID } from "node:crypto";

import { createClient } from "@/lib/supabase/server";

/**
 * Server-side helpers for the `listing-images` Storage bucket (see
 * supabase/migrations/20260821000000_create_listing_images_storage_bucket.sql).
 * Storage-specific, kept separate from `src/lib/listings/queries.ts`, which
 * only talks to Postgres tables.
 */

const LISTING_IMAGES_BUCKET = "listing-images";

export interface UploadedListingImage {
  path: string;
  publicUrl: string;
}

function safeExtension(fileName: string): string {
  const extension = fileName.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "");
  return extension && extension.length <= 5 ? extension : "jpg";
}

/**
 * Uploads one listing image to `{ownerId}/{listingId}/{index}-{random}.{ext}`.
 * The path is entirely server-generated (only the extension is derived from
 * the client-supplied file name) — there is no user-controlled path segment,
 * so this is safe against path traversal by construction. Throws on failure;
 * callers decide how to handle a partial upload (see
 * `src/lib/listings/actions.ts`).
 */
export async function uploadListingImage(
  ownerId: string,
  listingId: string,
  index: number,
  file: File,
): Promise<UploadedListingImage> {
  const supabase = await createClient();
  const path = `${ownerId}/${listingId}/${index}-${randomUUID()}.${safeExtension(file.name)}`;

  const { error } = await supabase.storage
    .from(LISTING_IMAGES_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });

  if (error) throw error;

  const { data } = supabase.storage.from(LISTING_IMAGES_BUCKET).getPublicUrl(path);
  return { path, publicUrl: data.publicUrl };
}

/**
 * Best-effort cleanup for an object that was uploaded successfully but whose
 * `listing_images` row failed to insert afterward — avoids an orphaned file
 * with no database reference. Swallows its own errors; this is already the
 * cleanup path, so there's nowhere further to report a failure to.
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

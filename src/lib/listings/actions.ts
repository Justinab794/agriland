"use server";

import { isUserSuspended } from "@/lib/admin/queries";
import { isValidDistrictForState, isValidIndiaState } from "@/lib/geography/india";
import type { CreateListingActionState } from "@/lib/listings/action-state";
import { addListingImage, archiveListing, createListing, getListingById } from "@/lib/listings/queries";
import type { DocumentStatus, Terrain, UploadedListingImageInput, WaterSource } from "@/lib/listings/types";
import {
  isValidAcreage,
  isValidCropType,
  isValidDealType,
  isValidDescription,
  isValidDocumentStatus,
  isValidLandType,
  isValidLatitude,
  isValidLongitude,
  isValidPrice,
  isValidPriceUnit,
  isValidStructuresNote,
  isValidTerrain,
  isValidTitle,
  isValidWaterSource,
  MAX_CROP_TYPE_LENGTH,
  MAX_IMAGES,
  MAX_STRUCTURES_NOTE_LENGTH,
  MIN_DESCRIPTION_LENGTH,
  MIN_TITLE_LENGTH,
} from "@/lib/listings/validation";
import { deleteListingImageObject } from "@/lib/supabase/storage";
import { getAuthUser } from "@/lib/supabase/auth";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function errorState(message: string): CreateListingActionState {
  return { status: "error", message };
}

/**
 * Rejects the submission, first cleaning up every image the browser already
 * uploaded to Storage before this action ran. Photos are uploaded
 * client-side *before* any of this action's own validation (suspension
 * check, field checks, etc.) runs — so every rejection from here on must
 * clean up, not just a `createListing()` DB failure, or a rejected
 * submission (e.g. a suspended user, or a tampered field) would silently
 * leave orphaned photos in Storage with nothing in the database pointing
 * at them.
 */
async function rejectWithCleanup(
  message: string,
  images: UploadedListingImageInput[],
): Promise<CreateListingActionState> {
  await Promise.all(images.map((image) => deleteListingImageObject(image.path)));
  return errorState(message);
}

function readString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Tri-state boolean fields (electricity_available, road_access,
 * has_structures) are sent as the literal string "true"/"false", or omitted
 * entirely when the owner left the field unanswered. Anything else —
 * missing, empty, malformed — resolves to `null` ("not specified"), never
 * `false`; these columns must not be silently backfilled to "no".
 */
function readTriStateBoolean(formData: FormData, key: string): boolean | null {
  const value = readString(formData, key);
  if (value === "true") return true;
  if (value === "false") return false;
  return null;
}

/**
 * Parses and validates the `uploadedImages` field: a JSON array of
 * `{ path, url }` pairs for images the browser has *already* uploaded
 * directly to Supabase Storage (see `src/lib/supabase/storage-client.ts`)
 * before this action ever ran. Returns `null` (never throws) on anything
 * malformed, so the caller can return one consistent error message rather
 * than letting a `JSON.parse` exception surface as an unrelated 500.
 *
 * Every path is required to start with `${ownerId}/` — not itself a
 * security boundary (RLS on `storage.objects` already prevented this user
 * from uploading anywhere else), but cheap data-integrity hygiene against a
 * stale/mismatched path slipping through, now that this action trusts
 * client-submitted path strings instead of inspecting real `File` bytes.
 */
function parseUploadedImages(formData: FormData, ownerId: string): UploadedListingImageInput[] | null {
  const raw = readString(formData, "uploadedImages");
  if (!raw) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(parsed) || parsed.length > MAX_IMAGES) return null;

  const result: UploadedListingImageInput[] = [];
  for (const entry of parsed) {
    if (
      typeof entry !== "object" ||
      entry === null ||
      typeof (entry as { path?: unknown }).path !== "string" ||
      typeof (entry as { url?: unknown }).url !== "string"
    ) {
      return null;
    }
    const { path, url } = entry as { path: string; url: string };
    if (!path.startsWith(`${ownerId}/`) || !url) return null;
    result.push({ path, url });
  }
  return result;
}

/**
 * Creates a real Supabase listing (Phase 2B). Runs entirely server-side so
 * `owner_id` always comes from the authenticated session — never from a
 * client-submitted field — and RLS (see supabase/migrations/) is the actual
 * enforcement, not just this validation.
 *
 * Images are uploaded to Storage *before* this action ever runs (directly
 * from the browser — see `list-your-land-form.tsx` /
 * `storage-client.ts`), specifically so their bytes never pass through
 * this Server Action's request body: Next.js's default 1 MB Server Action
 * body limit was being hit by real photo uploads in production. This
 * action only ever receives the resulting `{ path, url }` pairs — plain
 * strings — plus a client-generated `listingId`, which it uses as the
 * listing row's primary key so it matches the id already baked into each
 * image's Storage path.
 */
export async function createListingAction(
  _prevState: CreateListingActionState,
  formData: FormData,
): Promise<CreateListingActionState> {
  const user = await getAuthUser();
  if (!user) {
    return errorState("You must be signed in to list your land.");
  }

  // Parsed before any other check: every rejection from this point on must
  // clean up whatever the browser already uploaded to Storage (see
  // rejectWithCleanup) — the images arrive already-uploaded, ahead of the
  // rest of this action's own validation, not after it.
  const uploadedImages = parseUploadedImages(formData, user.id);
  if (uploadedImages === null) {
    return errorState("Something went wrong with your photos. Please try again.");
  }

  if (await isUserSuspended(user.id)) {
    return rejectWithCleanup(
      "Your account is currently suspended from creating new listings.",
      uploadedImages,
    );
  }

  const listingId = readString(formData, "listingId");
  const title = readString(formData, "title");
  const description = readString(formData, "description");
  const dealType = readString(formData, "dealType");
  const landType = readString(formData, "landType");
  const state = readString(formData, "state");
  const district = readString(formData, "district");
  const village = readString(formData, "village");
  const locality = readString(formData, "locality");
  const acreage = Number(readString(formData, "acreage"));
  const price = Number(readString(formData, "price"));
  const rawPriceUnit = readString(formData, "priceUnit");

  // Agricultural attributes (Phase 4A/4B) — every one of these is optional;
  // an empty/absent value means "not specified" and is stored as `null`,
  // never validated or coerced to a default.
  const rawCropType = readString(formData, "cropType");
  const rawWaterSource = readString(formData, "waterSource");
  const rawTerrain = readString(formData, "terrain");
  const rawDocumentStatus = readString(formData, "documentStatus");
  const rawStructuresNote = readString(formData, "structuresNote");
  const electricityAvailable = readTriStateBoolean(formData, "electricityAvailable");
  const roadAccess = readTriStateBoolean(formData, "roadAccess");
  const hasStructures = readTriStateBoolean(formData, "hasStructures");
  const rawLatitude = readString(formData, "latitude");
  const rawLongitude = readString(formData, "longitude");

  if (!UUID_PATTERN.test(listingId)) {
    return rejectWithCleanup(
      "Something went wrong preparing your listing. Please try again.",
      uploadedImages,
    );
  }
  if (!isValidTitle(title)) {
    return rejectWithCleanup(`Title must be at least ${MIN_TITLE_LENGTH} characters.`, uploadedImages);
  }
  if (!isValidDescription(description)) {
    return rejectWithCleanup(
      `Description must be at least ${MIN_DESCRIPTION_LENGTH} characters.`,
      uploadedImages,
    );
  }
  if (!isValidDealType(dealType)) {
    return rejectWithCleanup("Select a valid deal type.", uploadedImages);
  }
  if (!isValidLandType(landType)) {
    return rejectWithCleanup("Select a valid land type.", uploadedImages);
  }
  if (!isValidIndiaState(state)) {
    return rejectWithCleanup("Select a valid state.", uploadedImages);
  }
  if (!isValidDistrictForState(state, district)) {
    return rejectWithCleanup("Select a valid district for the selected state.", uploadedImages);
  }
  if (!isValidAcreage(acreage)) {
    return rejectWithCleanup("Enter a valid land size in acres.", uploadedImages);
  }
  if (!isValidPrice(price)) {
    return rejectWithCleanup("Enter a valid price.", uploadedImages);
  }

  // A sale is normally a single total price, but the schema also allows a
  // per-acre sale price; rent/lease chooses among the remaining units. Any
  // other unit sent for a sale falls back to "total" rather than being
  // rejected, since the current form always sends "total" for a sale today.
  const priceUnit = dealType === "sale" ? (rawPriceUnit === "per_acre" ? "per_acre" : "total") : rawPriceUnit;
  if (!isValidPriceUnit(priceUnit)) {
    return rejectWithCleanup("Select a valid price unit.", uploadedImages);
  }

  if (rawCropType && !isValidCropType(rawCropType)) {
    return rejectWithCleanup(
      `Crop/cultivation must be ${MAX_CROP_TYPE_LENGTH} characters or fewer.`,
      uploadedImages,
    );
  }
  const cropType = rawCropType || null;

  let waterSource: WaterSource | null = null;
  if (rawWaterSource) {
    if (!isValidWaterSource(rawWaterSource)) {
      return rejectWithCleanup("Select a valid water source.", uploadedImages);
    }
    waterSource = rawWaterSource;
  }

  let terrain: Terrain | null = null;
  if (rawTerrain) {
    if (!isValidTerrain(rawTerrain)) {
      return rejectWithCleanup("Select a valid terrain.", uploadedImages);
    }
    terrain = rawTerrain;
  }

  let documentStatus: DocumentStatus | null = null;
  if (rawDocumentStatus) {
    if (!isValidDocumentStatus(rawDocumentStatus)) {
      return rejectWithCleanup("Select a valid document status.", uploadedImages);
    }
    documentStatus = rawDocumentStatus;
  }

  if (rawStructuresNote && !isValidStructuresNote(rawStructuresNote)) {
    return rejectWithCleanup(
      `Structures note must be ${MAX_STRUCTURES_NOTE_LENGTH} characters or fewer.`,
      uploadedImages,
    );
  }
  const structuresNote = rawStructuresNote || null;

  // The owner explicitly picks a point on a map (see LocationPickerDialog);
  // absence means they never selected one, not "0,0" or a guessed default —
  // the form always sends both fields together from the same selection, but
  // this is the server boundary, so a tampered/partial pair is rejected
  // rather than silently saved as a broken half-coordinate.
  let latitude: number | null = null;
  if (rawLatitude) {
    const parsedLatitude = Number(rawLatitude);
    if (!isValidLatitude(parsedLatitude)) {
      return rejectWithCleanup(
        "Invalid property location. Please reselect it on the map.",
        uploadedImages,
      );
    }
    latitude = parsedLatitude;
  }

  let longitude: number | null = null;
  if (rawLongitude) {
    const parsedLongitude = Number(rawLongitude);
    if (!isValidLongitude(parsedLongitude)) {
      return rejectWithCleanup(
        "Invalid property location. Please reselect it on the map.",
        uploadedImages,
      );
    }
    longitude = parsedLongitude;
  }

  if ((latitude === null) !== (longitude === null)) {
    return rejectWithCleanup(
      "Invalid property location. Please reselect it on the map.",
      uploadedImages,
    );
  }

  let listing;
  try {
    listing = await createListing({
      id: listingId,
      ownerId: user.id,
      title,
      description,
      dealType,
      landType,
      state,
      district,
      village: village || null,
      locality: locality || null,
      acreage,
      price,
      priceUnit,
      latitude,
      longitude,
      // No approval gate in V1 (see CLAUDE.md) — a valid submission is
      // publicly visible immediately, matching the migration's own stated
      // intent (see supabase/migrations/20260820120000_..._listing_images.sql).
      status: "published",
      cropType,
      waterSource,
      electricityAvailable,
      roadAccess,
      terrain,
      hasStructures,
      structuresNote,
      documentStatus,
    });
  } catch (error) {
    console.error("createListingAction: failed to insert listing", error);
    return rejectWithCleanup(
      "Something went wrong creating your listing. Please try again.",
      uploadedImages,
    );
  }

  let uploadedCount = 0;
  let failedCount = 0;

  for (const [index, image] of uploadedImages.entries()) {
    try {
      await addListingImage(listing.id, image.url, index);
      uploadedCount++;
    } catch (error) {
      console.error("createListingAction: listing_images insert failed", error);
      // The file is already in Storage but has no DB row pointing at it —
      // clean it up rather than leaving an orphaned object.
      await deleteListingImageObject(image.path);
      failedCount++;
    }
  }

  if (failedCount > 0) {
    return {
      status: "partial",
      message:
        uploadedImages.length === failedCount
          ? "Your listing was created, but none of your photos could be saved. You can add photos later; you can view your listing now."
          : `Your listing was created. ${uploadedCount} of ${uploadedImages.length} photos saved — ${failedCount} failed.`,
      listingId: listing.id,
    };
  }

  return {
    status: "success",
    message: "Your land listing has been created.",
    listingId: listing.id,
  };
}

export type ArchiveListingActionResult = { ok: true } | { ok: false; message: string };

/**
 * Minimal listing-management foundation (Phase 2D): unpublish a listing the
 * caller owns by setting status = 'archived' (soft-delete — see
 * docs/DATABASE.md). RLS already rejects an `UPDATE` on a listing the
 * caller doesn't own, but that shows up as a silent zero-rows-affected
 * success, not an error — the explicit ownership check below turns that
 * into a clear, honest error state instead of a no-op that looks like it
 * worked. No edit/re-publish/delete UI yet; see the Phase 2D report.
 */
export async function archiveListingAction(listingId: string): Promise<ArchiveListingActionResult> {
  const user = await getAuthUser();
  if (!user) {
    return { ok: false, message: "You must be signed in." };
  }

  let listing;
  try {
    listing = await getListingById(listingId);
  } catch (error) {
    console.error("archiveListingAction: failed to load listing", error);
    return { ok: false, message: "Something went wrong. Please try again." };
  }
  if (!listing || listing.ownerId !== user.id) {
    return { ok: false, message: "You don't have permission to update this listing." };
  }

  try {
    await archiveListing(listingId);
    return { ok: true };
  } catch (error) {
    console.error("archiveListingAction: failed to archive listing", error);
    return { ok: false, message: "Couldn't update this listing. Please try again." };
  }
}

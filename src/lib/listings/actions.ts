"use server";

import { isUserSuspended } from "@/lib/admin/queries";
import { isValidDistrictForState, isValidIndiaState } from "@/lib/geography/india";
import type { CreateListingActionState } from "@/lib/listings/action-state";
import {
  addListingImage,
  archiveListing,
  createListing,
  deleteListingImage,
  getListingById,
  getListingImages,
  restoreListing,
  updateListing,
} from "@/lib/listings/queries";
import type {
  DealType,
  DocumentStatus,
  LandType,
  PriceUnit,
  Terrain,
  UploadedListingImageInput,
  WaterSource,
} from "@/lib/listings/types";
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
import { deleteListingImageObject, listingImagePathFromUrl } from "@/lib/supabase/storage";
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

interface ParsedListingFields {
  title: string;
  description: string;
  dealType: DealType;
  landType: LandType;
  state: string;
  district: string;
  village: string | null;
  locality: string | null;
  acreage: number;
  price: number;
  priceUnit: PriceUnit;
  cropType: string | null;
  waterSource: WaterSource | null;
  terrain: Terrain | null;
  documentStatus: DocumentStatus | null;
  structuresNote: string | null;
  electricityAvailable: boolean | null;
  roadAccess: boolean | null;
  hasStructures: boolean | null;
  latitude: number | null;
  longitude: number | null;
}

type ParseListingFieldsResult =
  | { ok: true; fields: ParsedListingFields }
  | { ok: false; message: string };

/**
 * Parses and validates every "List Your Land" field common to create and
 * edit (Phase 4B) — everything except the image list and (for create) the
 * client-generated `listingId`, which their respective callers still handle
 * themselves since create/edit treat images differently. Pulled out of
 * `createListingAction` rather than duplicated so edit's validation can
 * never drift from create's. Has no side effects (no Storage cleanup) — the
 * caller decides what to do with a rejection.
 *
 * `existingLocation` (edit only — `createListingAction` never passes it, so
 * its behavior is unchanged) is the listing's own state/district as already
 * stored in the database, read server-side by the caller — never trusted
 * from the form. `listings.state`/`district` are plain text columns with no
 * canonical CHECK constraint (see the migration), and predate the Phase
 * 3H-B canonical geography system, so some real, already-published listings
 * have state/district values that don't appear in today's canonical list
 * (see `src/lib/geography/india.ts`'s own comment on real garbage values
 * found in production). Without this exemption, resubmitting an edit form
 * for one of those listings — even to change only the title — always fails
 * this same validation, because the full form (every field, not just what
 * the seller touched) is resubmitted every time. Submitting that exact,
 * already-stored pair back unchanged is not "an arbitrary state/district
 * string": it's the listing's own current, already-persisted location, so
 * it's allowed through without a canonical-list check. Selecting anything
 * else — a real edit to either field — still requires a valid canonical
 * pair, exactly as before.
 */
function parseAndValidateListingFields(
  formData: FormData,
  existingLocation?: { state: string; district: string },
): ParseListingFieldsResult {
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

  if (!isValidTitle(title)) {
    return { ok: false, message: `Title must be at least ${MIN_TITLE_LENGTH} characters.` };
  }
  if (!isValidDescription(description)) {
    return {
      ok: false,
      message: `Description must be at least ${MIN_DESCRIPTION_LENGTH} characters.`,
    };
  }
  if (!isValidDealType(dealType)) {
    return { ok: false, message: "Select a valid deal type." };
  }
  if (!isValidLandType(landType)) {
    return { ok: false, message: "Select a valid land type." };
  }
  const isUnchangedExistingLocation =
    existingLocation !== undefined &&
    state === existingLocation.state &&
    district === existingLocation.district;

  if (!isUnchangedExistingLocation) {
    if (!isValidIndiaState(state)) {
      return { ok: false, message: "Select a valid state." };
    }
    if (!isValidDistrictForState(state, district)) {
      return { ok: false, message: "Select a valid district for the selected state." };
    }
  }
  if (!isValidAcreage(acreage)) {
    return { ok: false, message: "Enter a valid land size in acres." };
  }
  if (!isValidPrice(price)) {
    return { ok: false, message: "Enter a valid price." };
  }

  // A sale is normally a single total price, but the schema also allows a
  // per-acre sale price; rent/lease chooses among the remaining units. Any
  // other unit sent for a sale falls back to "total" rather than being
  // rejected, since the current form always sends "total" for a sale today.
  const priceUnit = dealType === "sale" ? (rawPriceUnit === "per_acre" ? "per_acre" : "total") : rawPriceUnit;
  if (!isValidPriceUnit(priceUnit)) {
    return { ok: false, message: "Select a valid price unit." };
  }

  if (rawCropType && !isValidCropType(rawCropType)) {
    return {
      ok: false,
      message: `Crop/cultivation must be ${MAX_CROP_TYPE_LENGTH} characters or fewer.`,
    };
  }
  const cropType = rawCropType || null;

  let waterSource: WaterSource | null = null;
  if (rawWaterSource) {
    if (!isValidWaterSource(rawWaterSource)) {
      return { ok: false, message: "Select a valid water source." };
    }
    waterSource = rawWaterSource;
  }

  let terrain: Terrain | null = null;
  if (rawTerrain) {
    if (!isValidTerrain(rawTerrain)) {
      return { ok: false, message: "Select a valid terrain." };
    }
    terrain = rawTerrain;
  }

  let documentStatus: DocumentStatus | null = null;
  if (rawDocumentStatus) {
    if (!isValidDocumentStatus(rawDocumentStatus)) {
      return { ok: false, message: "Select a valid document status." };
    }
    documentStatus = rawDocumentStatus;
  }

  if (rawStructuresNote && !isValidStructuresNote(rawStructuresNote)) {
    return {
      ok: false,
      message: `Structures note must be ${MAX_STRUCTURES_NOTE_LENGTH} characters or fewer.`,
    };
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
      return { ok: false, message: "Invalid property location. Please reselect it on the map." };
    }
    latitude = parsedLatitude;
  }

  let longitude: number | null = null;
  if (rawLongitude) {
    const parsedLongitude = Number(rawLongitude);
    if (!isValidLongitude(parsedLongitude)) {
      return { ok: false, message: "Invalid property location. Please reselect it on the map." };
    }
    longitude = parsedLongitude;
  }

  if ((latitude === null) !== (longitude === null)) {
    return { ok: false, message: "Invalid property location. Please reselect it on the map." };
  }

  return {
    ok: true,
    fields: {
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
      cropType,
      waterSource,
      terrain,
      documentStatus,
      structuresNote,
      electricityAvailable,
      roadAccess,
      hasStructures,
      latitude,
      longitude,
    },
  };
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
  if (!UUID_PATTERN.test(listingId)) {
    return rejectWithCleanup(
      "Something went wrong preparing your listing. Please try again.",
      uploadedImages,
    );
  }

  const parsed = parseAndValidateListingFields(formData);
  if (!parsed.ok) {
    return rejectWithCleanup(parsed.message, uploadedImages);
  }
  const fields = parsed.fields;

  let listing;
  try {
    listing = await createListing({
      id: listingId,
      ownerId: user.id,
      ...fields,
      // No approval gate in V1 (see CLAUDE.md) — a valid submission is
      // publicly visible immediately, matching the migration's own stated
      // intent (see supabase/migrations/20260820120000_..._listing_images.sql).
      status: "published",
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

/**
 * Restores an archived listing back to published (Phase 4C), symmetric with
 * `archiveListingAction` above — same auth check, same ownership check
 * (fetch-then-compare, on top of RLS's own `owner_id = auth.uid()`, for the
 * same "clear error instead of a silent no-op" reason documented there),
 * same reliance on RLS as the actual enforcement boundary.
 *
 * The one addition: restore only ever moves a listing from `archived` to
 * `published`. A listing an admin has set to `rejected` (see
 * `src/lib/admin/queries.ts`) is deliberately not restorable through this
 * action — that status is admin-owned, not something this owner-facing
 * lifecycle feature should be able to clear.
 */
export async function restoreListingAction(listingId: string): Promise<ArchiveListingActionResult> {
  const user = await getAuthUser();
  if (!user) {
    return { ok: false, message: "You must be signed in." };
  }

  let listing;
  try {
    listing = await getListingById(listingId);
  } catch (error) {
    console.error("restoreListingAction: failed to load listing", error);
    return { ok: false, message: "Something went wrong. Please try again." };
  }
  if (!listing || listing.ownerId !== user.id) {
    return { ok: false, message: "You don't have permission to update this listing." };
  }
  if (listing.status !== "archived") {
    return { ok: false, message: "Only archived listings can be restored." };
  }

  try {
    await restoreListing(listingId);
    return { ok: true };
  } catch (error) {
    console.error("restoreListingAction: failed to restore listing", error);
    return { ok: false, message: "Couldn't update this listing. Please try again." };
  }
}

/**
 * Parses the `removedImageIds` field: a JSON array of `listing_images.id`
 * strings the owner removed in the edit form. Returns `null` (never throws)
 * on anything malformed, matching `parseUploadedImages`'s own contract.
 * Which of these ids are actually deleted is still decided by
 * `updateListingAction` against the listing's real, freshly-fetched image
 * list — this only shapes the raw input.
 */
function parseRemovedImageIds(formData: FormData): string[] | null {
  const raw = readString(formData, "removedImageIds");
  if (!raw) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(parsed) || !parsed.every((entry) => typeof entry === "string")) {
    return null;
  }
  return parsed;
}

/**
 * Updates a listing the caller owns (Phase 4B — Edit Listing). Reuses the
 * exact same field parsing/validation as `createListingAction` (see
 * `parseAndValidateListingFields`) and the exact same
 * `updateListing`/`ListingUpdateInput` groundwork from Phase 2D — this
 * action's only new responsibility is orchestration: ownership, the
 * archived-listing guard, and reconciling image adds/removals.
 *
 * Never reads or forwards a `status` field from the form — `fields` (from
 * `parseAndValidateListingFields`) never includes one, so an edit can only
 * ever change the fields a seller is actually allowed to touch; the
 * listing's status is left exactly as `updateListing` finds it. `owner_id`,
 * `id`, and `created_at` are never part of the update payload either.
 *
 * New photos arrive already-uploaded to Storage (see
 * `list-your-land-form.tsx`), same as create. Removed photos are validated
 * against this listing's own, freshly-fetched image list — not trusted
 * as-is from the client — so a tampered id can only ever remove an image
 * that already belongs to this exact listing.
 */
export async function updateListingAction(
  _prevState: CreateListingActionState,
  formData: FormData,
): Promise<CreateListingActionState> {
  const user = await getAuthUser();
  if (!user) {
    return errorState("You must be signed in to edit a listing.");
  }

  // Parsed before any other check, same reasoning as createListingAction:
  // new photos are already sitting in Storage by the time this action runs,
  // so every rejection from here on must clean them up.
  const newImages = parseUploadedImages(formData, user.id);
  if (newImages === null) {
    return errorState("Something went wrong with your photos. Please try again.");
  }

  const removedImageIds = parseRemovedImageIds(formData);
  if (removedImageIds === null) {
    return rejectWithCleanup("Something went wrong with your photos. Please try again.", newImages);
  }

  const listingId = readString(formData, "listingId");
  if (!UUID_PATTERN.test(listingId)) {
    return rejectWithCleanup("Something went wrong loading your listing. Please try again.", newImages);
  }

  let listing;
  try {
    listing = await getListingById(listingId);
  } catch (error) {
    console.error("updateListingAction: failed to load listing", error);
    return rejectWithCleanup("Something went wrong. Please try again.", newImages);
  }
  if (!listing || listing.ownerId !== user.id) {
    return rejectWithCleanup("You don't have permission to edit this listing.", newImages);
  }
  if (await isUserSuspended(user.id)) {
    return rejectWithCleanup("Your account is currently suspended from editing listings.", newImages);
  }
  // Archived is this app's terminal, soft-deleted state (see archiveListing)
  // with no restore flow (out of scope for this batch) — editing it would
  // change details on a listing that can never be seen again, so it's
  // refused server-side too, not just hidden from the UI.
  if (listing.status === "archived") {
    return rejectWithCleanup("Archived listings can't be edited.", newImages);
  }

  const parsed = parseAndValidateListingFields(formData, {
    state: listing.state,
    district: listing.district,
  });
  if (!parsed.ok) {
    return rejectWithCleanup(parsed.message, newImages);
  }
  const fields = parsed.fields;

  let existingImages;
  try {
    existingImages = await getListingImages(listingId);
  } catch (error) {
    console.error("updateListingAction: failed to load existing images", error);
    return rejectWithCleanup("Something went wrong. Please try again.", newImages);
  }

  // Only ever removes ids that actually belong to this listing's own,
  // freshly-fetched image list — a tampered id for an image on a different
  // listing (even one this same owner also owns) is silently ignored here
  // rather than deleted.
  const validRemovedIds = removedImageIds.filter((id) =>
    existingImages.some((image) => image.id === id),
  );
  const remainingCount = existingImages.length - validRemovedIds.length;
  if (remainingCount + newImages.length > MAX_IMAGES) {
    return rejectWithCleanup(`You can upload up to ${MAX_IMAGES} photos.`, newImages);
  }

  try {
    await updateListing(listingId, fields);
  } catch (error) {
    console.error("updateListingAction: failed to update listing", error);
    return rejectWithCleanup("Something went wrong saving your changes. Please try again.", newImages);
  }

  // Best-effort from here on — the listing itself has already saved
  // successfully, so an image hiccup is reported as a partial success, not
  // a failure of the whole edit.
  for (const id of validRemovedIds) {
    const image = existingImages.find((entry) => entry.id === id);
    try {
      await deleteListingImage(id);
      if (image) {
        const path = listingImagePathFromUrl(image.imageUrl);
        if (path) await deleteListingImageObject(path);
      }
    } catch (error) {
      console.error("updateListingAction: failed to delete listing image", error);
    }
  }

  const nextSortOrder = existingImages.reduce((max, image) => Math.max(max, image.sortOrder), -1) + 1;
  let uploadedCount = 0;
  let failedCount = 0;

  for (const [index, image] of newImages.entries()) {
    try {
      await addListingImage(listingId, image.url, nextSortOrder + index);
      uploadedCount++;
    } catch (error) {
      console.error("updateListingAction: listing_images insert failed", error);
      await deleteListingImageObject(image.path);
      failedCount++;
    }
  }

  if (failedCount > 0) {
    return {
      status: "partial",
      message:
        newImages.length === failedCount
          ? "Your changes were saved, but none of your new photos could be saved. You can try adding them again."
          : `Your changes were saved. ${uploadedCount} of ${newImages.length} new photos saved — ${failedCount} failed.`,
      listingId,
    };
  }

  return {
    status: "success",
    message: "Your changes have been saved.",
    listingId,
  };
}

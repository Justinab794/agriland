"use server";

import { isUserSuspended } from "@/lib/admin/queries";
import type { CreateListingActionState } from "@/lib/listings/action-state";
import { addListingImage, archiveListing, createListing, getListingById } from "@/lib/listings/queries";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  isValidAcreage,
  isValidDealType,
  isValidDescription,
  isValidImageFile,
  isValidLandType,
  isValidPrice,
  isValidPriceUnit,
  isValidTitle,
  MAX_IMAGE_SIZE_BYTES,
  MAX_IMAGES,
  MIN_DESCRIPTION_LENGTH,
  MIN_TITLE_LENGTH,
} from "@/lib/listings/validation";
import { deleteListingImageObject, uploadListingImage } from "@/lib/supabase/storage";
import { getAuthUser } from "@/lib/supabase/auth";

function errorState(message: string): CreateListingActionState {
  return { status: "error", message };
}

function readString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Creates a real Supabase listing (Phase 2B). Runs entirely server-side so
 * `owner_id` always comes from the authenticated session — never from a
 * client-submitted field — and RLS (see supabase/migrations/) is the actual
 * enforcement, not just this validation. Images are uploaded to Storage and
 * registered in `listing_images` after the listing row exists, since each
 * image's path is scoped by the listing's id.
 */
export async function createListingAction(
  _prevState: CreateListingActionState,
  formData: FormData,
): Promise<CreateListingActionState> {
  const user = await getAuthUser();
  if (!user) {
    return errorState("You must be signed in to list your land.");
  }
  if (await isUserSuspended(user.id)) {
    return errorState("Your account is currently suspended from creating new listings.");
  }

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

  if (!isValidTitle(title)) {
    return errorState(`Title must be at least ${MIN_TITLE_LENGTH} characters.`);
  }
  if (!isValidDescription(description)) {
    return errorState(`Description must be at least ${MIN_DESCRIPTION_LENGTH} characters.`);
  }
  if (!isValidDealType(dealType)) {
    return errorState("Select a valid deal type.");
  }
  if (!isValidLandType(landType)) {
    return errorState("Select a valid land type.");
  }
  if (!state) {
    return errorState("State is required.");
  }
  if (!district) {
    return errorState("District is required.");
  }
  if (!isValidAcreage(acreage)) {
    return errorState("Enter a valid land size in acres.");
  }
  if (!isValidPrice(price)) {
    return errorState("Enter a valid price.");
  }

  // A sale is always a single total price; rent/lease chooses among the
  // remaining units. Resolved server-side so a tampered client field can't
  // set an inconsistent unit for a sale listing.
  const priceUnit = dealType === "sale" ? "total" : rawPriceUnit;
  if (!isValidPriceUnit(priceUnit)) {
    return errorState("Select a valid price unit.");
  }

  const images = formData
    .getAll("images")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);

  if (images.length > MAX_IMAGES) {
    return errorState(`You can upload up to ${MAX_IMAGES} photos.`);
  }
  for (const image of images) {
    if (!isValidImageFile(image)) {
      return errorState(
        `Photos must be JPEG, PNG, or WEBP and smaller than ${MAX_IMAGE_SIZE_BYTES / (1024 * 1024)}MB. (${ALLOWED_IMAGE_MIME_TYPES.join(", ")})`,
      );
    }
  }

  let listing;
  try {
    listing = await createListing({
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
      latitude: null,
      longitude: null,
      // No approval gate in V1 (see CLAUDE.md) — a valid submission is
      // publicly visible immediately, matching the migration's own stated
      // intent (see supabase/migrations/20260820120000_..._listing_images.sql).
      status: "published",
    });
  } catch (error) {
    console.error("createListingAction: failed to insert listing", error);
    return errorState("Something went wrong creating your listing. Please try again.");
  }

  let uploadedCount = 0;
  let failedCount = 0;

  for (const [index, image] of images.entries()) {
    let uploaded: Awaited<ReturnType<typeof uploadListingImage>>;
    try {
      uploaded = await uploadListingImage(user.id, listing.id, index, image);
    } catch (error) {
      console.error("createListingAction: image upload failed", error);
      failedCount++;
      continue;
    }

    try {
      await addListingImage(listing.id, uploaded.publicUrl, index);
      uploadedCount++;
    } catch (error) {
      console.error("createListingAction: listing_images insert failed", error);
      // The file uploaded but has no DB row pointing at it — clean it up
      // rather than leaving an orphaned object in Storage.
      await deleteListingImageObject(uploaded.path);
      failedCount++;
    }
  }

  if (failedCount > 0) {
    return {
      status: "partial",
      message:
        images.length === failedCount
          ? "Your listing was created, but none of your photos could be uploaded. You can add photos later; you can view your listing now."
          : `Your listing was created. ${uploadedCount} of ${images.length} photos uploaded — ${failedCount} failed.`,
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

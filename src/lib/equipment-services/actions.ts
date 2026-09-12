"use server";

import { isUserSuspended } from "@/lib/admin/queries";
import type { EquipmentServiceActionState } from "@/lib/equipment-services/action-state";
import {
  addEquipmentServiceImage,
  archiveEquipmentService,
  createEquipmentService,
  deleteEquipmentServiceImage,
  equipmentServiceImageExistsForUrl,
  getEquipmentServiceById,
  getEquipmentServiceImages,
  isActiveEquipmentServiceCategory,
  restoreEquipmentService,
  updateEquipmentService,
  updateEquipmentServiceImageSortOrder,
} from "@/lib/equipment-services/queries";
import type {
  EquipmentCondition,
  EquipmentServiceListingType,
  PricingType,
  UploadedEquipmentServiceImageInput,
} from "@/lib/equipment-services/types";
import {
  isValidBrand,
  isValidDescription,
  isValidEquipmentCondition,
  isValidListingType,
  isValidLocationNote,
  isValidModel,
  isValidPriceAmount,
  isValidPricingType,
  isValidTitle,
  isValidUnitLabel,
  isValidYear,
  MAX_BRAND_LENGTH,
  MAX_EQUIPMENT_SERVICE_IMAGES,
  MAX_LOCATION_NOTE_LENGTH,
  MAX_MODEL_LENGTH,
  MAX_TITLE_LENGTH,
  MAX_UNIT_LABEL_LENGTH,
  MAX_YEAR,
  MIN_DESCRIPTION_LENGTH,
  MIN_TITLE_LENGTH,
  MIN_YEAR,
  pricingTypeRequiresAmount,
} from "@/lib/equipment-services/validation";
import { deleteEquipmentServiceImageObject, equipmentServiceImagePathFromUrl } from "@/lib/supabase/storage";
import { getAuthUser } from "@/lib/supabase/auth";
import { upsertVendorProfile } from "@/lib/vendors/queries";
import {
  isValidBusinessDescription,
  isValidBusinessName,
  isValidGstin,
  isValidStoreAddress,
  isValidWhatsappNumber,
  MAX_BUSINESS_DESCRIPTION_LENGTH,
  MAX_BUSINESS_NAME_LENGTH,
  MAX_GSTIN_LENGTH,
  MAX_STORE_ADDRESS_LENGTH,
  MAX_WHATSAPP_NUMBER_LENGTH,
} from "@/lib/vendors/validation";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function errorState(message: string): EquipmentServiceActionState {
  return { status: "error", message };
}

function readString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Rejects the submission, first cleaning up every image the browser
 * already uploaded to Storage before this action ran — same reasoning as
 * `rejectWithCleanup` in `src/lib/products/actions.ts`.
 */
async function rejectWithCleanup(
  message: string,
  images: UploadedEquipmentServiceImageInput[],
): Promise<EquipmentServiceActionState> {
  await Promise.all(images.map((image) => deleteEquipmentServiceImageObject(image.path)));
  return errorState(message);
}

/** Parses and validates the `uploadedImages` field — mirrors `parseUploadedImages` in `src/lib/products/actions.ts` exactly. */
function parseUploadedImages(
  formData: FormData,
  ownerId: string,
): UploadedEquipmentServiceImageInput[] | null {
  const raw = readString(formData, "uploadedImages");
  if (!raw) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(parsed) || parsed.length > MAX_EQUIPMENT_SERVICE_IMAGES) return null;

  const result: UploadedEquipmentServiceImageInput[] = [];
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
  listingType: EquipmentServiceListingType;
  categoryId: string;
  title: string;
  description: string;
  brand: string | null;
  model: string | null;
  year: number | null;
  condition: EquipmentCondition | null;
  pricingType: PricingType;
  priceAmount: number | null;
  unitLabel: string | null;
  locationNote: string | null;
}

type ParseListingFieldsResult = { ok: true; fields: ParsedListingFields } | { ok: false; message: string };

/**
 * Parses and validates every "List Your Equipment/Service" field. Async
 * (like `parseAndValidateProductFields`) because `categoryId` must be
 * checked against a real, currently-active category *for the submitted
 * listing type* — a service can't be filed under an equipment-only
 * category or vice versa.
 *
 * Equipment-only fields (`brand`/`model`/`year`/`condition`) are silently
 * ignored (never validated, always written as `null`) when `listingType`
 * is `"service"` — the form itself never renders them for a service, but
 * this is the authoritative, server-side guarantee, not just a UI choice.
 */
async function parseAndValidateListingFields(formData: FormData): Promise<ParseListingFieldsResult> {
  const rawListingType = readString(formData, "listingType");
  const categoryId = readString(formData, "categoryId");
  const title = readString(formData, "title");
  const description = readString(formData, "description");
  const rawBrand = readString(formData, "brand");
  const rawModel = readString(formData, "model");
  const rawYear = readString(formData, "year");
  const rawCondition = readString(formData, "condition");
  const rawPricingType = readString(formData, "pricingType");
  const rawPriceAmount = readString(formData, "priceAmount");
  const rawUnitLabel = readString(formData, "unitLabel");
  const rawLocationNote = readString(formData, "locationNote");

  if (!isValidListingType(rawListingType)) {
    return { ok: false, message: "Select Equipment or Service." };
  }
  const listingType = rawListingType;

  if (!UUID_PATTERN.test(categoryId) || !(await isActiveEquipmentServiceCategory(categoryId, listingType))) {
    return { ok: false, message: "Select a valid category." };
  }
  if (!isValidTitle(title)) {
    return { ok: false, message: `Title must be at least ${MIN_TITLE_LENGTH} characters.` };
  }
  if (title.length > MAX_TITLE_LENGTH) {
    return { ok: false, message: `Title must be ${MAX_TITLE_LENGTH} characters or fewer.` };
  }
  if (!isValidDescription(description)) {
    return { ok: false, message: `Description must be at least ${MIN_DESCRIPTION_LENGTH} characters.` };
  }

  let brand: string | null = null;
  let model: string | null = null;
  let year: number | null = null;
  let condition: EquipmentCondition | null = null;

  if (listingType === "equipment") {
    if (rawBrand && !isValidBrand(rawBrand)) {
      return { ok: false, message: `Brand must be ${MAX_BRAND_LENGTH} characters or fewer.` };
    }
    brand = rawBrand || null;

    if (rawModel && !isValidModel(rawModel)) {
      return { ok: false, message: `Model must be ${MAX_MODEL_LENGTH} characters or fewer.` };
    }
    model = rawModel || null;

    if (rawYear) {
      const parsedYear = Number(rawYear);
      if (!isValidYear(parsedYear)) {
        return { ok: false, message: `Enter a valid year between ${MIN_YEAR} and ${MAX_YEAR}.` };
      }
      year = parsedYear;
    }

    if (rawCondition) {
      if (!isValidEquipmentCondition(rawCondition)) {
        return { ok: false, message: "Select a valid condition." };
      }
      condition = rawCondition;
    }
  }

  if (!isValidPricingType(rawPricingType)) {
    return { ok: false, message: "Select a valid pricing type." };
  }

  let priceAmount: number | null = null;
  if (pricingTypeRequiresAmount(rawPricingType)) {
    const parsedPrice = Number(rawPriceAmount);
    if (!isValidPriceAmount(parsedPrice)) {
      return { ok: false, message: "Enter a valid price." };
    }
    priceAmount = parsedPrice;
  }

  if (rawUnitLabel && !isValidUnitLabel(rawUnitLabel)) {
    return { ok: false, message: `Unit label must be ${MAX_UNIT_LABEL_LENGTH} characters or fewer.` };
  }
  const unitLabel = rawUnitLabel || null;

  if (rawLocationNote && !isValidLocationNote(rawLocationNote)) {
    return { ok: false, message: `Location/coverage must be ${MAX_LOCATION_NOTE_LENGTH} characters or fewer.` };
  }
  const locationNote = rawLocationNote || null;

  return {
    ok: true,
    fields: {
      listingType,
      categoryId,
      title,
      description,
      brand,
      model,
      year,
      condition,
      pricingType: rawPricingType,
      priceAmount,
      unitLabel,
      locationNote,
    },
  };
}

interface ParsedVendorFields {
  businessName?: string | null;
  businessDescription?: string | null;
  whatsappNumber?: string | null;
  storeAddress?: string | null;
  gstin?: string | null;
}

type ParseVendorFieldsResult = { ok: true; fields: ParsedVendorFields } | { ok: false; message: string };

/**
 * Parses the optional "Your Store" section — reuses the exact same
 * `vendor_profiles` shape/validation as `src/lib/products/actions.ts`'s
 * `parseVendorFields`, since this marketplace shares that one profile
 * table rather than inventing its own. Every field is independently
 * optional and only included when actually typed non-empty this time, so
 * leaving a field blank on a later listing never erases a value saved
 * earlier (see `upsertVendorProfile`'s own doc comment).
 */
function parseVendorFields(formData: FormData): ParseVendorFieldsResult {
  const businessName = readString(formData, "businessName");
  const businessDescription = readString(formData, "businessDescription");
  const whatsappNumber = readString(formData, "whatsappNumber");
  const storeAddress = readString(formData, "storeAddress");
  const gstin = readString(formData, "gstin");

  if (businessName && !isValidBusinessName(businessName)) {
    return { ok: false, message: `Store/business name must be ${MAX_BUSINESS_NAME_LENGTH} characters or fewer.` };
  }
  if (businessDescription && !isValidBusinessDescription(businessDescription)) {
    return {
      ok: false,
      message: `Business description must be ${MAX_BUSINESS_DESCRIPTION_LENGTH} characters or fewer.`,
    };
  }
  if (whatsappNumber && !isValidWhatsappNumber(whatsappNumber)) {
    return { ok: false, message: `Contact number must be ${MAX_WHATSAPP_NUMBER_LENGTH} characters or fewer.` };
  }
  if (storeAddress && !isValidStoreAddress(storeAddress)) {
    return { ok: false, message: `Store address must be ${MAX_STORE_ADDRESS_LENGTH} characters or fewer.` };
  }
  if (gstin && !isValidGstin(gstin)) {
    return { ok: false, message: `GSTIN must be ${MAX_GSTIN_LENGTH} characters or fewer.` };
  }

  const fields: ParsedVendorFields = {};
  if (businessName) fields.businessName = businessName;
  if (businessDescription) fields.businessDescription = businessDescription;
  if (whatsappNumber) fields.whatsappNumber = whatsappNumber;
  if (storeAddress) fields.storeAddress = storeAddress;
  if (gstin) fields.gstin = gstin;

  return { ok: true, fields };
}

/**
 * Inserts a batch of already-uploaded images, starting at `startSortOrder`
 * and renumbering contiguously from there for whatever actually succeeds —
 * shared by create and update, ports the exact retry/idempotency fix from
 * `src/lib/products/actions.ts`'s `insertProductImagesWithRetry` (see that
 * function's own history/comment): `sortOrder` comes from a running count
 * of successes, never original array position, and a retry first checks
 * whether the image already exists (its URL embeds a per-upload random
 * UUID, a safe dedupe key) before ever inserting a second time — so an
 * ambiguous/network error on an already-committed insert can never create
 * a duplicate row.
 */
async function insertEquipmentServiceImagesWithRetry(
  listingId: string,
  images: UploadedEquipmentServiceImageInput[],
  startSortOrder: number,
): Promise<{ uploadedCount: number; failedCount: number }> {
  let uploadedCount = startSortOrder;
  let failedCount = 0;

  for (const image of images) {
    let inserted = false;
    for (let attempt = 0; attempt < 2 && !inserted; attempt++) {
      try {
        if (attempt > 0 && (await equipmentServiceImageExistsForUrl(listingId, image.url))) {
          inserted = true;
          break;
        }
        await addEquipmentServiceImage(listingId, image.url, uploadedCount);
        inserted = true;
      } catch (error) {
        if (attempt === 0) {
          console.warn("insertEquipmentServiceImagesWithRetry: insert failed, retrying", error);
        } else {
          console.error("insertEquipmentServiceImagesWithRetry: insert failed", error);
        }
      }
    }
    if (inserted) {
      uploadedCount++;
    } else {
      await deleteEquipmentServiceImageObject(image.path);
      failedCount++;
    }
  }

  return { uploadedCount: uploadedCount - startSortOrder, failedCount };
}

/**
 * Creates a real Supabase equipment/service listing. Runs entirely
 * server-side so `owner_id` always comes from the authenticated session —
 * never a client-submitted field — and RLS is the actual enforcement, not
 * just this validation. `status` is always hard-coded to `"published"`
 * here, matching V1's "no approval gate" model (see CLAUDE.md /
 * `createProductAction`'s own comment).
 *
 * Images are uploaded to Storage *before* this action ever runs (directly
 * from the browser), same "never pass image bytes through a Server Action
 * body" reasoning as products/listings.
 */
export async function createEquipmentServiceAction(
  _prevState: EquipmentServiceActionState,
  formData: FormData,
): Promise<EquipmentServiceActionState> {
  const user = await getAuthUser();
  if (!user) {
    return errorState("You must be signed in to list equipment or a service.");
  }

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

  const parsedListing = await parseAndValidateListingFields(formData);
  if (!parsedListing.ok) {
    return rejectWithCleanup(parsedListing.message, uploadedImages);
  }

  const parsedVendor = parseVendorFields(formData);
  if (!parsedVendor.ok) {
    return rejectWithCleanup(parsedVendor.message, uploadedImages);
  }

  let listing;
  try {
    listing = await createEquipmentService({
      id: listingId,
      ownerId: user.id,
      ...parsedListing.fields,
      status: "published",
    });
  } catch (error) {
    console.error("createEquipmentServiceAction: failed to insert listing", error);
    return rejectWithCleanup(
      "Something went wrong creating your listing. Please try again.",
      uploadedImages,
    );
  }

  // Lazy vendor profile — the same shared `vendor_profiles` row products
  // writes to, never a separate/duplicate one. Non-fatal: the listing
  // itself already saved successfully, so a failure here is only logged.
  try {
    await upsertVendorProfile(user.id, parsedVendor.fields);
  } catch (error) {
    console.error("createEquipmentServiceAction: upsertVendorProfile failed", error);
  }

  const { uploadedCount, failedCount } = await insertEquipmentServiceImagesWithRetry(
    listing.id,
    uploadedImages,
    0,
  );

  if (failedCount > 0) {
    return {
      status: "partial",
      message:
        uploadedImages.length === failedCount
          ? "Your listing was created, but none of your photos could be saved. You can try adding photos again later."
          : `Your listing was created. ${uploadedCount} of ${uploadedImages.length} photos saved — ${failedCount} failed.`,
      listingId: listing.id,
    };
  }

  return {
    status: "success",
    message: "Your listing has been published.",
    listingId: listing.id,
  };
}

/** Parses the `removedImageIds` field — mirrors `parseRemovedProductImageIds` exactly. */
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
 * Updates a listing the caller owns. Mirrors `updateProductAction`'s shape
 * and every one of its hardening fixes exactly: ownership re-checked
 * server-side against a freshly-fetched row (never trusted from the
 * client), archived listings can't be edited, image removal is validated
 * against this listing's own real image list, surviving images are
 * renumbered contiguously *before* new ones are added (and that
 * renumbering failure is never swallowed — it stops the image portion of
 * the save and cleans up any newly-uploaded Storage objects rather than
 * risking a known-inconsistent ordering), and new inserts reuse the
 * retry/idempotency-safe helper.
 */
export async function updateEquipmentServiceAction(
  _prevState: EquipmentServiceActionState,
  formData: FormData,
): Promise<EquipmentServiceActionState> {
  const user = await getAuthUser();
  if (!user) {
    return errorState("You must be signed in to edit this listing.");
  }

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
    listing = await getEquipmentServiceById(listingId);
  } catch (error) {
    console.error("updateEquipmentServiceAction: failed to load listing", error);
    return rejectWithCleanup("Something went wrong. Please try again.", newImages);
  }
  if (!listing || listing.ownerId !== user.id) {
    return rejectWithCleanup("You don't have permission to edit this listing.", newImages);
  }
  if (await isUserSuspended(user.id)) {
    return rejectWithCleanup("Your account is currently suspended from editing listings.", newImages);
  }
  if (listing.status === "archived") {
    return rejectWithCleanup("Archived listings can't be edited.", newImages);
  }

  const parsedListing = await parseAndValidateListingFields(formData);
  if (!parsedListing.ok) {
    return rejectWithCleanup(parsedListing.message, newImages);
  }

  const parsedVendor = parseVendorFields(formData);
  if (!parsedVendor.ok) {
    return rejectWithCleanup(parsedVendor.message, newImages);
  }

  let existingImages;
  try {
    existingImages = await getEquipmentServiceImages(listingId);
  } catch (error) {
    console.error("updateEquipmentServiceAction: failed to load existing images", error);
    return rejectWithCleanup("Something went wrong. Please try again.", newImages);
  }

  const validRemovedIds = removedImageIds.filter((id) => existingImages.some((image) => image.id === id));
  const remainingCount = existingImages.length - validRemovedIds.length;
  if (remainingCount + newImages.length > MAX_EQUIPMENT_SERVICE_IMAGES) {
    return rejectWithCleanup(`You can upload up to ${MAX_EQUIPMENT_SERVICE_IMAGES} photos.`, newImages);
  }

  try {
    await updateEquipmentService(listingId, parsedListing.fields);
  } catch (error) {
    console.error("updateEquipmentServiceAction: failed to update listing", error);
    return rejectWithCleanup("Something went wrong saving your changes. Please try again.", newImages);
  }

  try {
    await upsertVendorProfile(user.id, parsedVendor.fields);
  } catch (error) {
    console.error("updateEquipmentServiceAction: upsertVendorProfile failed", error);
  }

  for (const id of validRemovedIds) {
    const image = existingImages.find((entry) => entry.id === id);
    try {
      await deleteEquipmentServiceImage(id);
      if (image) {
        const path = equipmentServiceImagePathFromUrl(image.imageUrl);
        if (path) await deleteEquipmentServiceImageObject(path);
      }
    } catch (error) {
      console.error("updateEquipmentServiceAction: failed to delete image", error);
    }
  }

  const survivingImages = existingImages.filter((image) => !validRemovedIds.includes(image.id));
  const renumberTargets = survivingImages
    .map((image, index) => ({ image, index }))
    .filter(({ image, index }) => image.sortOrder !== index);

  if (renumberTargets.length > 0) {
    try {
      await Promise.all(
        renumberTargets.map(({ image, index }) => updateEquipmentServiceImageSortOrder(image.id, index)),
      );
    } catch (error) {
      console.error("updateEquipmentServiceAction: failed to renumber image", error);
      await Promise.all(newImages.map((image) => deleteEquipmentServiceImageObject(image.path)));
      return {
        status: "partial",
        message: "Your changes were saved, but we couldn't reorder your existing photos. Please try again.",
        listingId,
      };
    }
  }

  const { uploadedCount, failedCount } = await insertEquipmentServiceImagesWithRetry(
    listingId,
    newImages,
    survivingImages.length,
  );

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
    message: "Your listing has been updated.",
    listingId,
  };
}

export type ArchiveEquipmentServiceActionResult = { ok: true } | { ok: false; message: string };

/** Archives a listing the caller owns — mirrors `archiveProductAction` exactly. */
export async function archiveEquipmentServiceAction(
  listingId: string,
): Promise<ArchiveEquipmentServiceActionResult> {
  const user = await getAuthUser();
  if (!user) {
    return { ok: false, message: "You must be signed in." };
  }

  let listing;
  try {
    listing = await getEquipmentServiceById(listingId);
  } catch (error) {
    console.error("archiveEquipmentServiceAction: failed to load listing", error);
    return { ok: false, message: "Something went wrong. Please try again." };
  }
  if (!listing || listing.ownerId !== user.id) {
    return { ok: false, message: "You don't have permission to update this listing." };
  }

  try {
    await archiveEquipmentService(listingId);
    return { ok: true };
  } catch (error) {
    console.error("archiveEquipmentServiceAction: failed to archive listing", error);
    return { ok: false, message: "Couldn't update this listing. Please try again." };
  }
}

/** Restores an archived listing back to published — mirrors `restoreProductAction`. */
export async function restoreEquipmentServiceAction(
  listingId: string,
): Promise<ArchiveEquipmentServiceActionResult> {
  const user = await getAuthUser();
  if (!user) {
    return { ok: false, message: "You must be signed in." };
  }

  let listing;
  try {
    listing = await getEquipmentServiceById(listingId);
  } catch (error) {
    console.error("restoreEquipmentServiceAction: failed to load listing", error);
    return { ok: false, message: "Something went wrong. Please try again." };
  }
  if (!listing || listing.ownerId !== user.id) {
    return { ok: false, message: "You don't have permission to update this listing." };
  }
  if (listing.status !== "archived") {
    return { ok: false, message: "Only archived listings can be restored." };
  }

  try {
    await restoreEquipmentService(listingId);
    return { ok: true };
  } catch (error) {
    console.error("restoreEquipmentServiceAction: failed to restore listing", error);
    return { ok: false, message: "Couldn't update this listing. Please try again." };
  }
}

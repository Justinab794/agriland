"use server";

import { isUserSuspended } from "@/lib/admin/queries";
import type { CreateProductActionState } from "@/lib/products/action-state";
import {
  addProductImage,
  archiveProduct,
  createProduct,
  deleteProductImage,
  getProductById,
  getProductImages,
  isActiveProductCategory,
  productImageExistsForUrl,
  restoreProduct,
  updateProduct,
  updateProductImageSortOrder,
} from "@/lib/products/queries";
import type {
  ProductAvailability,
  ProductPriceUnit,
  UploadedProductImageInput,
} from "@/lib/products/types";
import {
  isValidBrand,
  isValidProductAvailability,
  isValidProductDescription,
  isValidProductPrice,
  isValidProductPriceUnit,
  isValidProductTitle,
  isValidQuantityAvailable,
  isValidUnitLabel,
  MAX_BRAND_LENGTH,
  MAX_PRODUCT_IMAGES,
  MAX_TITLE_LENGTH,
  MAX_UNIT_LABEL_LENGTH,
  MIN_DESCRIPTION_LENGTH,
  MIN_TITLE_LENGTH,
} from "@/lib/products/validation";
import { deleteProductImageObject, productImagePathFromUrl } from "@/lib/supabase/storage";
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

/**
 * Placeholder written to `products.state`/`products.district` for every
 * product created through this form (Agri Products & Prices UX revision).
 * Those columns are `not null` with a `char_length > 0` CHECK (see the
 * foundation migration) and are deliberately kept in the schema for
 * possible future use — but the form itself no longer collects a location
 * at all (V1 is moving away from location-based product selling), so there
 * is no real value to store. A hardcoded, non-user-supplied constant is
 * what satisfies the existing NOT NULL/CHECK constraints without a
 * migration to loosen them and without ever asking the vendor for a
 * location. Never displayed anywhere as if it were a real value.
 */
const LOCATION_NOT_SPECIFIED = "Not specified";

function errorState(message: string): CreateProductActionState {
  return { status: "error", message };
}

function readString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

/** Wire format matches `TriStateField`/`readTriStateBoolean` exactly: "" (not specified) / "true" / "false" — missing/malformed resolves to `null`, never `false`. */
function readTriStateBoolean(formData: FormData, key: string): boolean | null {
  const value = readString(formData, key);
  if (value === "true") return true;
  if (value === "false") return false;
  return null;
}

/**
 * Rejects the submission, first cleaning up every image the browser already
 * uploaded to Storage before this action ran — same reasoning as
 * `rejectWithCleanup` in `src/lib/listings/actions.ts`: photos are uploaded
 * client-side before any of this action's own validation runs, so every
 * rejection from here on must clean up, not just a `createProduct()` DB
 * failure.
 */
async function rejectWithCleanup(
  message: string,
  images: UploadedProductImageInput[],
): Promise<CreateProductActionState> {
  await Promise.all(images.map((image) => deleteProductImageObject(image.path)));
  return errorState(message);
}

/**
 * Parses and validates the `uploadedImages` field — mirrors
 * `parseUploadedImages` in `src/lib/listings/actions.ts` exactly (JSON array
 * of already-uploaded `{ path, url }` pairs; every path must start with
 * `${vendorId}/`, cheap data-integrity hygiene on top of the real RLS
 * boundary on `storage.objects`).
 */
function parseUploadedImages(formData: FormData, vendorId: string): UploadedProductImageInput[] | null {
  const raw = readString(formData, "uploadedImages");
  if (!raw) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(parsed) || parsed.length > MAX_PRODUCT_IMAGES) return null;

  const result: UploadedProductImageInput[] = [];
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
    if (!path.startsWith(`${vendorId}/`) || !url) return null;
    result.push({ path, url });
  }
  return result;
}

interface ParsedProductFields {
  categoryId: string;
  title: string;
  description: string;
  brand: string | null;
  isOrganic: boolean | null;
  price: number;
  priceUnit: ProductPriceUnit;
  unitLabel: string | null;
  quantityAvailable: number | null;
  availability: ProductAvailability;
}

type ParseProductFieldsResult =
  | { ok: true; fields: ParsedProductFields }
  | { ok: false; message: string };

/**
 * Parses and validates every "List Your Product" field. Async (unlike
 * listings' equivalent) only because `categoryId` must be checked against
 * the real, currently-active `product_categories` row — categories aren't a
 * hardcoded enum, so this can't be a pure client-independent check.
 *
 * No location fields here (Agri Products & Prices UX revision) — the form
 * no longer collects state/district/village/locality/coordinates at all,
 * and this function has nothing to validate for them. See
 * `LOCATION_NOT_SPECIFIED` for what actually gets written to the
 * still-`not null` `products.state`/`products.district` columns.
 */
async function parseAndValidateProductFields(formData: FormData): Promise<ParseProductFieldsResult> {
  const categoryId = readString(formData, "categoryId");
  const title = readString(formData, "title");
  const description = readString(formData, "description");
  const rawBrand = readString(formData, "brand");
  const isOrganic = readTriStateBoolean(formData, "isOrganic");
  const price = Number(readString(formData, "price"));
  const rawPriceUnit = readString(formData, "priceUnit");
  const rawUnitLabel = readString(formData, "unitLabel");
  const rawQuantity = readString(formData, "quantityAvailable");
  const rawAvailability = readString(formData, "availability");

  if (!UUID_PATTERN.test(categoryId) || !(await isActiveProductCategory(categoryId))) {
    return { ok: false, message: "Select a valid product category." };
  }
  if (!isValidProductTitle(title)) {
    return { ok: false, message: `Product name must be at least ${MIN_TITLE_LENGTH} characters.` };
  }
  if (title.length > MAX_TITLE_LENGTH) {
    return { ok: false, message: `Product name must be ${MAX_TITLE_LENGTH} characters or fewer.` };
  }
  if (!isValidProductDescription(description)) {
    return {
      ok: false,
      message: `Description must be at least ${MIN_DESCRIPTION_LENGTH} characters.`,
    };
  }
  if (rawBrand && !isValidBrand(rawBrand)) {
    return { ok: false, message: `Brand must be ${MAX_BRAND_LENGTH} characters or fewer.` };
  }
  const brand = rawBrand || null;

  if (!isValidProductPrice(price)) {
    return { ok: false, message: "Enter a valid price." };
  }
  if (!isValidProductPriceUnit(rawPriceUnit)) {
    return { ok: false, message: "Select a valid price unit." };
  }

  if (rawUnitLabel && !isValidUnitLabel(rawUnitLabel)) {
    return { ok: false, message: `Unit label must be ${MAX_UNIT_LABEL_LENGTH} characters or fewer.` };
  }
  const unitLabel = rawUnitLabel || null;

  let quantityAvailable: number | null = null;
  if (rawQuantity) {
    const parsedQuantity = Number(rawQuantity);
    if (!isValidQuantityAvailable(parsedQuantity)) {
      return { ok: false, message: "Enter a valid quantity available." };
    }
    quantityAvailable = parsedQuantity;
  }

  if (!isValidProductAvailability(rawAvailability)) {
    return { ok: false, message: "Select a valid availability." };
  }

  return {
    ok: true,
    fields: {
      categoryId,
      title,
      description,
      brand,
      isOrganic,
      price,
      priceUnit: rawPriceUnit,
      unitLabel,
      quantityAvailable,
      availability: rawAvailability,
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

type ParseVendorFieldsResult =
  | { ok: true; fields: ParsedVendorFields }
  | { ok: false; message: string };

/**
 * Parses the optional "Vendor / Store Details" section. Every field is
 * independently optional — a key is only included in the result (and
 * therefore only written by `upsertVendorProfile`) when the vendor actually
 * typed something non-empty this time, so leaving a field blank on a later
 * product listing never erases a value saved earlier (see
 * `upsertVendorProfile`'s own doc comment). Deliberately never parses or
 * accepts `is_verified`/`subscription_tier`/`subscription_expires_at` —
 * those simply don't exist anywhere in this function's input at all.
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
 * Creates a real Supabase product (Agri Products & Prices). Runs entirely
 * server-side so `vendor_id` always comes from the authenticated session —
 * never from a client-submitted field — and RLS (see the migration) is the
 * actual enforcement, not just this validation. Never reads or forwards
 * `is_verified`/`subscription_tier`/`subscription_expires_at`/
 * `featured_until` from the form — those fields don't exist anywhere in
 * this action's input parsing at all, and the database's column-scoped
 * grants would reject them from this RLS-respecting client regardless.
 * `status` is always hard-coded to `"published"` here, matching V1's "no
 * approval gate" model (see CLAUDE.md / `createListingAction`'s own
 * comment) — a client cannot request `draft`/`pending`/`rejected`/`archived`
 * through this action. `state`/`district` are always
 * `LOCATION_NOT_SPECIFIED`, `village`/`locality`/`latitude`/`longitude`
 * always `null` — the form collects none of these (UX revision).
 *
 * Images are uploaded to Storage *before* this action ever runs (directly
 * from the browser — see `list-product-form.tsx` / `storage-client.ts`),
 * same "never pass image bytes through a Server Action body" reasoning as
 * `createListingAction`. This action only ever receives the resulting
 * `{ path, url }` pairs plus a client-generated `productId`.
 */
export async function createProductAction(
  _prevState: CreateProductActionState,
  formData: FormData,
): Promise<CreateProductActionState> {
  const user = await getAuthUser();
  if (!user) {
    return errorState("You must be signed in to list a product.");
  }

  // Parsed before any other check: every rejection from this point on must
  // clean up whatever the browser already uploaded to Storage.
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

  const productId = readString(formData, "productId");
  if (!UUID_PATTERN.test(productId)) {
    return rejectWithCleanup(
      "Something went wrong preparing your product. Please try again.",
      uploadedImages,
    );
  }

  const parsedProduct = await parseAndValidateProductFields(formData);
  if (!parsedProduct.ok) {
    return rejectWithCleanup(parsedProduct.message, uploadedImages);
  }

  const parsedVendor = parseVendorFields(formData);
  if (!parsedVendor.ok) {
    return rejectWithCleanup(parsedVendor.message, uploadedImages);
  }

  let product;
  try {
    product = await createProduct({
      id: productId,
      vendorId: user.id,
      ...parsedProduct.fields,
      state: LOCATION_NOT_SPECIFIED,
      district: LOCATION_NOT_SPECIFIED,
      village: null,
      locality: null,
      latitude: null,
      longitude: null,
      status: "published",
    });
  } catch (error) {
    console.error("createProductAction: failed to insert product", error);
    return rejectWithCleanup(
      "Something went wrong creating your product. Please try again.",
      uploadedImages,
    );
  }

  // Lazy vendor profile — never a separate mandatory onboarding step (see
  // upsertVendorProfile's own doc comment). Non-fatal: the product itself
  // already saved successfully, so a failure here is only logged.
  try {
    await upsertVendorProfile(user.id, parsedVendor.fields);
  } catch (error) {
    console.error("createProductAction: upsertVendorProfile failed", error);
  }

  const { uploadedCount, failedCount } = await insertProductImagesWithRetry(
    product.id,
    uploadedImages,
    0,
  );

  if (failedCount > 0) {
    return {
      status: "partial",
      message:
        uploadedImages.length === failedCount
          ? "Your product was created, but none of your photos could be saved. You can try adding photos again later."
          : `Your product was created. ${uploadedCount} of ${uploadedImages.length} photos saved — ${failedCount} failed.`,
      productId: product.id,
    };
  }

  return {
    status: "success",
    message: "Your product has been listed.",
    productId: product.id,
  };
}

/**
 * Inserts a batch of already-uploaded images into `product_images`,
 * starting at `startSortOrder` and renumbering contiguously from there for
 * whatever actually succeeds — shared by `createProductAction` (starts at
 * 0) and `updateProductAction` (starts after the highest surviving existing
 * image's `sort_order`), so this real bug fix and its retry/idempotency
 * safeguard exist in exactly one place rather than two drifting copies.
 *
 * `sortOrder` is assigned from the running count of successful inserts so
 * far, never from the image's original position in `images` — see this
 * function's history for the real bug that fix addresses (a partial
 * failure could otherwise leave a gap before the first surviving image's
 * `sort_order`, breaking the "first image is the cover" contract every
 * gallery relies on).
 *
 * `addProductImage` is a plain insert with no unique constraint on
 * `(product_id, image_url)`, so a naive retry would risk inserting the same
 * photo twice if the *first* attempt actually committed server-side but the
 * client only ever saw an ambiguous/network error. Before retrying, this
 * checks whether a row for this exact `image_url` already exists — it
 * embeds a per-upload random UUID (see `uploadProductImageFromBrowser`), so
 * it's a safe, collision-free key — and only actually inserts again if it's
 * genuinely absent.
 */
async function insertProductImagesWithRetry(
  productId: string,
  images: UploadedProductImageInput[],
  startSortOrder: number,
): Promise<{ uploadedCount: number; failedCount: number }> {
  let uploadedCount = startSortOrder;
  let failedCount = 0;

  for (const image of images) {
    let inserted = false;
    for (let attempt = 0; attempt < 2 && !inserted; attempt++) {
      try {
        if (attempt > 0 && (await productImageExistsForUrl(productId, image.url))) {
          inserted = true;
          break;
        }
        await addProductImage(productId, image.url, uploadedCount);
        inserted = true;
      } catch (error) {
        if (attempt === 0) {
          console.warn("insertProductImagesWithRetry: insert failed, retrying", error);
        } else {
          console.error("insertProductImagesWithRetry: insert failed", error);
        }
      }
    }
    if (inserted) {
      uploadedCount++;
    } else {
      await deleteProductImageObject(image.path);
      failedCount++;
    }
  }

  return { uploadedCount: uploadedCount - startSortOrder, failedCount };
}

/**
 * Parses the `removedImageIds` field: a JSON array of `product_images.id`
 * strings the owner removed in the edit form — mirrors
 * `parseRemovedImageIds` in `src/lib/listings/actions.ts` exactly. Which of
 * these ids are actually deleted is still decided by `updateProductAction`
 * against the product's own, freshly-fetched image list, never trusted as
 * given.
 */
function parseRemovedProductImageIds(formData: FormData): string[] | null {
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
 * Updates a product the caller owns (Part 5/6/7/8 — Edit Product). Mirrors
 * `updateListingAction`'s shape closely: reuses the exact same field
 * parsing/validation as `createProductAction`
 * (`parseAndValidateProductFields`), reuses `parseVendorFields` +
 * `upsertVendorProfile` unchanged (edit never creates a second vendor
 * profile — the same lazy-upsert-by-`auth.uid()` row is written), and
 * reuses `insertProductImagesWithRetry` for new photos. Its only new
 * responsibility is orchestration: ownership (never trusted from the
 * client — re-checked here against a freshly-fetched row, on top of RLS's
 * own `vendor_id = auth.uid()`), the archived-product guard, and
 * reconciling image adds/removals.
 *
 * Never reads or forwards a `status` field — `parseAndValidateProductFields`
 * never returns one, so an edit can only ever change the fields a vendor is
 * actually allowed to touch; lifecycle changes go through
 * `archiveProductAction`/`restoreProductAction` instead. `vendor_id`, `id`,
 * `created_at`, and the location columns are never part of the update
 * payload either — see `ProductUpdateInput`'s own doc comment.
 */
export async function updateProductAction(
  _prevState: CreateProductActionState,
  formData: FormData,
): Promise<CreateProductActionState> {
  const user = await getAuthUser();
  if (!user) {
    return errorState("You must be signed in to edit a product.");
  }

  // Parsed before any other check, same reasoning as createProductAction:
  // new photos are already sitting in Storage by the time this action runs.
  const newImages = parseUploadedImages(formData, user.id);
  if (newImages === null) {
    return errorState("Something went wrong with your photos. Please try again.");
  }

  const removedImageIds = parseRemovedProductImageIds(formData);
  if (removedImageIds === null) {
    return rejectWithCleanup("Something went wrong with your photos. Please try again.", newImages);
  }

  const productId = readString(formData, "productId");
  if (!UUID_PATTERN.test(productId)) {
    return rejectWithCleanup("Something went wrong loading your product. Please try again.", newImages);
  }

  let product;
  try {
    product = await getProductById(productId);
  } catch (error) {
    console.error("updateProductAction: failed to load product", error);
    return rejectWithCleanup("Something went wrong. Please try again.", newImages);
  }
  if (!product || product.vendorId !== user.id) {
    return rejectWithCleanup("You don't have permission to edit this product.", newImages);
  }
  if (await isUserSuspended(user.id)) {
    return rejectWithCleanup("Your account is currently suspended from editing products.", newImages);
  }
  if (product.status === "archived") {
    return rejectWithCleanup("Archived products can't be edited.", newImages);
  }

  const parsedProduct = await parseAndValidateProductFields(formData);
  if (!parsedProduct.ok) {
    return rejectWithCleanup(parsedProduct.message, newImages);
  }

  const parsedVendor = parseVendorFields(formData);
  if (!parsedVendor.ok) {
    return rejectWithCleanup(parsedVendor.message, newImages);
  }

  let existingImages;
  try {
    existingImages = await getProductImages(productId);
  } catch (error) {
    console.error("updateProductAction: failed to load existing images", error);
    return rejectWithCleanup("Something went wrong. Please try again.", newImages);
  }

  // Only ever removes ids that actually belong to this product's own,
  // freshly-fetched image list — a tampered id for an image on a different
  // product (even one this same vendor also owns) is silently ignored here
  // rather than deleted.
  const validRemovedIds = removedImageIds.filter((id) =>
    existingImages.some((image) => image.id === id),
  );
  const remainingCount = existingImages.length - validRemovedIds.length;
  if (remainingCount + newImages.length > MAX_PRODUCT_IMAGES) {
    return rejectWithCleanup(`You can upload up to ${MAX_PRODUCT_IMAGES} photos.`, newImages);
  }

  try {
    await updateProduct(productId, parsedProduct.fields);
  } catch (error) {
    console.error("updateProductAction: failed to update product", error);
    return rejectWithCleanup("Something went wrong saving your changes. Please try again.", newImages);
  }

  // Best-effort from here on — the product itself has already saved
  // successfully, so a photo hiccup is reported as a partial success, not a
  // failure of the whole edit.
  try {
    await upsertVendorProfile(user.id, parsedVendor.fields);
  } catch (error) {
    console.error("updateProductAction: upsertVendorProfile failed", error);
  }

  for (const id of validRemovedIds) {
    const image = existingImages.find((entry) => entry.id === id);
    try {
      await deleteProductImage(id);
      if (image) {
        const path = productImagePathFromUrl(image.imageUrl);
        if (path) await deleteProductImageObject(path);
      }
    } catch (error) {
      console.error("updateProductAction: failed to delete product image", error);
    }
  }

  // Renumber the surviving images contiguously (0, 1, 2…) before adding
  // anything new. Without this, removing an earlier image (e.g. the
  // original cover) leaves a gap — the remaining images keep whatever
  // `sort_order` they were originally inserted with, which is no longer
  // 0-based — and any newly-added photo would only ever extend past that
  // gap rather than closing it. `existingImages` is already ascending by
  // `sort_order` (see `getProductImages`), so filtering out the removed
  // ones and re-indexing preserves every surviving image's relative order
  // exactly, just closing the numbering gap. Only images whose `sort_order`
  // actually needs to change are written — an edit with no removals (the
  // common case) issues zero of these updates.
  //
  // A renumber failure is never swallowed: contiguous `sort_order` is the
  // whole cover-image contract, so if even one surviving image couldn't be
  // renumbered, inserting new photos on top of a known-inconsistent
  // ordering would only make it worse. The product's own fields have
  // already saved successfully above (unaffected by anything from here
  // on), so this is reported as a partial success — the edit wasn't lost,
  // only the photo reordering/addition needs a retry — and whatever the
  // browser already uploaded for *new* photos this submission is cleaned
  // up via the same Storage-cleanup mechanism used everywhere else in this
  // file, since none of it was ever inserted into `product_images`.
  const survivingImages = existingImages.filter((image) => !validRemovedIds.includes(image.id));
  const renumberTargets = survivingImages
    .map((image, index) => ({ image, index }))
    .filter(({ image, index }) => image.sortOrder !== index);

  if (renumberTargets.length > 0) {
    try {
      await Promise.all(
        renumberTargets.map(({ image, index }) => updateProductImageSortOrder(image.id, index)),
      );
    } catch (error) {
      console.error("updateProductAction: failed to renumber product image", error);
      await Promise.all(newImages.map((image) => deleteProductImageObject(image.path)));
      return {
        status: "partial",
        message:
          "Your changes were saved, but we couldn't reorder your existing photos. Please try again.",
        productId,
      };
    }
  }

  const { uploadedCount, failedCount } = await insertProductImagesWithRetry(
    productId,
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
      productId,
    };
  }

  return {
    status: "success",
    message: "Your product has been updated.",
    productId,
  };
}

export type ArchiveProductActionResult = { ok: true } | { ok: false; message: string };

/**
 * Archives a product the caller owns — mirrors `archiveListingAction`
 * exactly: same auth check, same fetch-then-compare ownership check (on top
 * of RLS's own `vendor_id = auth.uid()`, for a clear error instead of a
 * silent no-op), same soft-delete-by-status semantics.
 */
export async function archiveProductAction(productId: string): Promise<ArchiveProductActionResult> {
  const user = await getAuthUser();
  if (!user) {
    return { ok: false, message: "You must be signed in." };
  }

  let product;
  try {
    product = await getProductById(productId);
  } catch (error) {
    console.error("archiveProductAction: failed to load product", error);
    return { ok: false, message: "Something went wrong. Please try again." };
  }
  if (!product || product.vendorId !== user.id) {
    return { ok: false, message: "You don't have permission to update this product." };
  }

  try {
    await archiveProduct(productId);
    return { ok: true };
  } catch (error) {
    console.error("archiveProductAction: failed to archive product", error);
    return { ok: false, message: "Couldn't update this product. Please try again." };
  }
}

/**
 * Restores an archived product back to published — symmetric with
 * `archiveProductAction`, mirrors `restoreListingAction`.
 */
export async function restoreProductAction(productId: string): Promise<ArchiveProductActionResult> {
  const user = await getAuthUser();
  if (!user) {
    return { ok: false, message: "You must be signed in." };
  }

  let product;
  try {
    product = await getProductById(productId);
  } catch (error) {
    console.error("restoreProductAction: failed to load product", error);
    return { ok: false, message: "Something went wrong. Please try again." };
  }
  if (!product || product.vendorId !== user.id) {
    return { ok: false, message: "You don't have permission to update this product." };
  }
  if (product.status !== "archived") {
    return { ok: false, message: "Only archived products can be restored." };
  }

  try {
    await restoreProduct(productId);
    return { ok: true };
  } catch (error) {
    console.error("restoreProductAction: failed to restore product", error);
    return { ok: false, message: "Couldn't update this product. Please try again." };
  }
}

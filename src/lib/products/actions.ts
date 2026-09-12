"use server";

import { isUserSuspended } from "@/lib/admin/queries";
import { isValidDistrictForState, isValidIndiaState } from "@/lib/geography/india";
import { isValidLatitude, isValidLongitude } from "@/lib/listings/validation";
import type { CreateProductActionState } from "@/lib/products/action-state";
import { addProductImage, createProduct, isActiveProductCategory } from "@/lib/products/queries";
import type { ProductAvailability, ProductPriceUnit, UploadedProductImageInput } from "@/lib/products/types";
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
import { deleteProductImageObject } from "@/lib/supabase/storage";
import { getAuthUser } from "@/lib/supabase/auth";
import { ensureVendorProfile } from "@/lib/vendors/queries";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
  state: string;
  district: string;
  village: string | null;
  locality: string | null;
  availability: ProductAvailability;
  latitude: number | null;
  longitude: number | null;
}

type ParseProductFieldsResult =
  | { ok: true; fields: ParsedProductFields }
  | { ok: false; message: string };

/**
 * Parses and validates every "List Your Product" field. Async (unlike
 * listings' equivalent) only because `categoryId` must be checked against
 * the real, currently-active `product_categories` row — categories aren't a
 * hardcoded enum, so this can't be a pure client-independent check.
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
  const state = readString(formData, "state");
  const district = readString(formData, "district");
  const village = readString(formData, "village");
  const locality = readString(formData, "locality");
  const rawAvailability = readString(formData, "availability");
  const rawLatitude = readString(formData, "latitude");
  const rawLongitude = readString(formData, "longitude");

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

  if (!isValidIndiaState(state)) {
    return { ok: false, message: "Select a valid state." };
  }
  if (!isValidDistrictForState(state, district)) {
    return { ok: false, message: "Select a valid district for the selected state." };
  }

  if (!isValidProductAvailability(rawAvailability)) {
    return { ok: false, message: "Select a valid availability." };
  }

  // Same "server boundary rejects a tampered/partial pair" reasoning as
  // parseAndValidateListingFields in src/lib/listings/actions.ts.
  let latitude: number | null = null;
  if (rawLatitude) {
    const parsedLatitude = Number(rawLatitude);
    if (!isValidLatitude(parsedLatitude)) {
      return { ok: false, message: "Invalid product location. Please reselect it on the map." };
    }
    latitude = parsedLatitude;
  }

  let longitude: number | null = null;
  if (rawLongitude) {
    const parsedLongitude = Number(rawLongitude);
    if (!isValidLongitude(parsedLongitude)) {
      return { ok: false, message: "Invalid product location. Please reselect it on the map." };
    }
    longitude = parsedLongitude;
  }

  if ((latitude === null) !== (longitude === null)) {
    return { ok: false, message: "Invalid product location. Please reselect it on the map." };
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
      state,
      district,
      village: village || null,
      locality: locality || null,
      availability: rawAvailability,
      latitude,
      longitude,
    },
  };
}

/**
 * Creates a real Supabase product (Agri Products & Prices, Step 3). Runs
 * entirely server-side so `vendor_id` always comes from the authenticated
 * session — never from a client-submitted field — and RLS (see the
 * migration) is the actual enforcement, not just this validation. Never
 * reads or forwards `is_verified`/`subscription_tier`/`subscription_expires_at`/
 * `featured_until` from the form — those fields don't exist anywhere in
 * this action's input parsing at all, and the database's column-scoped
 * grants would reject them from this RLS-respecting client regardless.
 * `status` is always hard-coded to `"published"` here, matching V1's "no
 * approval gate" model (see CLAUDE.md / `createListingAction`'s own
 * comment) — a client cannot request `draft`/`pending`/`rejected`/`archived`
 * through this action.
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

  const parsed = await parseAndValidateProductFields(formData);
  if (!parsed.ok) {
    return rejectWithCleanup(parsed.message, uploadedImages);
  }
  const fields = parsed.fields;

  let product;
  try {
    product = await createProduct({
      id: productId,
      vendorId: user.id,
      ...fields,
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
  // ensureVendorProfile's own doc comment). Non-fatal: the product itself
  // already saved successfully, so a failure here is only logged.
  try {
    await ensureVendorProfile(user.id);
  } catch (error) {
    console.error("createProductAction: ensureVendorProfile failed", error);
  }

  let uploadedCount = 0;
  let failedCount = 0;

  for (const [index, image] of uploadedImages.entries()) {
    try {
      await addProductImage(product.id, image.url, index);
      uploadedCount++;
    } catch (error) {
      console.error("createProductAction: product_images insert failed", error);
      await deleteProductImageObject(image.path);
      failedCount++;
    }
  }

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

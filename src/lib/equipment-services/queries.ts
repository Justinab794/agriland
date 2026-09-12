import type {
  EquipmentServiceCategory,
  EquipmentServiceImageRecord,
  EquipmentServiceListingType,
  EquipmentServiceRecord,
  EquipmentServiceUpdateInput,
  NewEquipmentServiceInput,
} from "@/lib/equipment-services/types";
import { getPublicProfilesByIds } from "@/lib/profiles/queries";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { getVendorProfilesByIds } from "@/lib/vendors/queries";

/**
 * Data-access layer for `public.equipment_services` /
 * `public.equipment_service_images` / `public.equipment_service_categories`.
 * Follows the same convention as `src/lib/products/queries.ts`: plain,
 * RLS-respecting functions that take already-resolved ids as explicit
 * parameters rather than calling `getAuthUser()` themselves — identity
 * resolution and orchestration live one layer up, in
 * `src/lib/equipment-services/actions.ts`. RLS (see
 * supabase/migrations/20260912000000_create_equipment_services_foundation.sql)
 * is the actual authorization boundary; every export here is only ever as
 * safe as the policies on those tables.
 */

type CategoryRow = Database["public"]["Tables"]["equipment_service_categories"]["Row"];
type ListingRow = Database["public"]["Tables"]["equipment_services"]["Row"];
type ListingInsertRow = Database["public"]["Tables"]["equipment_services"]["Insert"];
type ListingUpdateRow = Database["public"]["Tables"]["equipment_services"]["Update"];
type ImageRow = Database["public"]["Tables"]["equipment_service_images"]["Row"];

function mapCategoryRow(row: CategoryRow): EquipmentServiceCategory {
  return {
    id: row.id,
    listingType: row.listing_type,
    slug: row.slug,
    name: row.name,
    sortOrder: row.sort_order,
    isActive: row.is_active,
  };
}

function mapListingRow(row: ListingRow): EquipmentServiceRecord {
  return {
    id: row.id,
    ownerId: row.owner_id,
    categoryId: row.category_id,
    listingType: row.listing_type,
    title: row.title,
    description: row.description,
    brand: row.brand,
    model: row.model,
    year: row.year,
    condition: row.condition,
    pricingType: row.pricing_type,
    priceAmount: row.price_amount,
    unitLabel: row.unit_label,
    locationNote: row.location_note,
    status: row.status,
    featuredUntil: row.featured_until,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapImageRow(row: ImageRow): EquipmentServiceImageRecord {
  return {
    id: row.id,
    listingId: row.listing_id,
    imageUrl: row.image_url,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
  };
}

/** Active categories for one listing type, ordered for display — public reference data (RLS allows anon+authenticated SELECT, no auth required to read). */
export async function getActiveEquipmentServiceCategories(
  listingType: EquipmentServiceListingType,
): Promise<EquipmentServiceCategory[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("equipment_service_categories")
    .select()
    .eq("listing_type", listingType)
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return data.map(mapCategoryRow);
}

/** True only if `categoryId` names a real, currently-active category for the given listing type — the server-side check `createEquipmentServiceAction` uses instead of trusting an arbitrary client-submitted id. */
export async function isActiveEquipmentServiceCategory(
  categoryId: string,
  listingType: EquipmentServiceListingType,
): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("equipment_service_categories")
    .select("id")
    .eq("id", categoryId)
    .eq("listing_type", listingType)
    .eq("is_active", true)
    .maybeSingle();
  if (error) throw error;
  return data !== null;
}

function toInsertRow(input: NewEquipmentServiceInput): ListingInsertRow {
  return {
    ...(input.id ? { id: input.id } : {}),
    owner_id: input.ownerId,
    category_id: input.categoryId,
    listing_type: input.listingType,
    title: input.title,
    description: input.description,
    brand: input.brand,
    model: input.model,
    year: input.year,
    condition: input.condition,
    pricing_type: input.pricingType,
    price_amount: input.priceAmount,
    unit_label: input.unitLabel,
    location_note: input.locationNote,
    status: input.status,
  };
}

/**
 * Creates a real equipment/service listing row. Runs entirely server-side
 * so `owner_id` always comes from the authenticated session — never a
 * client-submitted field — and RLS (`owner_id = auth.uid()`) is the actual
 * enforcement, not just this call. Mirrors `createProduct()` exactly,
 * including accepting a pre-minted `id` so an image's Storage path (which
 * needs a listing id before the row exists) matches the row that ends up
 * created.
 */
export async function createEquipmentService(
  input: NewEquipmentServiceInput,
): Promise<EquipmentServiceRecord> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("equipment_services")
    .insert(toInsertRow(input))
    .select()
    .single();
  if (error) throw error;
  return mapListingRow(data);
}

/** Mirrors `addProductImage()` exactly, for `equipment_service_images` instead of `product_images`. */
export async function addEquipmentServiceImage(
  listingId: string,
  imageUrl: string,
  sortOrder: number,
): Promise<EquipmentServiceImageRecord> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("equipment_service_images")
    .insert({ listing_id: listingId, image_url: imageUrl, sort_order: sortOrder })
    .select()
    .single();
  if (error) throw error;
  return mapImageRow(data);
}

/** True if `listingId` already has an `equipment_service_images` row for this exact `imageUrl` — mirrors `productImageExistsForUrl`'s dedupe-key reasoning exactly, used by the insert-retry helper. */
export async function equipmentServiceImageExistsForUrl(
  listingId: string,
  imageUrl: string,
): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("equipment_service_images")
    .select("id")
    .eq("listing_id", listingId)
    .eq("image_url", imageUrl)
    .maybeSingle();
  if (error) throw error;
  return data !== null;
}

/** A single listing by id. RLS means a caller only ever gets it back if it's published, or they're the owner. */
export async function getEquipmentServiceById(id: string): Promise<EquipmentServiceRecord | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("equipment_services").select().eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? mapListingRow(data) : null;
}

/** All images for a listing, ordered by `sort_order` — `images[0]` (if present) is the cover image. Mirrors `getProductImages`. */
export async function getEquipmentServiceImages(listingId: string): Promise<EquipmentServiceImageRecord[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("equipment_service_images")
    .select()
    .eq("listing_id", listingId)
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return data.map(mapImageRow);
}

/**
 * Display name for a batch of owners — reuses the exact same
 * `vendor_profiles`/`profiles` fallback chain as products'
 * `getVendorDisplayNamesByIds` (this marketplace deliberately shares the
 * one vendor-profile table rather than inventing its own).
 */
async function getOwnerDisplayNamesByIds(ownerIds: string[]): Promise<Map<string, string>> {
  if (ownerIds.length === 0) return new Map();
  const [vendorProfiles, publicProfiles] = await Promise.all([
    getVendorProfilesByIds(ownerIds),
    getPublicProfilesByIds(ownerIds),
  ]);
  const result = new Map<string, string>();
  for (const id of ownerIds) {
    const name = vendorProfiles.get(id)?.businessName || publicProfiles.get(id)?.displayName;
    if (name) result.set(id, name);
  }
  return result;
}

/** Display context attached to a listing for marketplace/detail rendering — never part of the base `EquipmentServiceRecord` shape, since it's derived from other tables. */
export interface EquipmentServiceWithContext extends EquipmentServiceRecord {
  categoryName: string;
  /** `null` renders a placeholder instead of an `<Image>`. */
  coverImage: string | null;
  /** `null` if the owner has set neither a business name nor a display name — callers must fall back to a generic label, never fabricate one. */
  ownerName: string | null;
}

/**
 * Attaches category name, cover image, and owner display name to a batch of
 * listings — at most three additional queries regardless of how many
 * listings, never one request per card (same batching pattern as
 * `attachProductContext`).
 *
 * `knownCategories`, when given, resolves category names for free — the
 * caller (`/equipment-services`) already loaded the full active-category
 * list to render its own filter chips.
 */
async function attachEquipmentServiceContext(
  listings: EquipmentServiceRecord[],
  knownCategories?: EquipmentServiceCategory[],
): Promise<EquipmentServiceWithContext[]> {
  if (listings.length === 0) return [];

  const supabase = await createClient();
  const listingIds = listings.map((listing) => listing.id);
  const ownerIds = Array.from(new Set(listings.map((listing) => listing.ownerId)));

  const categoryNameById = new Map<string, string>();
  if (knownCategories) {
    for (const category of knownCategories) categoryNameById.set(category.id, category.name);
  }
  const missingCategoryIds = Array.from(
    new Set(
      listings.map((listing) => listing.categoryId).filter((categoryId) => !categoryNameById.has(categoryId)),
    ),
  );

  const [imagesResult, missingCategoriesResult, ownerNameById] = await Promise.all([
    supabase
      .from("equipment_service_images")
      .select("listing_id, image_url, sort_order")
      .in("listing_id", listingIds)
      .order("sort_order", { ascending: true }),
    missingCategoryIds.length > 0
      ? supabase.from("equipment_service_categories").select("id, name").in("id", missingCategoryIds)
      : Promise.resolve({ data: [], error: null }),
    getOwnerDisplayNamesByIds(ownerIds),
  ]);
  if (imagesResult.error) throw imagesResult.error;
  if (missingCategoriesResult.error) throw missingCategoriesResult.error;

  const coverByListingId = new Map<string, string>();
  for (const row of imagesResult.data) {
    if (!coverByListingId.has(row.listing_id)) coverByListingId.set(row.listing_id, row.image_url);
  }
  for (const row of missingCategoriesResult.data) categoryNameById.set(row.id, row.name);

  return listings.map((listing) => ({
    ...listing,
    categoryName: categoryNameById.get(listing.categoryId) ?? "Other",
    coverImage: coverByListingId.get(listing.id) ?? null,
    ownerName: ownerNameById.get(listing.ownerId) ?? null,
  }));
}

export interface EquipmentServiceSearchFilters {
  listingType?: EquipmentServiceListingType;
  categoryId?: string;
  query?: string;
}

/** Escapes PostgREST's `ilike` wildcards — same reasoning as `escapeIlikeTerm` in `src/lib/products/queries.ts`. */
function escapeIlikeTerm(term: string): string {
  return term.replace(/[%_]/g, (char) => `\\${char}`);
}

/**
 * Published equipment/service listings matching `filters`, newest first,
 * with category/cover-image/owner-name context attached. The
 * marketplace's (`/equipment-services`) real data source — never mock
 * data.
 */
export async function searchPublishedEquipmentServices(
  filters: EquipmentServiceSearchFilters = {},
  knownCategories?: EquipmentServiceCategory[],
): Promise<EquipmentServiceWithContext[]> {
  const supabase = await createClient();
  let query = supabase.from("equipment_services").select().eq("status", "published");

  if (filters.listingType) query = query.eq("listing_type", filters.listingType);
  if (filters.categoryId) query = query.eq("category_id", filters.categoryId);
  if (filters.query) {
    const term = escapeIlikeTerm(filters.query);
    query = query.or(`title.ilike.%${term}%,description.ilike.%${term}%,brand.ilike.%${term}%`);
  }

  const { data, error } = await query.order("created_at", { ascending: false });
  if (error) throw error;

  return attachEquipmentServiceContext(data.map(mapListingRow), knownCategories);
}

/** Single-listing counterpart to `searchPublishedEquipmentServices` — same context attached, for the detail page. */
export async function getEquipmentServiceWithContext(
  id: string,
): Promise<EquipmentServiceWithContext | null> {
  const listing = await getEquipmentServiceById(id);
  if (!listing) return null;
  const [withContext] = await attachEquipmentServiceContext([listing]);
  return withContext ?? null;
}

/**
 * All listings owned by a user, any status — powers the "Equipment &
 * Services" section of `/my-listings`. Mirrors `getProductsByOwner`
 * exactly: `owner_id = ownerId` here is a convenience filter, not the
 * security boundary — the "Owners can read their own equipment/services"
 * RLS policy independently restricts every row this can ever return.
 */
export async function getEquipmentServicesByOwner(ownerId: string): Promise<EquipmentServiceWithContext[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("equipment_services")
    .select()
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: false });
  if (error) throw error;

  return attachEquipmentServiceContext(data.map(mapListingRow));
}

function toUpdateRow(input: EquipmentServiceUpdateInput): ListingUpdateRow {
  const row: ListingUpdateRow = {};
  if (input.categoryId !== undefined) row.category_id = input.categoryId;
  if (input.title !== undefined) row.title = input.title;
  if (input.description !== undefined) row.description = input.description;
  if (input.brand !== undefined) row.brand = input.brand;
  if (input.model !== undefined) row.model = input.model;
  if (input.year !== undefined) row.year = input.year;
  if (input.condition !== undefined) row.condition = input.condition;
  if (input.pricingType !== undefined) row.pricing_type = input.pricingType;
  if (input.priceAmount !== undefined) row.price_amount = input.priceAmount;
  if (input.unitLabel !== undefined) row.unit_label = input.unitLabel;
  if (input.locationNote !== undefined) row.location_note = input.locationNote;
  return row;
}

/**
 * Updates a listing the caller owns. Mirrors `updateProduct` exactly: RLS
 * (`owner_id = auth.uid()`) rejects this outright for anyone else's
 * listing, independent of whatever ownership check the calling action
 * already did. Never receives (and so never touches) `status`.
 */
export async function updateEquipmentService(
  id: string,
  input: EquipmentServiceUpdateInput,
): Promise<EquipmentServiceRecord> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("equipment_services")
    .update(toUpdateRow(input))
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return mapListingRow(data);
}

/** Soft-deletes a listing by setting status = 'archived' — mirrors `archiveProduct`. */
export async function archiveEquipmentService(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("equipment_services").update({ status: "archived" }).eq("id", id);
  if (error) throw error;
}

/** Restores an archived listing back to published — mirrors `restoreProduct`. */
export async function restoreEquipmentService(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("equipment_services").update({ status: "published" }).eq("id", id);
  if (error) throw error;
}

/** Removes one `equipment_service_images` row. RLS requires the caller to own the parent listing; does not touch Storage — see `equipmentServiceImagePathFromUrl`/`deleteEquipmentServiceImageObject` for that. */
export async function deleteEquipmentServiceImage(imageId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("equipment_service_images").delete().eq("id", imageId);
  if (error) throw error;
}

/** Sets one `equipment_service_images` row's `sort_order` directly — mirrors `updateProductImageSortOrder`, used to renumber surviving images contiguously after a removal. */
export async function updateEquipmentServiceImageSortOrder(
  imageId: string,
  sortOrder: number,
): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("equipment_service_images")
    .update({ sort_order: sortOrder })
    .eq("id", imageId);
  if (error) throw error;
}

const UNIQUE_VIOLATION = "23505";

/** Idempotent: saving an already-saved listing is a no-op (mirrors `saveProduct`). */
export async function saveEquipmentService(userId: string, listingId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("saved_equipment_services")
    .insert({ user_id: userId, listing_id: listingId });
  if (error && error.code !== UNIQUE_VIOLATION) throw error;
}

/** Idempotent: unsaving a listing that isn't saved is a no-op (mirrors `unsaveProduct`). */
export async function unsaveEquipmentService(userId: string, listingId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("saved_equipment_services")
    .delete()
    .eq("user_id", userId)
    .eq("listing_id", listingId);
  if (error) throw error;
}

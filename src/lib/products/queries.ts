import type {
  NewProductInput,
  ProductCategory,
  ProductImageRecord,
  ProductRecord,
} from "@/lib/products/types";
import { getPublicProfilesByIds } from "@/lib/profiles/queries";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";
import { getVendorProfilesByIds } from "@/lib/vendors/queries";

/**
 * Data-access layer for `public.products` / `public.product_images` /
 * `public.product_categories`. Follows the same convention as
 * `src/lib/listings/queries.ts`: plain, RLS-respecting functions that take
 * already-resolved ids as explicit parameters rather than calling
 * `getAuthUser()` themselves — identity resolution and orchestration live
 * one layer up, in `src/lib/products/actions.ts`. RLS (see
 * supabase/migrations/20260829000000_create_agri_products_foundation.sql)
 * is the actual authorization boundary; every export here is only ever as
 * safe as the policies on those tables.
 */

type ProductCategoryRow = Database["public"]["Tables"]["product_categories"]["Row"];
type ProductRow = Database["public"]["Tables"]["products"]["Row"];
type ProductImageRow = Database["public"]["Tables"]["product_images"]["Row"];
type ProductInsertRow = Database["public"]["Tables"]["products"]["Insert"];

function mapProductCategoryRow(row: ProductCategoryRow): ProductCategory {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    sortOrder: row.sort_order,
    isActive: row.is_active,
  };
}

function mapProductRow(row: ProductRow): ProductRecord {
  return {
    id: row.id,
    vendorId: row.vendor_id,
    categoryId: row.category_id,
    title: row.title,
    description: row.description,
    brand: row.brand,
    isOrganic: row.is_organic,
    price: row.price,
    priceUnit: row.price_unit,
    unitLabel: row.unit_label,
    quantityAvailable: row.quantity_available,
    state: row.state,
    district: row.district,
    village: row.village,
    locality: row.locality,
    latitude: row.latitude,
    longitude: row.longitude,
    status: row.status,
    availability: row.availability,
    featuredUntil: row.featured_until,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapProductImageRow(row: ProductImageRow): ProductImageRecord {
  return {
    id: row.id,
    productId: row.product_id,
    imageUrl: row.image_url,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
  };
}

/** Active launch categories, ordered for display — public reference data (RLS allows anon+authenticated SELECT, no auth required to read). */
export async function getActiveProductCategories(): Promise<ProductCategory[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("product_categories")
    .select()
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return data.map(mapProductCategoryRow);
}

/**
 * True only if `categoryId` names a real, currently-active category — the
 * server-side check `createProductAction` uses instead of trusting an
 * arbitrary client-submitted id. A single targeted lookup rather than
 * re-fetching the whole category list just to check membership.
 */
export async function isActiveProductCategory(categoryId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("product_categories")
    .select("id")
    .eq("id", categoryId)
    .eq("is_active", true)
    .maybeSingle();
  if (error) throw error;
  return data !== null;
}

function toInsertRow(input: NewProductInput): ProductInsertRow {
  return {
    ...(input.id ? { id: input.id } : {}),
    vendor_id: input.vendorId,
    category_id: input.categoryId,
    title: input.title,
    description: input.description,
    brand: input.brand,
    is_organic: input.isOrganic,
    price: input.price,
    price_unit: input.priceUnit,
    unit_label: input.unitLabel,
    quantity_available: input.quantityAvailable,
    state: input.state,
    district: input.district,
    village: input.village,
    locality: input.locality,
    latitude: input.latitude,
    longitude: input.longitude,
    status: input.status,
    availability: input.availability,
  };
}

/**
 * Creates a real product row. Runs entirely server-side so `vendor_id`
 * always comes from the authenticated session — never from a
 * client-submitted field — and RLS (`vendor_id = auth.uid()`, see the
 * migration) is the actual enforcement, not just this call. Mirrors
 * `createListing()` exactly, including accepting a pre-minted `id` so an
 * image's Storage path (which needs a product id before the row exists)
 * matches the row that ends up created.
 */
export async function createProduct(input: NewProductInput): Promise<ProductRecord> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("products").insert(toInsertRow(input)).select().single();
  if (error) throw error;
  return mapProductRow(data);
}

/** Mirrors `addListingImage()` exactly, for `product_images` instead of `listing_images`. */
export async function addProductImage(
  productId: string,
  imageUrl: string,
  sortOrder: number,
): Promise<ProductImageRecord> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("product_images")
    .insert({ product_id: productId, image_url: imageUrl, sort_order: sortOrder })
    .select()
    .single();
  if (error) throw error;
  return mapProductImageRow(data);
}

/**
 * True if `productId` already has a `product_images` row for this exact
 * `imageUrl`. `imageUrl` embeds a per-upload random UUID (see
 * `uploadProductImageFromBrowser`), so it's a safe, collision-free
 * dedupe key — used by `createProductAction`'s insert-retry to tell a
 * genuinely-failed insert apart from one that actually committed but
 * returned an ambiguous/network error, so a retry can never create a
 * second row for the same photo.
 */
export async function productImageExistsForUrl(productId: string, imageUrl: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("product_images")
    .select("id")
    .eq("product_id", productId)
    .eq("image_url", imageUrl)
    .maybeSingle();
  if (error) throw error;
  return data !== null;
}

/** A single product by id. RLS means a caller only ever gets it back if it's published, or they're the vendor. */
export async function getProductById(id: string): Promise<ProductRecord | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("products").select().eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? mapProductRow(data) : null;
}

/** All images for a product, ordered by `sort_order` — `images[0]` (if present) is the cover image. Mirrors `getListingImages`. */
export async function getProductImages(productId: string): Promise<ProductImageRecord[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("product_images")
    .select()
    .eq("product_id", productId)
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return data.map(mapProductImageRow);
}

/**
 * Display name for a batch of vendors — `vendor_profiles.business_name`
 * when the vendor has set one, falling back to their `profiles.display_name`
 * (the same generic identity every AgriLand user may have), and omitted
 * entirely (never fabricated) if neither exists. Exactly two queries
 * regardless of how many vendors, same batching reasoning as
 * `getUserConversations`.
 */
async function getVendorDisplayNamesByIds(vendorIds: string[]): Promise<Map<string, string>> {
  if (vendorIds.length === 0) return new Map();
  const [vendorProfiles, publicProfiles] = await Promise.all([
    getVendorProfilesByIds(vendorIds),
    getPublicProfilesByIds(vendorIds),
  ]);
  const result = new Map<string, string>();
  for (const id of vendorIds) {
    const name = vendorProfiles.get(id)?.businessName || publicProfiles.get(id)?.displayName;
    if (name) result.set(id, name);
  }
  return result;
}

/** Display context attached to a product for marketplace/detail rendering — never part of the base `ProductRecord` shape, since it's derived from other tables, not stored on `products` itself. */
export interface ProductWithContext extends ProductRecord {
  categoryName: string;
  /** `null` renders a placeholder instead of an `<Image>`. */
  coverImage: string | null;
  /** `null` if the vendor has set neither a business name nor a display name — callers must fall back to a generic label, never fabricate one. */
  vendorName: string | null;
}

/**
 * Attaches category name, cover image, and vendor display name to a batch
 * of products — at most three additional queries regardless of how many
 * products, never one request per card (same batching pattern as
 * `searchPublishedListings`/`getUserConversations`).
 *
 * `knownCategories`, when given, is used to resolve category names for
 * free — the caller (`/products`) already loaded the full active-category
 * list to render its own filter chips, so re-querying `product_categories`
 * for the same ids on every single product search would be a pure
 * duplicate round trip. Falls back to a lookup query when a product
 * references a category not present in that list (e.g. one deactivated
 * since), so nothing ever silently loses its category name.
 */
async function attachProductContext(
  products: ProductRecord[],
  knownCategories?: ProductCategory[],
): Promise<ProductWithContext[]> {
  if (products.length === 0) return [];

  const supabase = await createClient();
  const productIds = products.map((product) => product.id);
  const vendorIds = Array.from(new Set(products.map((product) => product.vendorId)));

  const categoryNameById = new Map<string, string>();
  if (knownCategories) {
    for (const category of knownCategories) categoryNameById.set(category.id, category.name);
  }
  const missingCategoryIds = Array.from(
    new Set(
      products
        .map((product) => product.categoryId)
        .filter((categoryId) => !categoryNameById.has(categoryId)),
    ),
  );

  const [imagesResult, missingCategoriesResult, vendorNameById] = await Promise.all([
    supabase
      .from("product_images")
      .select("product_id, image_url, sort_order")
      .in("product_id", productIds)
      .order("sort_order", { ascending: true }),
    missingCategoryIds.length > 0
      ? supabase.from("product_categories").select("id, name").in("id", missingCategoryIds)
      : Promise.resolve({ data: [], error: null }),
    getVendorDisplayNamesByIds(vendorIds),
  ]);
  if (imagesResult.error) throw imagesResult.error;
  if (missingCategoriesResult.error) throw missingCategoriesResult.error;

  const coverByProductId = new Map<string, string>();
  for (const row of imagesResult.data) {
    if (!coverByProductId.has(row.product_id)) coverByProductId.set(row.product_id, row.image_url);
  }
  for (const row of missingCategoriesResult.data) categoryNameById.set(row.id, row.name);

  return products.map((product) => ({
    ...product,
    categoryName: categoryNameById.get(product.categoryId) ?? "Other",
    coverImage: coverByProductId.get(product.id) ?? null,
    vendorName: vendorNameById.get(product.vendorId) ?? null,
  }));
}

export interface ProductSearchFilters {
  categoryId?: string;
  query?: string;
}

/** Escapes PostgREST's `ilike` wildcards — same reasoning as `escapeIlikeTerm` in `src/lib/listings/queries.ts`. */
function escapeIlikeTerm(term: string): string {
  return term.replace(/[%_]/g, (char) => `\\${char}`);
}

/**
 * Published products matching `filters`, newest first, with category/
 * cover-image/vendor-name context attached. The marketplace's (`/products`)
 * real data source — never mock data.
 */
export async function searchPublishedProducts(
  filters: ProductSearchFilters = {},
  /** Already-loaded active categories, if the caller has them — see `attachProductContext`'s own doc comment. */
  knownCategories?: ProductCategory[],
): Promise<ProductWithContext[]> {
  const supabase = await createClient();
  let query = supabase.from("products").select().eq("status", "published");

  if (filters.categoryId) query = query.eq("category_id", filters.categoryId);
  if (filters.query) {
    const term = escapeIlikeTerm(filters.query);
    query = query.or(`title.ilike.%${term}%,description.ilike.%${term}%,brand.ilike.%${term}%`);
  }

  const { data, error } = await query.order("created_at", { ascending: false });
  if (error) throw error;

  return attachProductContext(data.map(mapProductRow), knownCategories);
}

/** Single-product counterpart to `searchPublishedProducts` — same context attached, for the product detail page. */
export async function getProductWithContext(id: string): Promise<ProductWithContext | null> {
  const product = await getProductById(id);
  if (!product) return null;
  const [withContext] = await attachProductContext([product]);
  return withContext ?? null;
}

const UNIQUE_VIOLATION = "23505";

/** Idempotent: saving an already-saved product is a no-op (mirrors `saveListing`). */
export async function saveProduct(userId: string, productId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("saved_products")
    .insert({ user_id: userId, product_id: productId });
  if (error && error.code !== UNIQUE_VIOLATION) throw error;
}

/** Idempotent: unsaving a product that isn't saved is a no-op (mirrors `unsaveListing`). */
export async function unsaveProduct(userId: string, productId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("saved_products")
    .delete()
    .eq("user_id", userId)
    .eq("product_id", productId);
  if (error) throw error;
}

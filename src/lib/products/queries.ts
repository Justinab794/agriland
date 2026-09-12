import type {
  NewProductInput,
  ProductCategory,
  ProductImageRecord,
  ProductRecord,
} from "@/lib/products/types";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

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

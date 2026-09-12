// ---------------------------------------------------------------------------
// Database model — shape of the real `public.products` / `public.product_images`
// / `public.product_categories` Supabase tables (see
// supabase/migrations/20260829000000_create_agri_products_foundation.sql and
// docs/DATABASE.md). Same "camelCase mirror of the DB row" convention as
// `src/lib/listings/types.ts`'s `ListingRecord`.
// ---------------------------------------------------------------------------

export type ProductStatus = "draft" | "pending" | "published" | "rejected" | "archived";

/** Independent of `status` — see the migration's own comment: a product can be `published` and still `out_of_stock`/`made_to_order`/`seasonal`. */
export type ProductAvailability = "in_stock" | "out_of_stock" | "made_to_order" | "seasonal";

export type ProductPriceUnit = "per_unit" | "per_kg" | "per_quintal" | "per_litre" | "total";

export interface ProductCategory {
  id: string;
  slug: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
}

export interface ProductRecord {
  id: string;
  vendorId: string;
  categoryId: string;
  title: string;
  description: string;
  brand: string | null;
  /** true = organic, false = not organic, null = not specified. Never assume false from null. */
  isOrganic: boolean | null;
  price: number;
  priceUnit: ProductPriceUnit;
  /** Free-text packaging label a closed enum can't capture, e.g. "50kg bag". */
  unitLabel: string | null;
  quantityAvailable: number | null;
  state: string;
  district: string;
  village: string | null;
  locality: string | null;
  latitude: number | null;
  longitude: number | null;
  status: ProductStatus;
  availability: ProductAvailability;
  /** Monetization-readiness only (inert in this step) — see the migration. */
  featuredUntil: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductImageRecord {
  id: string;
  productId: string;
  imageUrl: string;
  sortOrder: number;
  createdAt: string;
}

/** Fields a vendor supplies when creating a product; the rest are server/DB-assigned — mirrors `NewListingInput`. */
export type NewProductInput = Omit<
  ProductRecord,
  "id" | "createdAt" | "updatedAt" | "status" | "featuredUntil"
> & {
  /** Client-generated id — see `NewListingInput`'s own comment for why (a Storage path needs a product id before the row exists). */
  id?: string;
  status?: ProductStatus;
};

/** One already-uploaded Storage object, passed from the browser to `createProductAction` — never a raw `File`. */
export interface UploadedProductImageInput {
  path: string;
  url: string;
}

/**
 * Fields an owner can change via `updateProductAction` — mirrors
 * `ListingUpdateInput`'s shape/reasoning exactly. Deliberately excludes
 * `state`/`district`/`village`/`locality`/`latitude`/`longitude`: this
 * marketplace never collects product location (see `createProductAction`'s
 * own comment on `LOCATION_NOT_SPECIFIED`), so an edit must never be able
 * to touch those columns either. Also excludes `status` — lifecycle
 * changes (archive/restore) go through their own dedicated actions, never
 * this general-purpose field update, same reasoning as `ListingUpdateInput`
 * excluding it.
 */
export type ProductUpdateInput = Partial<
  Pick<
    ProductRecord,
    | "categoryId"
    | "title"
    | "description"
    | "brand"
    | "isOrganic"
    | "price"
    | "priceUnit"
    | "unitLabel"
    | "quantityAvailable"
    | "availability"
  >
>;

// ---------------------------------------------------------------------------
// Database model — shape of the real `public.equipment_services` /
// `public.equipment_service_images` / `public.equipment_service_categories`
// Supabase tables (see
// supabase/migrations/20260912000000_create_equipment_services_foundation.sql).
// Same "camelCase mirror of the DB row" convention as
// `src/lib/products/types.ts`'s `ProductRecord`.
// ---------------------------------------------------------------------------

export type EquipmentServiceListingType = "equipment" | "service";

export type EquipmentServiceStatus = "draft" | "pending" | "published" | "rejected" | "archived";

export type EquipmentCondition = "new" | "used" | "refurbished";

/**
 * How `priceAmount` (if any) should be read — a materially different model
 * from `products.priceUnit` (which always assumes one numeric price):
 * `fixed`/`per_*` carry a real amount, `negotiable`/`contact_for_price`
 * never do (see the migration's own CHECK constraint enforcing this).
 */
export type PricingType =
  | "fixed"
  | "per_hour"
  | "per_day"
  | "per_acre"
  | "per_trip"
  | "per_unit"
  | "negotiable"
  | "contact_for_price";

export interface EquipmentServiceCategory {
  id: string;
  /** A category belongs to exactly one of the two disjoint trees — never shared between Equipment and Services. */
  listingType: EquipmentServiceListingType;
  slug: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
}

export interface EquipmentServiceRecord {
  id: string;
  ownerId: string;
  categoryId: string;
  listingType: EquipmentServiceListingType;
  title: string;
  description: string;
  /** Equipment-only optional metadata — always `null` for a service listing. */
  brand: string | null;
  model: string | null;
  year: number | null;
  condition: EquipmentCondition | null;
  pricingType: PricingType;
  /** `null` only ever valid when `pricingType` is `negotiable`/`contact_for_price` — see the DB CHECK constraint. */
  priceAmount: number | null;
  /** Free-text packaging/rate label a closed enum can't capture, e.g. "per 8hr shift". */
  unitLabel: string | null;
  /** Coverage/location as free text (e.g. "Serves Mandya & Mysuru taluks") — deliberately not state/district/lat-long, see the migration's own comment. */
  locationNote: string | null;
  status: EquipmentServiceStatus;
  /** Monetization-readiness only (inert in this step) — mirrors `products.featuredUntil`. */
  featuredUntil: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EquipmentServiceImageRecord {
  id: string;
  listingId: string;
  imageUrl: string;
  sortOrder: number;
  createdAt: string;
}

/** Fields an owner supplies when creating a listing; the rest are server/DB-assigned — mirrors `NewProductInput`. */
export type NewEquipmentServiceInput = Omit<
  EquipmentServiceRecord,
  "id" | "createdAt" | "updatedAt" | "status" | "featuredUntil"
> & {
  /** Client-generated id — see `NewProductInput`'s own comment for why (a Storage path needs a listing id before the row exists). */
  id?: string;
  status?: EquipmentServiceStatus;
};

/** One already-uploaded Storage object, passed from the browser to `createEquipmentServiceAction` — never a raw `File`. */
export interface UploadedEquipmentServiceImageInput {
  path: string;
  url: string;
}

/**
 * Fields an owner can change via `updateEquipmentServiceAction` — mirrors
 * `ProductUpdateInput`'s shape/reasoning exactly. Excludes `status`
 * (lifecycle changes go through their own dedicated archive/restore
 * actions).
 */
export type EquipmentServiceUpdateInput = Partial<
  Pick<
    EquipmentServiceRecord,
    | "categoryId"
    | "title"
    | "description"
    | "brand"
    | "model"
    | "year"
    | "condition"
    | "pricingType"
    | "priceAmount"
    | "unitLabel"
    | "locationNote"
  >
>;

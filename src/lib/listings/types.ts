export type DealType = "sale" | "rent" | "lease";

export type LandType = "agricultural" | "farmland" | "plantation" | "orchard";

export interface ListingLocation {
  state: string;
  district: string;
  village?: string;
}

export interface ListingOwner {
  name: string;
  /** Demo data only — not a real phone number. */
  phone: string;
}

export interface ListingFeatures {
  waterAvailability: boolean;
  roadAccess: boolean;
  electricity: boolean;
}

export interface Listing {
  id: string;
  slug: string;
  title: string;
  dealType: DealType;
  landType: LandType;
  location: ListingLocation;
  sizeAcres: number;
  /** Total price in INR for sale; per-year rate for rent/lease. */
  price: number;
  description: string;
  features: ListingFeatures;
  images: string[];
  postedAt: string;
  owner: ListingOwner;
}

export interface ListingFilters {
  dealType?: DealType;
  landType?: LandType;
  state?: string;
  district?: string;
  minSizeAcres?: number;
  maxSizeAcres?: number;
  minPrice?: number;
  maxPrice?: number;
  waterAvailability?: boolean;
  roadAccess?: boolean;
  electricity?: boolean;
  query?: string;
}

export type SortOption = "relevance" | "newest" | "price-asc" | "price-desc";

// ---------------------------------------------------------------------------
// Database model (Phase 2A)
//
// Shape of the real `public.listings` / `public.listing_images` Supabase
// tables (see supabase/migrations/ and docs/DATABASE.md). Deliberately kept
// separate from `Listing` above, which is what the marketplace UI renders
// today (backed by mock data) — the two are not the same shape (no `slug`,
// `features`, or embedded `owner`/`images` here). `src/lib/listings/queries.ts`
// is the intended boundary that will map one to the other when the UI
// switches over; nothing in this section is wired into the UI yet.
// ---------------------------------------------------------------------------

export type ListingStatus = "draft" | "pending" | "published" | "rejected" | "archived";

export type PriceUnit = "total" | "per_year" | "per_month" | "per_acre";

export interface ListingRecord {
  id: string;
  ownerId: string;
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
  latitude: number | null;
  longitude: number | null;
  status: ListingStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ListingImageRecord {
  id: string;
  listingId: string;
  imageUrl: string;
  sortOrder: number;
  createdAt: string;
}

/** Fields an owner supplies when creating a listing; the rest are server/DB-assigned. */
export type NewListingInput = Omit<
  ListingRecord,
  "id" | "createdAt" | "updatedAt" | "status"
> & {
  /**
   * Optional client-generated id. Direct-to-Storage image uploads (see
   * `src/components/listings/list-your-land-form.tsx`) need a listing id
   * to build each image's path *before* the listing row exists, so the
   * client mints one with `generateUUID()` (see `src/lib/uuid.ts`) and the server inserts
   * the row with that exact id instead of relying on the column's own
   * `gen_random_uuid()` default. Falls back to that default when omitted.
   */
  id?: string;
  status?: ListingStatus;
};

/** One already-uploaded Storage object, passed from the browser to `createListingAction` — never a raw `File`. */
export interface UploadedListingImageInput {
  path: string;
  url: string;
}

/** Partial update to an existing listing; ownership and identity fields are not editable this way. */
export type ListingUpdateInput = Partial<
  Omit<ListingRecord, "id" | "ownerId" | "createdAt" | "updatedAt">
>;

// ---------------------------------------------------------------------------
// Enquiries (Phase 2E)
//
// A buyer/renter expressing interest in a listing — a lead record, not a
// chat system. Shape of a row in `public.enquiries` (see
// supabase/migrations/20260823010000_create_enquiries.sql).
// ---------------------------------------------------------------------------

export type EnquiryStatus = "new" | "read" | "closed";

export interface Enquiry {
  id: string;
  listingId: string;
  senderId: string;
  /** Provided by the sender for this enquiry — never read from auth.users. */
  senderName: string;
  /** Phone or email, provided by the sender for this enquiry. */
  senderContact: string;
  message: string;
  status: EnquiryStatus;
  createdAt: string;
}

export interface NewEnquiryInput {
  listingId: string;
  senderId: string;
  senderName: string;
  senderContact: string;
  message: string;
}

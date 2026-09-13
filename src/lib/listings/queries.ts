import { MOCK_LISTINGS } from "@/lib/listings/mock-data";
import type {
  Enquiry,
  EnquiryStatus,
  Listing,
  ListingFilters,
  ListingImageRecord,
  ListingRecord,
  ListingUpdateInput,
  NewEnquiryInput,
  NewListingInput,
  SortOption,
} from "@/lib/listings/types";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Data-access layer for listings. Every export here is `async` and returns
 * exactly what a Supabase `select()` call would, even though today it just
 * reads `MOCK_LISTINGS` in memory. When the `listings` table exists (see
 * docs/DATABASE.md), only this file's internals should need to change —
 * callers (pages, components) already treat this as a real data source.
 */

export async function getAllListings(): Promise<Listing[]> {
  return MOCK_LISTINGS;
}

export async function getListingBySlug(slug: string): Promise<Listing | undefined> {
  return MOCK_LISTINGS.find((listing) => listing.slug === slug);
}

export async function getRelatedListings(
  listing: Listing,
  limit = 3,
): Promise<Listing[]> {
  return MOCK_LISTINGS.filter(
    (candidate) =>
      candidate.id !== listing.id &&
      candidate.location.state === listing.location.state,
  ).slice(0, limit);
}

function matchesFilters(listing: Listing, filters: ListingFilters): boolean {
  if (filters.dealType && listing.dealType !== filters.dealType) return false;
  if (filters.landType && listing.landType !== filters.landType) return false;
  if (filters.state && listing.location.state !== filters.state) return false;
  if (filters.district && listing.location.district !== filters.district) {
    return false;
  }
  if (filters.minSizeAcres !== undefined && listing.sizeAcres < filters.minSizeAcres) {
    return false;
  }
  if (filters.maxSizeAcres !== undefined && listing.sizeAcres > filters.maxSizeAcres) {
    return false;
  }
  if (filters.minPrice !== undefined && listing.price < filters.minPrice) {
    return false;
  }
  if (filters.maxPrice !== undefined && listing.price > filters.maxPrice) {
    return false;
  }
  if (filters.waterAvailability && !listing.features.waterAvailability) {
    return false;
  }
  if (filters.roadAccess && !listing.features.roadAccess) {
    return false;
  }
  if (filters.electricity && !listing.features.electricity) {
    return false;
  }
  if (filters.query) {
    const haystack =
      `${listing.title} ${listing.location.district} ${listing.location.state} ${listing.location.village ?? ""} ${listing.description}`.toLowerCase();
    if (!haystack.includes(filters.query.toLowerCase())) return false;
  }
  return true;
}

function sortListings(listings: Listing[], sort: SortOption): Listing[] {
  const sorted = [...listings];
  switch (sort) {
    case "newest":
      return sorted.sort((a, b) => b.postedAt.localeCompare(a.postedAt));
    case "price-asc":
      return sorted.sort((a, b) => a.price - b.price);
    case "price-desc":
      return sorted.sort((a, b) => b.price - a.price);
    case "relevance":
    default:
      return sorted;
  }
}

export async function searchListings(
  filters: ListingFilters = {},
  sort: SortOption = "relevance",
): Promise<Listing[]> {
  const filtered = MOCK_LISTINGS.filter((listing) => matchesFilters(listing, filters));
  return sortListings(filtered, sort);
}

export async function getAvailableDistricts(state?: string): Promise<string[]> {
  const scoped = state
    ? MOCK_LISTINGS.filter((listing) => listing.location.state === state)
    : MOCK_LISTINGS;
  return Array.from(new Set(scoped.map((listing) => listing.location.district))).sort();
}

export async function getSizeBounds(): Promise<{ min: number; max: number }> {
  const sizes = MOCK_LISTINGS.map((listing) => listing.sizeAcres);
  return { min: Math.min(...sizes), max: Math.max(...sizes) };
}

export async function getPriceBounds(): Promise<{ min: number; max: number }> {
  const prices = MOCK_LISTINGS.map((listing) => listing.price);
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

// ---------------------------------------------------------------------------
// Real Supabase-backed data-access layer (Phase 2A / 2B / 2C)
//
// Everything below reads/writes the real `public.listings` /
// `public.listing_images` tables (see supabase/migrations/ and
// docs/DATABASE.md). As of Phase 2C, `searchPublishedListings()` is the
// homepage's and `/listings`' actual marketplace data source — the
// MOCK_LISTINGS-backed functions above remain only for `/listings/[slug]`
// (the original mock-only detail page and its "related listings" section)
// and `/saved` (bookmarks are still mock-listing-only for now). RLS (not
// application code) is the actual authorization boundary — see the
// migration for policies.
// ---------------------------------------------------------------------------

type ListingRow = Database["public"]["Tables"]["listings"]["Row"];
type ListingImageRow = Database["public"]["Tables"]["listing_images"]["Row"];
type ListingInsertRow = Database["public"]["Tables"]["listings"]["Insert"];
type ListingUpdateRow = Database["public"]["Tables"]["listings"]["Update"];

function mapListingRow(row: ListingRow): ListingRecord {
  return {
    id: row.id,
    ownerId: row.owner_id,
    title: row.title,
    description: row.description,
    dealType: row.deal_type,
    landType: row.land_type,
    state: row.state,
    district: row.district,
    village: row.village,
    locality: row.locality,
    acreage: row.acreage,
    price: row.price,
    priceUnit: row.price_unit,
    latitude: row.latitude,
    longitude: row.longitude,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    cropType: row.crop_type,
    waterSource: row.water_source,
    electricityAvailable: row.electricity_available,
    roadAccess: row.road_access,
    terrain: row.terrain,
    hasStructures: row.has_structures,
    structuresNote: row.structures_note,
    documentStatus: row.document_status,
  };
}

function mapListingImageRow(row: ListingImageRow): ListingImageRecord {
  return {
    id: row.id,
    listingId: row.listing_id,
    imageUrl: row.image_url,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
  };
}

function toInsertRow(input: NewListingInput): ListingInsertRow {
  return {
    ...(input.id ? { id: input.id } : {}),
    owner_id: input.ownerId,
    title: input.title,
    description: input.description,
    deal_type: input.dealType,
    land_type: input.landType,
    state: input.state,
    district: input.district,
    village: input.village,
    locality: input.locality,
    acreage: input.acreage,
    price: input.price,
    price_unit: input.priceUnit,
    latitude: input.latitude,
    longitude: input.longitude,
    status: input.status,
    crop_type: input.cropType,
    water_source: input.waterSource,
    electricity_available: input.electricityAvailable,
    road_access: input.roadAccess,
    terrain: input.terrain,
    has_structures: input.hasStructures,
    structures_note: input.structuresNote,
    document_status: input.documentStatus,
  };
}

function toUpdateRow(input: ListingUpdateInput): ListingUpdateRow {
  const row: ListingUpdateRow = {};
  if (input.title !== undefined) row.title = input.title;
  if (input.description !== undefined) row.description = input.description;
  if (input.dealType !== undefined) row.deal_type = input.dealType;
  if (input.landType !== undefined) row.land_type = input.landType;
  if (input.state !== undefined) row.state = input.state;
  if (input.district !== undefined) row.district = input.district;
  if (input.village !== undefined) row.village = input.village;
  if (input.locality !== undefined) row.locality = input.locality;
  if (input.acreage !== undefined) row.acreage = input.acreage;
  if (input.price !== undefined) row.price = input.price;
  if (input.priceUnit !== undefined) row.price_unit = input.priceUnit;
  if (input.latitude !== undefined) row.latitude = input.latitude;
  if (input.longitude !== undefined) row.longitude = input.longitude;
  if (input.status !== undefined) row.status = input.status;
  if (input.cropType !== undefined) row.crop_type = input.cropType;
  if (input.waterSource !== undefined) row.water_source = input.waterSource;
  if (input.electricityAvailable !== undefined) row.electricity_available = input.electricityAvailable;
  if (input.roadAccess !== undefined) row.road_access = input.roadAccess;
  if (input.terrain !== undefined) row.terrain = input.terrain;
  if (input.hasStructures !== undefined) row.has_structures = input.hasStructures;
  if (input.structuresNote !== undefined) row.structures_note = input.structuresNote;
  if (input.documentStatus !== undefined) row.document_status = input.documentStatus;
  return row;
}

/** Publicly visible listings, newest first, without their images. See `searchPublishedListings` for the version the homepage/`/listings` actually use. */
export async function getPublishedListings(): Promise<ListingRecord[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("listings")
    .select()
    .eq("status", "published")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data.map(mapListingRow);
}

export interface ListingRecordWithImages extends ListingRecord {
  /** Sorted by `sort_order` ascending — `images[0]` (if present) is the cover image. */
  images: ListingImageRecord[];
}

/**
 * The homepage's and `/listings`' real marketplace data source (Phase 2C):
 * published listings matching `filters`, sorted by `sort`, each with its
 * images attached. Exactly two Supabase queries regardless of how many
 * listings match (listings, then their images in one `in()` query) — never
 * one request per card.
 *
 * `filters.waterAvailability` / `roadAccess` / `electricity` have no effect:
 * the real `listings` table has no amenity columns yet (see
 * docs/DATABASE.md) — there's nothing to filter on until that schema work
 * happens, so they're silently ignored rather than (incorrectly) excluding
 * every real listing.
 */

/**
 * Escapes a user-entered search term for safe embedding inside a raw
 * PostgREST `.or()` filter string (used by `getListingSuggestions` and
 * `searchPublishedListings` below). Two independent escaping layers,
 * applied in this order (innermost first) — every call site must also
 * wrap the *result* in double quotes (see `"%${escaped}%"` below); this
 * function only escapes the value, it doesn't add the quotes itself:
 *
 *  1. ILIKE pattern escaping — a literal "\", "%", or "_" in the term
 *     must not be treated as Postgres's own LIKE/ILIKE escape character
 *     or wildcards, so each becomes "\\", "\%", "\_" respectively.
 *  2. PostgREST reserved-character escaping — postgrest-js's own
 *     `.or()` docs warn its argument is "used as-is" with no built-in
 *     sanitization. Its filter mini-language treats "," as a condition
 *     separator and "()" (also "." and ":") as syntax, so a value
 *     containing them must be wrapped in double quotes to be treated as
 *     one literal string — and *inside* those quotes, a literal `"`
 *     becomes `\"` and a literal `\` becomes `\\` (PostgREST's own
 *     documented reserved-character escaping). This step runs after
 *     step 1 so the backslashes ILIKE-escaping just introduced are
 *     themselves correctly re-escaped for this outer quoted context —
 *     e.g. a literal "%" round-trips as `\%` → `\\%` → (PostgREST
 *     unescapes the quoted value) → `\%` → (ILIKE unescapes its pattern)
 *     → literal "%", with no step able to reinterpret the other's
 *     escape sequences.
 *
 * Wrapping every value in quotes unconditionally (not just when it
 * contains a reserved character) is deliberate: it's simpler and safer
 * than conditionally deciding when quoting is needed, and quoting an
 * already-plain value changes nothing about what it matches.
 */
function escapeIlikeTerm(term: string): string {
  const likeEscaped = term.replace(/[\\%_]/g, (char) => `\\${char}`);
  return likeEscaped.replace(/[\\"]/g, (char) => `\\${char}`);
}

export interface ListingSuggestionRow {
  id: string;
  title: string;
  cropType: string | null;
  village: string | null;
  locality: string | null;
  district: string;
  state: string;
}

/**
 * A small, bounded query backing the search bar's autocomplete dropdown
 * (Phase 3H-C) — deliberately not `searchPublishedListings()`: that also
 * joins images (a second query) and returns full `ListingRecord`s, both
 * unnecessary for a suggestion row that only ever shows a place/crop/title
 * and links to a search. One query, capped at `limit`, published listings
 * only (same public scope every other marketplace read already uses).
 */
export async function getListingSuggestions(
  term: string,
  limit = 8,
): Promise<ListingSuggestionRow[]> {
  const supabase = await createClient();
  const escaped = escapeIlikeTerm(term);
  const { data, error } = await supabase
    .from("listings")
    .select("id, title, crop_type, village, locality, district, state")
    .eq("status", "published")
    .or(
      `title.ilike."%${escaped}%",crop_type.ilike."%${escaped}%",village.ilike."%${escaped}%",locality.ilike."%${escaped}%"`,
    )
    .limit(limit);
  if (error) throw error;

  return data.map((row) => ({
    id: row.id,
    title: row.title,
    cropType: row.crop_type,
    village: row.village,
    locality: row.locality,
    district: row.district,
    state: row.state,
  }));
}

export async function searchPublishedListings(
  filters: ListingFilters = {},
  sort: SortOption = "newest",
  /** Optional cap on the listings query (not the images query, which is
   *  always scoped to exactly the returned listings either way). Omitted
   *  by every existing caller today — `/listings` and the homepage still
   *  get the full unbounded result set, unchanged. Added for
   *  `SimilarProperties` (Phase 3G), which only ever needs a small pool to
   *  rank client-side, not every published listing. */
  limit?: number,
): Promise<ListingRecordWithImages[]> {
  const supabase = await createClient();
  let query = supabase.from("listings").select().eq("status", "published");

  if (filters.dealType) query = query.eq("deal_type", filters.dealType);
  if (filters.landType) query = query.eq("land_type", filters.landType);
  if (filters.state) query = query.eq("state", filters.state);
  if (filters.district) query = query.eq("district", filters.district);
  if (filters.minSizeAcres !== undefined) query = query.gte("acreage", filters.minSizeAcres);
  if (filters.maxSizeAcres !== undefined) query = query.lte("acreage", filters.maxSizeAcres);
  if (filters.minPrice !== undefined) query = query.gte("price", filters.minPrice);
  if (filters.maxPrice !== undefined) query = query.lte("price", filters.maxPrice);
  if (filters.query) {
    const term = escapeIlikeTerm(filters.query);
    query = query.or(
      `title.ilike."%${term}%",description.ilike."%${term}%",state.ilike."%${term}%",district.ilike."%${term}%"`,
    );
  }

  switch (sort) {
    case "price-asc":
      query = query.order("price", { ascending: true });
      break;
    case "price-desc":
      query = query.order("price", { ascending: false });
      break;
    // "relevance" has no real scoring signal yet for real listings — newest
    // first is the most useful default until one exists.
    case "newest":
    case "relevance":
    default:
      query = query.order("created_at", { ascending: false });
      break;
  }

  if (limit !== undefined) query = query.limit(limit);

  const { data: listingRows, error } = await query;
  if (error) throw error;
  if (listingRows.length === 0) return [];

  const listingIds = listingRows.map((row) => row.id);
  const { data: imageRows, error: imagesError } = await supabase
    .from("listing_images")
    .select()
    .in("listing_id", listingIds)
    .order("sort_order", { ascending: true });
  if (imagesError) throw imagesError;

  const imagesByListingId = new Map<string, ListingImageRecord[]>();
  for (const row of imageRows) {
    const image = mapListingImageRow(row);
    const existing = imagesByListingId.get(image.listingId);
    if (existing) {
      existing.push(image);
    } else {
      imagesByListingId.set(image.listingId, [image]);
    }
  }

  return listingRows.map((row) => {
    const listing = mapListingRow(row);
    return { ...listing, images: imagesByListingId.get(listing.id) ?? [] };
  });
}

/** A single listing by id. RLS means a signed-out caller only ever gets it back if it's published. */
export async function getListingById(id: string): Promise<ListingRecord | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("listings").select().eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? mapListingRow(data) : null;
}

/**
 * All listings owned by a user, any status — powers `/my-listings` (Phase
 * 4A). Images are attached via the same batched second-query pattern
 * `searchPublishedListings`/`getSavedListingsForUser` already use (listings,
 * then their images in one `in()` query) — never one request per card, and
 * this remains true no matter how many listings an owner has. `owner_id =
 * ownerId` here is a convenience filter, not the security boundary: the
 * existing "Owners can read their own listings" RLS policy independently
 * restricts every row this query can ever see to the caller's own, exactly
 * like every other read in this file.
 */
export async function getListingsByOwner(ownerId: string): Promise<ListingRecordWithImages[]> {
  const supabase = await createClient();
  const { data: listingRows, error } = await supabase
    .from("listings")
    .select()
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  if (listingRows.length === 0) return [];

  const listingIds = listingRows.map((row) => row.id);
  const { data: imageRows, error: imagesError } = await supabase
    .from("listing_images")
    .select()
    .in("listing_id", listingIds)
    .order("sort_order", { ascending: true });
  if (imagesError) throw imagesError;

  const imagesByListingId = new Map<string, ListingImageRecord[]>();
  for (const row of imageRows) {
    const image = mapListingImageRow(row);
    const existing = imagesByListingId.get(image.listingId);
    if (existing) {
      existing.push(image);
    } else {
      imagesByListingId.set(image.listingId, [image]);
    }
  }

  return listingRows.map((row) => {
    const listing = mapListingRow(row);
    return { ...listing, images: imagesByListingId.get(listing.id) ?? [] };
  });
}

/** Images for a listing, in display order. */
export async function getListingImages(listingId: string): Promise<ListingImageRecord[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("listing_images")
    .select()
    .eq("listing_id", listingId)
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return data.map(mapListingImageRow);
}

/** Attaches an already-uploaded image (see src/lib/supabase/storage.ts) to a listing. RLS requires the caller to own the parent listing. */
export async function addListingImage(
  listingId: string,
  imageUrl: string,
  sortOrder: number,
): Promise<ListingImageRecord> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("listing_images")
    .insert({ listing_id: listingId, image_url: imageUrl, sort_order: sortOrder })
    .select()
    .single();
  if (error) throw error;
  return mapListingImageRow(data);
}

/** Removes one listing image row (Phase 4B — Edit Listing). RLS requires the caller to own the parent listing; does not touch Storage — see `deleteListingImageObject`/`listingImagePathFromUrl` for that. */
export async function deleteListingImage(imageId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("listing_images").delete().eq("id", imageId);
  if (error) throw error;
}

/** Creates a listing. `input.ownerId` must match the caller's `auth.uid()` — RLS rejects it otherwise. `input.id`, if given, is used as-is instead of the column's `gen_random_uuid()` default (see `NewListingInput`). */
export async function createListing(input: NewListingInput): Promise<ListingRecord> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("listings")
    .insert(toInsertRow(input))
    .select()
    .single();
  if (error) throw error;
  return mapListingRow(data);
}

/** Updates a listing. RLS rejects this unless the caller owns the listing. */
export async function updateListing(
  id: string,
  input: ListingUpdateInput,
): Promise<ListingRecord> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("listings")
    .update(toUpdateRow(input))
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return mapListingRow(data);
}

/** Soft-deletes a listing by setting status = 'archived', preferred over a hard delete. */
export async function archiveListing(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("listings").update({ status: "archived" }).eq("id", id);
  if (error) throw error;
}

/** Restores an archived listing back to published (Phase 4C) — symmetric with archiveListing. */
export async function restoreListing(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("listings").update({ status: "published" }).eq("id", id);
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Saved listings (Phase 2D)
//
// Reads/writes `public.saved_listings` (see
// supabase/migrations/20260822000000_create_saved_listings.sql). Only
// covers real listings — mock-listing bookmarking (still used by the legacy
// `/listings/[slug]` route) stays on the existing localStorage store; see
// src/lib/listings/bookmarks-store.tsx.
// ---------------------------------------------------------------------------

const UNIQUE_VIOLATION = "23505";

/** The ids of every real listing a user has saved — one query, for grids/cards to derive bookmark state from without an N+1 pattern. */
export async function getSavedListingIds(userId: string): Promise<string[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("saved_listings")
    .select("listing_id")
    .eq("user_id", userId);
  if (error) throw error;
  return data.map((row) => row.listing_id);
}

/** Idempotent: saving an already-saved listing is a no-op, not an error (the unique constraint is the actual guard against duplicates). */
export async function saveListing(userId: string, listingId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("saved_listings")
    .insert({ user_id: userId, listing_id: listingId });
  if (error && error.code !== UNIQUE_VIOLATION) throw error;
}

/** Idempotent: unsaving a listing that isn't saved is a no-op. */
export async function unsaveListing(userId: string, listingId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("saved_listings")
    .delete()
    .eq("user_id", userId)
    .eq("listing_id", listingId);
  if (error) throw error;
}

/**
 * A user's saved *and currently published* real listings, with images —
 * for `/saved`. A listing the owner later archived/unpublished silently
 * drops out of this list rather than appearing as if it were still an
 * active marketplace listing (see docs/DATABASE.md). Ordered by most
 * recently saved first. Three queries total (saved ids, listings, images),
 * regardless of how many are saved — never one request per card.
 */
export async function getSavedListingsForUser(userId: string): Promise<ListingRecordWithImages[]> {
  const supabase = await createClient();

  const { data: savedRows, error: savedError } = await supabase
    .from("saved_listings")
    .select("listing_id")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (savedError) throw savedError;
  if (savedRows.length === 0) return [];

  const orderedIds = savedRows.map((row) => row.listing_id);
  const { data: listingRows, error: listingsError } = await supabase
    .from("listings")
    .select()
    .in("id", orderedIds)
    .eq("status", "published");
  if (listingsError) throw listingsError;
  if (listingRows.length === 0) return [];

  const listingRowById = new Map(listingRows.map((row) => [row.id, row]));
  const orderedListingRows = orderedIds
    .map((id) => listingRowById.get(id))
    .filter((row): row is ListingRow => row !== undefined);

  const { data: imageRows, error: imagesError } = await supabase
    .from("listing_images")
    .select()
    .in(
      "listing_id",
      orderedListingRows.map((row) => row.id),
    )
    .order("sort_order", { ascending: true });
  if (imagesError) throw imagesError;

  const imagesByListingId = new Map<string, ListingImageRecord[]>();
  for (const row of imageRows) {
    const image = mapListingImageRow(row);
    const existing = imagesByListingId.get(image.listingId);
    if (existing) {
      existing.push(image);
    } else {
      imagesByListingId.set(image.listingId, [image]);
    }
  }

  return orderedListingRows.map((row) => {
    const listing = mapListingRow(row);
    return { ...listing, images: imagesByListingId.get(listing.id) ?? [] };
  });
}

// ---------------------------------------------------------------------------
// Enquiries (Phase 2E)
//
// Reads/writes `public.enquiries` (see
// supabase/migrations/20260823010000_create_enquiries.sql). A lead/contact
// record, not a chat system — no thread/reply model exists or is planned.
// ---------------------------------------------------------------------------

type EnquiryRow = Database["public"]["Tables"]["enquiries"]["Row"];

function mapEnquiryRow(row: EnquiryRow): Enquiry {
  return {
    id: row.id,
    listingId: row.listing_id,
    senderId: row.sender_id,
    senderName: row.sender_name,
    senderContact: row.sender_contact,
    message: row.message,
    status: row.status,
    createdAt: row.created_at,
  };
}

/** Creates an enquiry. RLS requires `senderId = auth.uid()` and the listing to be published. */
export async function createEnquiry(input: NewEnquiryInput): Promise<Enquiry> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("enquiries")
    .insert({
      listing_id: input.listingId,
      sender_id: input.senderId,
      sender_name: input.senderName,
      sender_contact: input.senderContact,
      message: input.message,
    })
    .select()
    .single();
  if (error) throw error;
  return mapEnquiryRow(data);
}

/** A single enquiry by id. RLS means a caller only ever gets it back if they're the sender or the listing's owner. */
export async function getEnquiryById(enquiryId: string): Promise<Enquiry | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("enquiries")
    .select()
    .eq("id", enquiryId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapEnquiryRow(data) : null;
}

export interface EnquiryWithListingTitle extends Enquiry {
  listingTitle: string;
}

/**
 * Every enquiry received across a user's own listings, newest first, with
 * each listing's title attached. Two queries total (the owner's listing
 * ids/titles, then enquiries `in (...)` those ids) — never one request per
 * listing.
 */
export async function getEnquiriesForOwner(ownerId: string): Promise<EnquiryWithListingTitle[]> {
  const supabase = await createClient();

  const { data: listingRows, error: listingsError } = await supabase
    .from("listings")
    .select("id, title")
    .eq("owner_id", ownerId);
  if (listingsError) throw listingsError;
  if (listingRows.length === 0) return [];

  const titleByListingId = new Map(listingRows.map((row) => [row.id, row.title]));
  const { data: enquiryRows, error: enquiriesError } = await supabase
    .from("enquiries")
    .select()
    .in(
      "listing_id",
      listingRows.map((row) => row.id),
    )
    .order("created_at", { ascending: false });
  if (enquiriesError) throw enquiriesError;

  return enquiryRows.map((row) => ({
    ...mapEnquiryRow(row),
    listingTitle: titleByListingId.get(row.listing_id) ?? "Listing",
  }));
}

/** Marks an enquiry read/closed. RLS requires the caller to own the enquiry's listing. */
export async function updateEnquiryStatus(
  enquiryId: string,
  status: EnquiryStatus,
): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("enquiries").update({ status }).eq("id", enquiryId);
  if (error) throw error;
}

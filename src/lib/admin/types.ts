import type { EquipmentServiceStatus } from "@/lib/equipment-services/types";
import type { ListingStatus } from "@/lib/listings/types";
import type { ProductStatus } from "@/lib/products/types";
import type { Report } from "@/lib/reports/types";

/**
 * A report with enough target/reporter context for an admin to review it,
 * without exposing private `auth.users` data (no email, no phone — see
 * `src/lib/admin/queries.ts`). Display names come only from
 * `public.profiles`, which never stores private auth fields in the first
 * place.
 */
export interface ReportWithTarget extends Report {
  /** Populated for `targetType: "listing"`. Null if the listing was deleted or the lookup failed. */
  listingTitle: string | null;
  /** Populated for `targetType: "product"`. Null if the product was deleted or the lookup failed. */
  productTitle: string | null;
  /** Populated for `targetType: "equipment_service"`. Null if the listing was deleted or the lookup failed. */
  equipmentServiceTitle: string | null;
  /** Populated for `targetType: "user"`, from `public.profiles.display_name`. Null if unset. */
  reportedUserDisplayName: string | null;
  /** From `public.profiles.display_name`. Null if the reporter hasn't set one. */
  reporterDisplayName: string | null;
}

/**
 * Admin-scoped content rows (Pre-Launch Admin Foundation, Part 3) — read
 * via the service-role client so every status (not just `published`) is
 * visible, with owner/vendor display name resolved directly against
 * `public.profiles` by the admin client itself. Deliberately not resolved
 * via `getPublicProfilesByIds` (see `src/lib/vendors/queries.ts` and
 * similar) — that helper is documented to hide profiles for owners with no
 * *published* content, which would incorrectly blank out draft/archived-only
 * owners in the admin view.
 */
export interface AdminListingRow {
  id: string;
  title: string;
  ownerId: string;
  ownerDisplayName: string | null;
  dealType: string;
  landType: string;
  state: string;
  district: string;
  price: number;
  status: ListingStatus;
  createdAt: string;
  /** First image (lowest `sort_order`) from `listing_images`, or null if the listing has none. */
  coverImageUrl: string | null;
}

export interface AdminProductRow {
  id: string;
  title: string;
  vendorId: string;
  vendorDisplayName: string | null;
  categoryName: string;
  price: number;
  status: ProductStatus;
  createdAt: string;
  /** First image (lowest `sort_order`) from `product_images`, or null if the product has none. */
  coverImageUrl: string | null;
}

export interface AdminEquipmentServiceRow {
  id: string;
  title: string;
  ownerId: string;
  ownerDisplayName: string | null;
  categoryName: string;
  listingType: "equipment" | "service";
  /** Null for "negotiable"/"contact_for_price" listings — same column as the public listing page. */
  priceAmount: number | null;
  status: EquipmentServiceStatus;
  createdAt: string;
  /** First image (lowest `sort_order`) from `equipment_service_images`, or null if the listing has none. */
  coverImageUrl: string | null;
}

/**
 * One row per real Supabase Auth user with a `public.profiles` row —
 * counts are content ownership counts only, never anything from
 * `auth.users` (no email/phone — same "profiles only" boundary as
 * `ReportWithTarget`).
 */
export interface AdminUserRow {
  id: string;
  displayName: string | null;
  createdAt: string;
  isSuspended: boolean;
  listingCount: number;
  productCount: number;
  equipmentServiceCount: number;
}

export interface AdminOverviewStats {
  totalUsers: number;
  activeUsers: number;
  suspendedUsers: number;
  listings: { published: number; archived: number; total: number };
  products: { published: number; archived: number; total: number };
  equipmentServices: { published: number; archived: number; total: number };
  openReports: number;
}

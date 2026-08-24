import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { ListingCard } from "@/components/listings/listing-card";
import { realListingToCardView } from "@/lib/listings/card-view";
import { searchPublishedListings, type ListingRecordWithImages } from "@/lib/listings/queries";
import type { DealType, LandType } from "@/lib/listings/types";

/**
 * How many published listings to pull as the ranking pool — one Supabase
 * round trip pair (listings + their images, batched — see
 * `searchPublishedListings`), not one query per candidate. Plenty for a
 * deterministic client-side ranking; nowhere near "load everything."
 */
const CANDIDATE_POOL_SIZE = 24;

/** Desktop: "3, optionally 4" per the spec. Mobile: fits inside its "3–6" range too. */
const RESULT_COUNT = 4;

/**
 * V1 deterministic relevance, no scoring service / embeddings / new table —
 * exactly the priority order the batch spec calls for, encoded as a simple
 * tier number so a single array sort produces it. Ties keep the pool's own
 * newest-first order (`Array.prototype.sort` is stable), so within a tier
 * the newest listing still wins.
 */
function relevanceTier(
  candidate: ListingRecordWithImages,
  current: { district: string; state: string; dealType: DealType; landType: LandType },
): number {
  const sameDistrict = candidate.district === current.district;
  const sameDealType = candidate.dealType === current.dealType;
  const sameLandType = candidate.landType === current.landType;
  const sameState = candidate.state === current.state;

  if (sameDistrict && sameDealType) return 6;
  if (sameDistrict && sameLandType) return 5;
  if (sameDealType) return 4;
  if (sameLandType) return 3;
  if (sameState) return 2; // "nearby" — same state, everything else differs
  return 1; // fallback: any other published listing
}

/**
 * "Similar Properties" (Phase 3G) — streamed in via the `<Suspense>` the
 * caller wraps this in, so it never blocks the main property content
 * (gallery/overview/agricultural details/description/location/actions),
 * which has already fully rendered by the time this resolves. Works
 * identically for a signed-out visitor, a signed-in non-owner, and the
 * listing's own owner — no auth check here, matching the public
 * `searchPublishedListings` query this reuses (same status='published'
 * scope as the rest of the marketplace, RLS included).
 */
export async function SimilarProperties({
  currentListingId,
  district,
  state,
  dealType,
  landType,
  isAuthenticated,
}: {
  currentListingId: string;
  district: string;
  state: string;
  dealType: DealType;
  landType: LandType;
  isAuthenticated: boolean;
}) {
  let pool: ListingRecordWithImages[] = [];
  try {
    pool = await searchPublishedListings({}, "newest", CANDIDATE_POOL_SIZE);
  } catch (error) {
    // Logged, not swallowed — the main property page must stay up either
    // way (this section is optional), but a failure here should be visible
    // in server logs, not silently invisible as "no similar properties."
    console.error("SimilarProperties: searchPublishedListings() failed", error);
    return null;
  }

  const recommendations = pool
    .filter((candidate) => candidate.id !== currentListingId)
    .sort(
      (a, b) =>
        relevanceTier(b, { district, state, dealType, landType }) -
        relevanceTier(a, { district, state, dealType, landType }),
    )
    .slice(0, RESULT_COUNT);

  if (recommendations.length === 0) return null;

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight text-foreground">
          Similar Properties
        </h2>
        <Link
          href={`/listings?district=${encodeURIComponent(district)}`}
          className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"
        >
          View All
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 sm:mx-0 sm:grid sm:snap-none sm:grid-cols-3 sm:gap-5 sm:overflow-visible sm:pb-0 lg:grid-cols-4">
        {recommendations.map((listing) => (
          <div
            key={listing.id}
            className="w-48 shrink-0 snap-start first:ml-4 last:mr-4 sm:w-auto sm:first:ml-0 sm:last:mr-0"
          >
            <ListingCard
              listing={realListingToCardView(listing)}
              isAuthenticated={isAuthenticated}
            />
          </div>
        ))}
      </div>
    </section>
  );
}

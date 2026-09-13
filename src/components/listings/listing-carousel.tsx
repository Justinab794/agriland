import { ListingCardCompact } from "@/components/listings/listing-card-compact";
import type { ListingCardView } from "@/lib/listings/card-view";

/**
 * Homepage "Explore Agricultural Land" layout — mobile: a horizontal
 * snap-scrolling row sized so ~2.6–2.8 cards are visible at once (a real
 * marketplace-carousel feel, not a full-width card per screen); desktop
 * (`sm:`+): a compact 3–4-column grid. Uses `ListingCardCompact`, not the
 * full `ListingCard` used by `/listings`' `ListingGrid` — that component
 * and page are untouched by this.
 *
 * Mirrors `ListingGrid`'s empty-state handling exactly (same message prop,
 * same fallback) rather than reimplementing it, so homepage/`/listings`
 * never disagree about what "no listings" looks like.
 */
export function ListingCarousel({
  listings,
  isAuthenticated,
  emptyMessage = "No listings match your search yet. Try widening your filters.",
}: {
  listings: ListingCardView[];
  isAuthenticated: boolean;
  emptyMessage?: string;
}) {
  if (listings.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border py-16 text-center text-muted-foreground">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div
      // Deliberately NOT bled past the parent Container with a negative
      // margin — that trick (-mx-4 ... px-4) mathematically re-adds the
      // same edge padding, but a real-device test found the first/last
      // card still touching the viewport edge. Sitting directly inside
      // Container's own padding — exactly like the search bar and
      // category row above it — guarantees identical left/right spacing
      // by construction, not by two paddings cancelling out.
      //
      // `[contain:layout]` — diagnosed under real MOBILE viewport
      // emulation (not desktop-mode Chromium at a narrow window size):
      // mobile Chromium's viewport-sizing pass can still count a
      // horizontally-scrolling row's full child layout extent toward the
      // page's overall content width even though `overflow-x: auto`
      // visually clips/scrolls it correctly, inflating `window.innerWidth`
      // itself — this is what let the homepage be pinch-zoomed/dragged
      // wider than the device on a real phone (see
      // `MarketRatesSection`, where this was actually confirmed
      // element-by-element). `contain: layout` guarantees this row's
      // internal layout can't affect anything outside its own box,
      // without disabling its own scrolling.
      className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1 [contain:layout] sm:grid sm:snap-none sm:grid-cols-3 sm:gap-4 sm:overflow-visible lg:grid-cols-4"
      role="list"
    >
      {listings.map((listing, index) => (
        <div
          key={listing.id}
          role="listitem"
          className="w-[36%] shrink-0 snap-start fill-mode-both animate-in fade-in slide-in-from-bottom-2 duration-500 sm:w-auto sm:shrink"
          style={{ animationDelay: `${Math.min(index, 6) * 60}ms` }}
        >
          <ListingCardCompact listing={listing} isAuthenticated={isAuthenticated} />
        </div>
      ))}
    </div>
  );
}

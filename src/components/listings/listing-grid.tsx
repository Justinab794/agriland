import { SearchX } from "lucide-react";

import { ListingCard } from "@/components/listings/listing-card";
import { ListingCardMarketplace } from "@/components/listings/listing-card-marketplace";
import type { ListingCardView } from "@/lib/listings/card-view";

export function ListingGrid({
  listings,
  isAuthenticated,
  emptyMessage = "No listings match your search yet. Try widening your filters.",
  /** "marketplace" opts into the denser `/listings`-only card (see
   *  `ListingCardMarketplace`) and its single-column-mobile/2-column-desktop
   *  grid — a single-column *list* of horizontal row-cards on mobile
   *  (visual refinement batch: matches the dense marketplace-feed
   *  reference much more closely than a 2-up grid of vertical cards
   *  would), two of those same row-cards side by side from `lg` up.
   *  Defaults to the existing `ListingCard`/3-column grid so every other
   *  caller (e.g. Saved Listings) is unaffected — its empty state is also
   *  left exactly as it was before this batch, for the same reason. */
  variant = "default",
}: {
  listings: ListingCardView[];
  isAuthenticated: boolean;
  emptyMessage?: string;
  variant?: "default" | "marketplace";
}) {
  if (listings.length === 0) {
    if (variant === "marketplace") {
      return (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 py-14 text-center">
          <SearchX className="size-6 text-muted-foreground/50" aria-hidden="true" />
          <p className="text-sm font-medium text-foreground">No matching listings</p>
          <p className="max-w-xs text-sm text-muted-foreground">{emptyMessage}</p>
        </div>
      );
    }
    return (
      <div className="rounded-xl border border-dashed border-border py-16 text-center text-muted-foreground">
        {emptyMessage}
      </div>
    );
  }

  const Card = variant === "marketplace" ? ListingCardMarketplace : ListingCard;
  // Two full, mutually exclusive class strings — never conflicting
  // responsive utilities (e.g. both a `sm:gap-5` and a `sm:gap-4`) merged
  // on top of one another, which Tailwind can't reliably resolve since
  // same-specificity utilities' cascade order depends on generation order,
  // not usage order.
  const gridClassName =
    variant === "marketplace"
      ? "grid grid-cols-1 gap-2 sm:gap-2.5 lg:grid-cols-2 lg:gap-3"
      : "grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 lg:gap-6";

  return (
    <div className={gridClassName}>
      {listings.map((listing, index) => (
        <div
          key={listing.id}
          // `min-w-0`: a grid item's default `min-width: auto` lets its
          // content's intrinsic size (e.g. a long, `whitespace-nowrap`
          // `truncate` location string on the denser marketplace card)
          // push the whole track wider than the grid intends — the classic
          // CSS grid "blowout" — which would show up as page-level
          // horizontal overflow on a long location/title. This lets the
          // item shrink to its actual track width instead, so the card's
          // own `overflow-hidden` + `truncate` can do the clipping as
          // intended. Purely defensive; changes nothing visually for
          // either variant when there's no overflow risk to begin with.
          className="min-w-0 fill-mode-both animate-in fade-in slide-in-from-bottom-2 duration-500"
          style={{ animationDelay: `${Math.min(index, 6) * 60}ms` }}
        >
          <Card listing={listing} isAuthenticated={isAuthenticated} />
        </div>
      ))}
    </div>
  );
}

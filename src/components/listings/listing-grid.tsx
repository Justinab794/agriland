import { ListingCard } from "@/components/listings/listing-card";
import { ListingCardMarketplace } from "@/components/listings/listing-card-marketplace";
import type { ListingCardView } from "@/lib/listings/card-view";

export function ListingGrid({
  listings,
  isAuthenticated,
  emptyMessage = "No listings match your search yet. Try widening your filters.",
  /** "marketplace" opts into the denser `/listings`-only card (see
   *  `ListingCardMarketplace`). Defaults to the existing `ListingCard` so
   *  every other caller (e.g. Saved Listings) is unaffected. */
  variant = "default",
}: {
  listings: ListingCardView[];
  isAuthenticated: boolean;
  emptyMessage?: string;
  variant?: "default" | "marketplace";
}) {
  if (listings.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border py-16 text-center text-muted-foreground">
        {emptyMessage}
      </div>
    );
  }

  const Card = variant === "marketplace" ? ListingCardMarketplace : ListingCard;

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 lg:gap-6">
      {listings.map((listing, index) => (
        <div
          key={listing.id}
          className="fill-mode-both animate-in fade-in slide-in-from-bottom-2 duration-500"
          style={{ animationDelay: `${Math.min(index, 6) * 60}ms` }}
        >
          <Card listing={listing} isAuthenticated={isAuthenticated} />
        </div>
      ))}
    </div>
  );
}

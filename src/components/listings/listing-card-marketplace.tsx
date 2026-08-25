import { ImageOff, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { BookmarkButton } from "@/components/listings/bookmark-button";
import { DEAL_TYPE_LABEL } from "@/lib/listings/format";
import type { ListingCardView } from "@/lib/listings/card-view";
import { cn } from "@/lib/utils";

const DEAL_TYPE_BADGE_CLASS: Record<ListingCardView["dealType"], string> = {
  sale: "bg-primary text-primary-foreground",
  rent: "bg-foreground text-background",
  lease: "bg-accent text-accent-foreground",
};

/**
 * The `/listings` marketplace-grid card (polish batch) — a deliberately
 * separate component from `ListingCard`, the same reasoning
 * `ListingCardCompact` already documents for the homepage carousel: this
 * pass only needed to touch `/listings`' own results grid (via `ListingGrid`'s
 * `variant="marketplace"`), not the shared `ListingCard` that `Similar
 * Properties`, the homepage carousel's underlying data, and the mock
 * `/listings/[slug]` related-listings section also render.
 *
 * Differs from `ListingCard` only in density: the price drops from
 * `text-lg/xl` to `text-sm/base` (still bold, still the green primary
 * accent — just no longer visually dominating the title next to it), the
 * description snippet and "View Details" button are dropped (real
 * marketplaces like OLX/NoBroker don't repeat that on a grid card — the
 * image and title are already the click targets), and padding/gaps are
 * tightened for a denser scan. Image treatment, the deal-type badge, and
 * `BookmarkButton` are unchanged from `ListingCard`.
 */
export function ListingCardMarketplace({
  listing,
  isAuthenticated,
}: {
  listing: ListingCardView;
  isAuthenticated: boolean;
}) {
  return (
    <div className="group flex flex-col overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:ring-foreground/15">
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <Link href={listing.href} className="absolute inset-0 z-0" aria-label={listing.title}>
          {listing.coverImage ? (
            <Image
              src={listing.coverImage}
              alt={listing.title}
              fill
              sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex size-full items-center justify-center text-muted-foreground/50">
              <ImageOff className="size-8" aria-hidden="true" />
            </div>
          )}
        </Link>
        <span
          className={cn(
            "pointer-events-none absolute top-2 left-2 z-10 rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase sm:top-3 sm:left-3 sm:px-2.5 sm:py-1 sm:text-xs",
            DEAL_TYPE_BADGE_CLASS[listing.dealType],
          )}
        >
          {DEAL_TYPE_LABEL[listing.dealType]}
        </span>
        <BookmarkButton
          slug={listing.bookmarkKey}
          isAuthenticated={isAuthenticated}
          className="absolute top-2 right-2 z-10 sm:top-3 sm:right-3"
        />
      </div>

      <div className="flex flex-1 flex-col gap-0.5 p-2.5 sm:gap-1 sm:p-3">
        <p className="text-sm font-bold text-primary sm:text-base">{listing.priceLabel}</p>
        <Link
          href={listing.href}
          className="line-clamp-1 text-sm font-medium text-foreground transition-colors hover:text-primary sm:leading-snug"
        >
          {listing.title}
        </Link>
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <MapPin className="size-3 shrink-0" aria-hidden="true" />
          <span className="truncate">{listing.locationLabel}</span>
        </p>
        <p className="text-xs text-muted-foreground">{listing.sizeLabel}</p>
      </div>
    </div>
  );
}

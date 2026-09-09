import { ImageOff, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { BookmarkButton } from "@/components/listings/bookmark-button";
import { DEAL_TYPE_LABEL, LAND_TYPE_LABEL } from "@/lib/listings/format";
import type { ListingCardView } from "@/lib/listings/card-view";
import { cn } from "@/lib/utils";

const DEAL_TYPE_BADGE_CLASS: Record<ListingCardView["dealType"], string> = {
  sale: "bg-primary text-primary-foreground",
  rent: "bg-foreground text-background",
  lease: "bg-accent text-accent-foreground",
};

/**
 * The `/listings` marketplace-grid card (visual redesign batch) — same
 * separate-component reasoning `ListingCardCompact` already documents:
 * this pass only ever needed to touch `/listings`' own results grid (via
 * `ListingGrid`'s `variant="marketplace"`), never the shared `ListingCard`
 * that Similar Properties, the homepage carousel's underlying data, and
 * the mock `/listings/[slug]` related-listings section also render.
 *
 * Responsive layout, not two components: below `lg` this is a vertical
 * card (image on top, `aspect-[4/3]`) so two fit side by side in a dense
 * mobile grid; at `lg` and up it switches to a horizontal row (a fixed-
 * width image on the left, content filling the rest) instead of just
 * stretching the same vertical card wider. That distinction matters for
 * "not excessively tall": a vertical card's image height is a function of
 * the *card's* width, so simply widening a vertical card in a 2-column
 * desktop grid (this batch's explicit ask, down from 3) would inflate the
 * image — and therefore the whole card — taller for no reason. Fixing the
 * image to a constant width in the horizontal layout keeps the row short
 * regardless of how wide the grid column is, which is the actual OLX/
 * NoBroker desktop pattern this batch is inspired by (not a literal copy).
 *
 * Price intentionally stays small (`text-sm`/`base`) relative to the
 * title next to it — per this batch's "price stays important but doesn't
 * dominate" direction — and the description/"View Details" button from
 * `ListingCard` are dropped: a marketplace grid's image+title are already
 * the click target, and this card now also surfaces land type and the
 * listing's posted date as compact metadata instead.
 */
export function ListingCardMarketplace({
  listing,
  isAuthenticated,
}: {
  listing: ListingCardView;
  isAuthenticated: boolean;
}) {
  return (
    <div className="group flex min-w-0 flex-col overflow-hidden rounded-lg bg-card ring-1 ring-foreground/10 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:ring-foreground/15 lg:flex-row">
      <div className="relative aspect-[4/3] shrink-0 overflow-hidden bg-muted lg:aspect-[4/3] lg:w-56">
        <Link href={listing.href} className="absolute inset-0 z-0" aria-label={listing.title}>
          {listing.coverImage ? (
            <Image
              src={listing.coverImage}
              alt={listing.title}
              fill
              sizes="(min-width: 1024px) 224px, 50vw"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex size-full items-center justify-center text-muted-foreground/50">
              <ImageOff className="size-6 sm:size-8" aria-hidden="true" />
            </div>
          )}
        </Link>
        <span
          className={cn(
            "pointer-events-none absolute top-1.5 left-1.5 z-10 rounded px-1.5 py-0.5 text-[9px] font-semibold tracking-wide uppercase sm:top-2 sm:left-2 sm:text-[10px]",
            DEAL_TYPE_BADGE_CLASS[listing.dealType],
          )}
        >
          {DEAL_TYPE_LABEL[listing.dealType]}
        </span>
        <BookmarkButton
          slug={listing.bookmarkKey}
          isAuthenticated={isAuthenticated}
          size="icon-sm"
          className="absolute top-1.5 right-1.5 z-10 size-7 sm:top-2 sm:right-2"
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-0.5 p-2 sm:gap-1 sm:p-2.5 lg:justify-center lg:p-3.5">
        <p className="text-sm font-bold text-primary sm:text-base">{listing.priceLabel}</p>
        <Link
          href={listing.href}
          className="line-clamp-1 text-xs font-medium text-foreground transition-colors hover:text-primary sm:text-sm lg:text-base"
        >
          {listing.title}
        </Link>
        <p className="flex items-center gap-1 text-[11px] text-muted-foreground sm:text-xs">
          <MapPin className="size-3 shrink-0" aria-hidden="true" />
          <span className="truncate">{listing.locationLabel}</span>
        </p>
        <p className="truncate text-[11px] text-muted-foreground sm:text-xs">
          {listing.sizeLabel}
          <span aria-hidden="true"> · </span>
          {LAND_TYPE_LABEL[listing.landType]}
        </p>
        <p className="truncate text-[10px] text-muted-foreground/70 sm:mt-0.5">
          Listed {listing.postedLabel}
        </p>
      </div>
    </div>
  );
}

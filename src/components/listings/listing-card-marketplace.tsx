import { ImageOff, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { BookmarkButton } from "@/components/listings/bookmark-button";
import { DEAL_TYPE_LABEL, LAND_TYPE_LABEL } from "@/lib/listings/format";
import type { ListingCardView } from "@/lib/listings/card-view";

/**
 * The `/listings` marketplace-grid card (visual refinement batch) — same
 * separate-component reasoning `ListingCardCompact` already documents:
 * this only ever touches `/listings`' own results grid (via `ListingGrid`'s
 * `variant="marketplace"`), never the shared `ListingCard` that Similar
 * Properties, the homepage carousel's underlying data, and the mock
 * `/listings/[slug]` related-listings section also render.
 *
 * Redesigned around a real marketplace-app reference screenshot (a dense
 * classifieds feed: small square thumbnail on the left, everything else
 * as compact text on the right) — adapted, not copied: AgriLand's own
 * green price accent, rounded-card treatment, and agricultural fields
 * (acreage/land type/deal type) replace that reference's car listings and
 * branding. The same horizontal row shape is now used at *every*
 * breakpoint, including mobile — the previous pass still stacked a
 * full-width top image on mobile (only switching to a horizontal row at
 * `lg`), which is exactly the "tall vertical card" density problem this
 * pass corrects. A fixed-size thumbnail (not an aspect-ratio-scaled one)
 * is what makes that possible: the image no longer grows with the card's
 * width, so a single-column mobile list stays exactly as compact as a
 * desktop grid cell.
 *
 * Price stays small (`text-sm`/`base`) and bold — present, not dominant —
 * with the title directly beneath it, then one compact metadata line
 * (deal type · acreage · land type) and a final location/date line, each
 * line real, existing listing data. No description snippet, no "View
 * Details" button: the thumbnail and title are the click targets, same as
 * before. The favorite heart moves off the image entirely (the reference
 * has no image overlays at all) into the content column, top-right next
 * to the price — still the real `BookmarkButton`, just restyled via its
 * existing `className` override to read as a plain inline glyph instead
 * of a floating chip, since it's no longer sitting on top of a photo.
 */
export function ListingCardMarketplace({
  listing,
  isAuthenticated,
}: {
  listing: ListingCardView;
  isAuthenticated: boolean;
}) {
  return (
    <div className="group flex min-w-0 gap-2.5 overflow-hidden rounded-lg border border-border/70 bg-card p-2 transition-colors hover:border-primary/30 sm:gap-3 sm:p-2.5">
      <Link
        href={listing.href}
        aria-label={listing.title}
        className="relative size-20 shrink-0 overflow-hidden rounded-md bg-muted sm:size-24"
      >
        {listing.coverImage ? (
          <Image
            src={listing.coverImage}
            alt={listing.title}
            fill
            sizes="96px"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground/40">
            <ImageOff className="size-5" aria-hidden="true" />
          </div>
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-0.5 py-0.5">
        <div className="flex items-start justify-between gap-1.5">
          <p className="text-sm font-bold text-primary sm:text-base">{listing.priceLabel}</p>
          <BookmarkButton
            slug={listing.bookmarkKey}
            isAuthenticated={isAuthenticated}
            size="icon-sm"
            className="-mt-1 -mr-1 size-7 shrink-0 border-transparent bg-transparent shadow-none hover:bg-muted dark:bg-transparent"
          />
        </div>

        <Link
          href={listing.href}
          className="line-clamp-1 text-xs font-medium text-foreground transition-colors hover:text-primary sm:text-sm"
        >
          {listing.title}
        </Link>

        <p className="truncate text-[11px] text-muted-foreground sm:text-xs">
          {DEAL_TYPE_LABEL[listing.dealType]}
          <span aria-hidden="true"> · </span>
          {listing.sizeLabel}
          <span aria-hidden="true"> · </span>
          {LAND_TYPE_LABEL[listing.landType]}
        </p>

        <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground/80 sm:text-xs">
          <span className="flex min-w-0 items-center gap-1">
            <MapPin className="size-3 shrink-0" aria-hidden="true" />
            <span className="min-w-0 truncate">{listing.locationLabel}</span>
          </span>
          <span className="shrink-0">{listing.postedLabel}</span>
        </div>
      </div>
    </div>
  );
}

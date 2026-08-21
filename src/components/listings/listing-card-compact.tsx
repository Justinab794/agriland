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
 * Compact marketplace-carousel card — used only by `ListingCarousel` on the
 * homepage. A deliberately separate component from `ListingCard` (used by
 * `/listings`'s `ListingGrid`), rather than a size variant of it: the
 * homepage carousel needed a much shorter image and denser text than
 * `/listings`' grid ever asked for, and keeping them separate means this
 * pass touches zero shared ground with the existing `/listings` browse
 * experience. Same data (`ListingCardView`), same bookmark mechanism, same
 * deal-type badge — only the presentation differs.
 */
export function ListingCardCompact({
  listing,
  isAuthenticated,
}: {
  listing: ListingCardView;
  isAuthenticated: boolean;
}) {
  return (
    <div className="group flex flex-col overflow-hidden rounded-lg bg-card ring-1 ring-foreground/10 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:ring-foreground/15">
      <div className="relative aspect-[16/10] overflow-hidden bg-muted">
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
              <ImageOff className="size-6" aria-hidden="true" />
            </div>
          )}
        </Link>
        <span
          className={cn(
            "pointer-events-none absolute top-1.5 left-1.5 z-10 rounded-full px-1.5 py-0.5 text-[9px] font-semibold tracking-wide uppercase",
            DEAL_TYPE_BADGE_CLASS[listing.dealType],
          )}
        >
          {DEAL_TYPE_LABEL[listing.dealType]}
        </span>
        <BookmarkButton
          slug={listing.bookmarkKey}
          isAuthenticated={isAuthenticated}
          size="icon-sm"
          className="absolute top-1.5 right-1.5 z-10 size-7"
        />
      </div>

      <Link href={listing.href} className="flex flex-col gap-0.5 p-2">
        <p className="text-sm font-bold text-primary">{listing.priceLabel}</p>
        <p className="line-clamp-1 text-xs font-medium text-foreground">{listing.title}</p>
        <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
          <MapPin className="size-3 shrink-0" aria-hidden="true" />
          <span className="truncate">{listing.locationLabel}</span>
        </p>
        <p className="text-[11px] text-muted-foreground">{listing.sizeLabel}</p>
      </Link>
    </div>
  );
}

import { ImageOff, Leaf, MapPin } from "lucide-react";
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
 * Compact marketplace-carousel card — used only by `ListingCarousel` on the
 * homepage. A deliberately separate component from `ListingCard` (used by
 * `/listings`'s `ListingGrid`), rather than a size variant of it: the
 * homepage carousel needed a much shorter image and denser text than
 * `/listings`' grid ever asked for, and keeping them separate means this
 * pass touches zero shared ground with the existing `/listings` browse
 * experience. Same data (`ListingCardView`), same bookmark mechanism, same
 * deal-type badge — only the presentation differs.
 */
/**
 * Strict corrective pass: the image now occupies the large majority of
 * the card (a taller `aspect-[3/2]` on a much narrower carousel card —
 * see `ListingCarousel`'s `w-[36%]` — reads closer to the image-forward
 * proportions the reference uses), rounding is a smaller radius (not the
 * deep `rounded-2xl` before), and the text block below the photo shows
 * price / acreage / location / land-type only — no title line, matching
 * the reference's compact field set exactly. Every field is still real
 * `ListingCardView` data; nothing here is invented.
 */
export function ListingCardCompact({
  listing,
  isAuthenticated,
}: {
  listing: ListingCardView;
  isAuthenticated: boolean;
}) {
  return (
    <div className="group flex flex-col overflow-hidden rounded-lg bg-card shadow-sm ring-1 ring-foreground/5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[3/2] overflow-hidden bg-muted">
        <Link href={listing.href} className="absolute inset-0 z-0" aria-label={listing.title}>
          {listing.coverImage ? (
            <Image
              src={listing.coverImage}
              alt={listing.title}
              fill
              sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 40vw"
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
            "pointer-events-none absolute top-1.5 left-1.5 z-10 rounded-full px-1.5 py-0.5 text-[9px] font-semibold tracking-wide uppercase shadow-sm",
            DEAL_TYPE_BADGE_CLASS[listing.dealType],
          )}
        >
          {DEAL_TYPE_LABEL[listing.dealType]}
        </span>
        <BookmarkButton
          slug={listing.bookmarkKey}
          isAuthenticated={isAuthenticated}
          size="icon-sm"
          className="absolute top-1.5 right-1.5 z-10 size-6 rounded-full border-none shadow-sm"
        />
      </div>

      <Link href={listing.href} className="flex flex-col gap-0.5 px-2 py-1.5">
        <p className="text-xs font-bold text-primary sm:text-sm">{listing.priceLabel}</p>
        <p className="flex items-center gap-1 text-[10.5px] text-muted-foreground">
          <MapPin className="size-3 shrink-0" aria-hidden="true" />
          <span className="truncate">{listing.locationLabel}</span>
        </p>
        <p className="flex items-center gap-1 text-[10.5px] text-muted-foreground">
          <Leaf className="size-3 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {listing.sizeLabel} &middot; {LAND_TYPE_LABEL[listing.landType]}
          </span>
        </p>
      </Link>
    </div>
  );
}

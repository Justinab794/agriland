import { ImageOff, MapPin, Store, Wrench } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { SaveEquipmentServiceButton } from "@/components/equipment-services/save-equipment-service-button";
import type { EquipmentServiceCardView } from "@/lib/equipment-services/card-view";
import { LISTING_TYPE_LABEL } from "@/lib/equipment-services/format";

/**
 * The `/equipment-services` marketplace card — same dense-row shape as
 * `ProductCard` (small square thumbnail on the left, everything else as
 * compact text on the right), so the two marketplaces feel like the same
 * app. Category + Equipment/Service indicator replace product's brand/
 * category line; location/coverage (when the listing has one) replaces
 * availability.
 */
export function EquipmentServiceCard({
  listing,
  isAuthenticated,
}: {
  listing: EquipmentServiceCardView;
  isAuthenticated: boolean;
}) {
  return (
    <div className="group flex min-w-0 gap-2.5 overflow-hidden rounded-lg border border-border/70 bg-card p-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md sm:gap-3 sm:p-2.5">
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
            sizes="(min-width: 640px) 96px, 80px"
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
          <p className="min-w-0 truncate text-xs font-semibold text-foreground sm:text-sm">
            {listing.priceLabel}
          </p>
          <SaveEquipmentServiceButton
            listingId={listing.id}
            isAuthenticated={isAuthenticated}
            size="icon-sm"
            className="-mt-1 -mr-1 size-7 shrink-0 border-transparent bg-transparent shadow-none hover:bg-muted dark:bg-transparent"
          />
        </div>

        <Link
          href={listing.href}
          className="line-clamp-1 text-sm font-semibold text-foreground transition-colors hover:text-primary sm:text-base"
        >
          {listing.title}
        </Link>

        <p className="flex items-center gap-1 truncate text-[11px] text-muted-foreground sm:text-xs">
          <Wrench className="size-3 shrink-0" aria-hidden="true" />
          {LISTING_TYPE_LABEL[listing.listingType]} · {listing.categoryName}
        </p>

        <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground/80 sm:text-xs">
          <span className="flex min-w-0 items-center gap-1">
            <Store className="size-3 shrink-0" aria-hidden="true" />
            <span className="min-w-0 truncate">{listing.ownerName ?? "AgriLand seller"}</span>
          </span>
          {listing.locationNote && (
            <span className="flex min-w-0 shrink items-center gap-1">
              <MapPin className="size-3 shrink-0" aria-hidden="true" />
              <span className="min-w-0 truncate">{listing.locationNote}</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

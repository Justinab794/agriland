import { ImageOff, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import {
  ArchiveListingButton,
  RestoreListingButton,
} from "@/components/listings/listing-lifecycle-actions";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DEAL_TYPE_LABEL,
  formatLocationRecord,
  formatPostedDate,
  formatPriceRecord,
  formatSize,
} from "@/lib/listings/format";
import type { ListingRecordWithImages } from "@/lib/listings/queries";
import type { ListingStatus } from "@/lib/listings/types";
import { cn } from "@/lib/utils";

export const STATUS_LABEL: Record<ListingStatus, string> = {
  draft: "Draft",
  pending: "Pending review",
  published: "Published",
  rejected: "Rejected",
  archived: "Archived",
};

export const STATUS_BADGE_VARIANT: Record<
  ListingStatus,
  "default" | "secondary" | "destructive"
> = {
  draft: "secondary",
  pending: "secondary",
  published: "default",
  rejected: "destructive",
  archived: "secondary",
};

/**
 * One row in the seller's `/my-listings` dashboard (Phase 4A) — a
 * horizontal card (thumbnail + facts + actions), not the browsing-page
 * grid card: a management list reads better as a dense, scannable list
 * than a grid of square tiles, and it collapses to the same shape on
 * mobile without any extra layout logic. `ListingCard`/
 * `ListingCardMarketplace` are for public browsing (bookmark button, no
 * status/owner actions) and are intentionally not reused here — this row
 * needs different actions and a status badge those don't carry.
 *
 * Edit (Phase 4B) links to the real, server-protected
 * `/my-listings/[id]/edit` route — hidden for archived listings, which
 * aren't editable (see that route's own doc comment for why). Archive/
 * Restore (Phase 4C) are secondary, ghost-styled actions — deliberately
 * lower emphasis than View/Edit — that each open a confirmation dialog
 * before mutating anything (see `listing-lifecycle-actions.tsx`) and report
 * the confirmed new status back up via `onStatusChange`, rather than this
 * row (or its parent) trusting any client-side guess at the new status.
 */
export function MyListingRow({
  listing,
  onStatusChange,
}: {
  listing: ListingRecordWithImages;
  onStatusChange: (listingId: string, status: ListingStatus) => void;
}) {
  const coverImage = listing.images[0]?.imageUrl ?? null;
  const viewHref = `/listings/view/${listing.id}`;
  const editHref = `/my-listings/${listing.id}/edit`;
  const isArchived = listing.status === "archived";
  const isPublished = listing.status === "published";

  return (
    <div className="flex gap-3 rounded-xl border border-border/80 bg-card p-3 ring-1 ring-foreground/5 sm:gap-4 sm:p-4">
      <Link
        href={viewHref}
        aria-label={listing.title}
        className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-muted sm:size-24"
      >
        {coverImage ? (
          <Image
            src={coverImage}
            alt=""
            fill
            sizes="96px"
            className="object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground/50">
            <ImageOff className="size-6" aria-hidden="true" />
          </div>
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge>{DEAL_TYPE_LABEL[listing.dealType]}</Badge>
          <Badge variant={STATUS_BADGE_VARIANT[listing.status]}>
            {STATUS_LABEL[listing.status]}
          </Badge>
        </div>
        <Link
          href={viewHref}
          className="line-clamp-1 text-sm font-medium text-foreground transition-colors hover:text-primary sm:text-base"
        >
          {listing.title}
        </Link>
        <p className="text-sm font-bold text-primary">{formatPriceRecord(listing)}</p>
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <MapPin className="size-3 shrink-0" aria-hidden="true" />
          <span className="truncate">{formatLocationRecord(listing)}</span>
        </p>
        <p className="text-xs text-muted-foreground">
          {formatSize(listing.acreage)} · Listed {formatPostedDate(listing.createdAt)}
        </p>
      </div>

      <div className="flex shrink-0 flex-col items-end justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Link href={viewHref} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
            View
          </Link>
          {!isArchived && (
            <Link href={editHref} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
              Edit
            </Link>
          )}
        </div>
        {isPublished && <ArchiveListingButton listingId={listing.id} onStatusChange={onStatusChange} />}
        {isArchived && <RestoreListingButton listingId={listing.id} onStatusChange={onStatusChange} />}
      </div>
    </div>
  );
}

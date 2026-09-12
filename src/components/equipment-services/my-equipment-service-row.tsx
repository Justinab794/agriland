import { ImageOff } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import {
  ArchiveEquipmentServiceButton,
  RestoreEquipmentServiceButton,
} from "@/components/equipment-services/equipment-service-lifecycle-actions";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { formatPostedDate } from "@/lib/listings/format";
import {
  EQUIPMENT_SERVICE_STATUS_LABEL,
  formatEquipmentServicePrice,
  LISTING_TYPE_LABEL,
} from "@/lib/equipment-services/format";
import type { EquipmentServiceWithContext } from "@/lib/equipment-services/queries";
import type { EquipmentServiceStatus } from "@/lib/equipment-services/types";
import { cn } from "@/lib/utils";

export const EQUIPMENT_SERVICE_STATUS_BADGE_VARIANT: Record<
  EquipmentServiceStatus,
  "default" | "secondary" | "destructive"
> = {
  draft: "secondary",
  pending: "secondary",
  published: "default",
  rejected: "destructive",
  archived: "secondary",
};

/**
 * One row in the seller's `/my-listings` → Equipment & Services view —
 * mirrors `MyProductRow`'s exact shape, so all three seller-management
 * segments (Land/Products/Equipment & Services) feel like the same
 * dashboard. Uses the existing cover-image logic
 * (`EquipmentServiceWithContext.coverImage`).
 */
export function MyEquipmentServiceRow({
  listing,
  onStatusChange,
}: {
  listing: EquipmentServiceWithContext;
  onStatusChange: (listingId: string, status: EquipmentServiceStatus) => void;
}) {
  const viewHref = `/equipment-services/${listing.id}`;
  const editHref = `/my-listings/equipment-services/${listing.id}/edit`;
  const isArchived = listing.status === "archived";
  const isPublished = listing.status === "published";

  return (
    <div className="flex gap-3 rounded-xl border border-border/80 bg-card p-3 ring-1 ring-foreground/5 sm:gap-4 sm:p-4">
      <Link
        href={viewHref}
        aria-label={listing.title}
        className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-muted sm:size-24"
      >
        {listing.coverImage ? (
          <Image src={listing.coverImage} alt="" fill sizes="96px" className="object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground/50">
            <ImageOff className="size-6" aria-hidden="true" />
          </div>
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="secondary">{LISTING_TYPE_LABEL[listing.listingType]}</Badge>
          <Badge variant={EQUIPMENT_SERVICE_STATUS_BADGE_VARIANT[listing.status]}>
            {EQUIPMENT_SERVICE_STATUS_LABEL[listing.status]}
          </Badge>
        </div>
        <Link
          href={viewHref}
          className="line-clamp-1 text-sm font-medium text-foreground transition-colors hover:text-primary sm:text-base"
        >
          {listing.title}
        </Link>
        <p className="text-sm font-bold text-primary">{formatEquipmentServicePrice(listing)}</p>
        <p className="text-xs text-muted-foreground">
          {listing.categoryName} · Listed {formatPostedDate(listing.createdAt)}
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
        {isPublished && (
          <ArchiveEquipmentServiceButton listingId={listing.id} onStatusChange={onStatusChange} />
        )}
        {isArchived && (
          <RestoreEquipmentServiceButton listingId={listing.id} onStatusChange={onStatusChange} />
        )}
      </div>
    </div>
  );
}

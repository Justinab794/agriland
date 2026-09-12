import { ImageOff } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { ArchiveProductButton, RestoreProductButton } from "@/components/products/product-lifecycle-actions";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { formatPostedDate } from "@/lib/listings/format";
import { formatProductPrice, PRODUCT_AVAILABILITY_LABEL } from "@/lib/products/format";
import type { ProductWithContext } from "@/lib/products/queries";
import type { ProductStatus } from "@/lib/products/types";
import { cn } from "@/lib/utils";

export const PRODUCT_STATUS_LABEL: Record<ProductStatus, string> = {
  draft: "Draft",
  pending: "Pending review",
  published: "Published",
  rejected: "Rejected",
  archived: "Archived",
};

export const PRODUCT_STATUS_BADGE_VARIANT: Record<ProductStatus, "default" | "secondary" | "destructive"> = {
  draft: "secondary",
  pending: "secondary",
  published: "default",
  rejected: "destructive",
  archived: "secondary",
};

/**
 * One row in the seller's `/my-listings` → Products view (Part 3) — mirrors
 * `MyListingRow`'s exact shape (thumbnail + facts + actions horizontal
 * card), so switching between the Land and Products segments feels like
 * the same dashboard, not two different UIs. Uses the existing cover-image
 * logic (`ProductWithContext.coverImage`, already the lowest-`sort_order`
 * image) — never a bespoke image lookup for this row.
 */
export function MyProductRow({
  product,
  onStatusChange,
}: {
  product: ProductWithContext;
  onStatusChange: (productId: string, status: ProductStatus) => void;
}) {
  const viewHref = `/products/${product.id}`;
  const editHref = `/my-listings/products/${product.id}/edit`;
  const isArchived = product.status === "archived";
  const isPublished = product.status === "published";

  return (
    <div className="flex gap-3 rounded-xl border border-border/80 bg-card p-3 ring-1 ring-foreground/5 sm:gap-4 sm:p-4">
      <Link
        href={viewHref}
        aria-label={product.title}
        className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-muted sm:size-24"
      >
        {product.coverImage ? (
          <Image src={product.coverImage} alt="" fill sizes="96px" className="object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground/50">
            <ImageOff className="size-6" aria-hidden="true" />
          </div>
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="secondary">{product.categoryName}</Badge>
          <Badge variant={PRODUCT_STATUS_BADGE_VARIANT[product.status]}>
            {PRODUCT_STATUS_LABEL[product.status]}
          </Badge>
        </div>
        <Link
          href={viewHref}
          className="line-clamp-1 text-sm font-medium text-foreground transition-colors hover:text-primary sm:text-base"
        >
          {product.title}
        </Link>
        <p className="text-sm font-bold text-primary">{formatProductPrice(product)}</p>
        <p className="text-xs text-muted-foreground">
          {PRODUCT_AVAILABILITY_LABEL[product.availability]} · Listed {formatPostedDate(product.createdAt)}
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
        {isPublished && <ArchiveProductButton productId={product.id} onStatusChange={onStatusChange} />}
        {isArchived && <RestoreProductButton productId={product.id} onStatusChange={onStatusChange} />}
      </div>
    </div>
  );
}

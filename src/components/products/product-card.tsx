import { ImageOff, Store } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { SaveProductButton } from "@/components/products/save-product-button";
import type { ProductCardView } from "@/lib/products/card-view";
import { cn } from "@/lib/utils";

/** Semantic tint per availability state — separate from the brand accent, so "in stock" reading green is a status color, not a reuse of the primary palette. */
const AVAILABILITY_PILL_CLASS: Record<ProductCardView["availability"], string> = {
  in_stock: "bg-primary/10 text-primary",
  made_to_order: "bg-accent text-accent-foreground",
  seasonal: "bg-accent text-accent-foreground",
  out_of_stock: "bg-muted text-muted-foreground",
};

/**
 * The `/products` marketplace card — same dense-row shape as
 * `ListingCardMarketplace` (small square thumbnail on the left, everything
 * else as compact text on the right), adapted for products: brand/category
 * line instead of deal type/acreage/land type, an availability pill instead
 * of a posted date, vendor/store name instead of a location line.
 */
export function ProductCard({
  product,
  isAuthenticated,
}: {
  product: ProductCardView;
  isAuthenticated: boolean;
}) {
  return (
    <div className="group flex min-w-0 gap-2.5 overflow-hidden rounded-lg border border-border/70 bg-card p-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md sm:gap-3 sm:p-2.5">
      <Link
        href={product.href}
        aria-label={product.title}
        className="relative size-20 shrink-0 overflow-hidden rounded-md bg-muted sm:size-24"
      >
        {product.coverImage ? (
          <Image
            src={product.coverImage}
            alt={product.title}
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
            {product.priceLabel}
          </p>
          <SaveProductButton
            productId={product.id}
            isAuthenticated={isAuthenticated}
            size="icon-sm"
            className="-mt-1 -mr-1 size-7 shrink-0 border-transparent bg-transparent shadow-none hover:bg-muted dark:bg-transparent"
          />
        </div>

        <Link
          href={product.href}
          className="line-clamp-1 text-sm font-semibold text-foreground transition-colors hover:text-primary sm:text-base"
        >
          {product.title}
        </Link>

        <p className="truncate text-[11px] text-muted-foreground sm:text-xs">
          {product.brand ? `${product.brand} · ` : ""}
          {product.categoryName}
        </p>

        <div className="flex items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-1 text-[11px] text-muted-foreground/80 sm:text-xs">
            <Store className="size-3 shrink-0" aria-hidden="true" />
            <span className="min-w-0 truncate">{product.vendorName ?? "AgriLand vendor"}</span>
          </span>
          <span
            className={cn(
              "shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap",
              AVAILABILITY_PILL_CLASS[product.availability],
            )}
          >
            {product.availabilityLabel}
          </span>
        </div>
      </div>
    </div>
  );
}

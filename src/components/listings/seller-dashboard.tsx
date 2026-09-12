"use client";

import { Package, Sprout } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { MyListingsEmptyState, MyListingsManager } from "@/components/listings/my-listings-manager";
import { MyProductsEmptyState, MyProductsManager } from "@/components/products/my-products-manager";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ListingRecordWithImages } from "@/lib/listings/queries";
import type { ProductWithContext } from "@/lib/products/queries";

type Section = "land" | "products";

/**
 * `/my-listings`'s top-level information architecture (Part 2/11): AgriLand
 * now has two seller categories, Land and Products, and this is the single
 * segmented control that switches between them — never a second, separate
 * "seller dashboard" page. Both arrays are fetched once, up front, by the
 * server page (`/my-listings/page.tsx`, in parallel) and handed down here;
 * switching segments is purely a client-side state change, exactly like the
 * status tabs nested inside each section (`MyListingsManager`/
 * `MyProductsManager`) — no extra request, no flicker, no refetch (Part 15).
 *
 * The URL's `?tab=products` (read once, as `initialSection`, by the server
 * page) is how the "Go to My Products"/"Manage Products" links elsewhere in
 * the app land directly on the Products segment; switching segments here
 * afterward is local state only, not synced back into the URL — this
 * mirrors how the nested status tabs already behave (no query-string
 * round-trip either) and keeps the whole page a single fast, in-memory
 * view over data that's already loaded.
 */
export function SellerDashboard({
  listings,
  products,
  initialSection,
}: {
  listings: ListingRecordWithImages[];
  products: ProductWithContext[];
  initialSection: Section;
}) {
  const [section, setSection] = useState<Section>(initialSection);
  const router = useRouter();

  return (
    <div className="flex flex-col gap-5">
      <Tabs
        value={section}
        onValueChange={(value) => {
          if (!value) return;
          setSection(value as Section);
          // Keeps the URL shareable/bookmarkable (and back/forward-friendly)
          // without ever triggering a server round trip — `listings`/
          // `products` are already both in memory, so this is purely
          // cosmetic history bookkeeping, not a data fetch.
          router.replace(value === "products" ? "/my-listings?tab=products" : "/my-listings", {
            scroll: false,
          });
        }}
      >
        <TabsList className="h-10 w-full sm:w-fit">
          <TabsTrigger value="land" className="gap-1.5 text-sm font-semibold">
            <Sprout className="size-4" aria-hidden="true" />
            Land
            <span className="text-xs font-normal text-muted-foreground">{listings.length}</span>
          </TabsTrigger>
          <TabsTrigger value="products" className="gap-1.5 text-sm font-semibold">
            <Package className="size-4" aria-hidden="true" />
            Products
            <span className="text-xs font-normal text-muted-foreground">{products.length}</span>
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {section === "land" ? (
        listings.length === 0 ? (
          <MyListingsEmptyState />
        ) : (
          <MyListingsManager listings={listings} />
        )
      ) : products.length === 0 ? (
        <MyProductsEmptyState />
      ) : (
        <MyProductsManager products={products} />
      )}
    </div>
  );
}

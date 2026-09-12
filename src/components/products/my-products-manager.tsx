"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";

import { MyProductRow, PRODUCT_STATUS_LABEL } from "@/components/products/my-product-row";
import { buttonVariants } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ProductWithContext } from "@/lib/products/queries";
import type { ProductStatus } from "@/lib/products/types";
import { cn } from "@/lib/utils";

/**
 * Status tabs for the Products section of `/my-listings` (Part 2/11) —
 * deliberately not every `ProductStatus` union member, for the exact same
 * reason `MyListingsManager`'s own `STATUS_TABS` excludes `draft`/
 * `pending`: those are real states in the type/schema (`products.status`
 * reuses the same CHECK constraint as `listings.status`) but no code path
 * in this app ever sets them for a product — `createProductAction` always
 * hard-codes `"published"`, and there is no product moderation queue. A tab
 * for either would always be empty and imply a capability that doesn't
 * exist. `rejected` is likewise excluded — nothing here ever sets it, and
 * unlike listings there's no admin product-moderation flow yet either.
 * `published`/`archived` are the only statuses any real code path assigns
 * (`createProductAction` and `archiveProductAction`/`restoreProductAction`
 * respectively), matching this batch's "don't invent statuses" instruction.
 */
const STATUS_TABS: { value: "all" | ProductStatus; label: string }[] = [
  { value: "all", label: "All" },
  { value: "published", label: PRODUCT_STATUS_LABEL.published },
  { value: "archived", label: PRODUCT_STATUS_LABEL.archived },
];

/**
 * Owns status-tab filtering client-side over the single already-fetched
 * `products` array — mirrors `MyListingsManager` exactly, including why:
 * a seller's own product count is small enough to filter in memory, RLS
 * already guarantees this array only ever contains their own rows, and
 * Archive/Restore need to move a row between tabs the instant the server
 * confirms the change, without re-fetching the whole page.
 */
export function MyProductsManager({
  products: initialProducts,
}: {
  products: ProductWithContext[];
}) {
  const [products, setProducts] = useState(initialProducts);
  const [activeTab, setActiveTab] = useState<"all" | ProductStatus>("all");

  const handleStatusChange = useCallback((productId: string, status: ProductStatus) => {
    setProducts((prev) =>
      prev.map((product) => (product.id === productId ? { ...product, status } : product)),
    );
  }, []);

  const counts = useMemo(() => {
    const result: Record<string, number> = { all: products.length };
    for (const product of products) {
      result[product.status] = (result[product.status] ?? 0) + 1;
    }
    return result;
  }, [products]);

  const visibleTabs = STATUS_TABS.filter(
    (tab) => tab.value === "all" || (counts[tab.value] ?? 0) > 0,
  );
  const filtered =
    activeTab === "all" ? products : products.filter((product) => product.status === activeTab);

  return (
    <div className="flex flex-col gap-4">
      {visibleTabs.length > 1 && (
        <Tabs
          value={activeTab}
          onValueChange={(value) => value && setActiveTab(value as "all" | ProductStatus)}
        >
          <TabsList className="w-full sm:w-fit">
            {visibleTabs.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value} className="gap-1.5">
                {tab.label}
                <span className="text-xs text-muted-foreground">{counts[tab.value] ?? 0}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-12 text-center text-sm text-muted-foreground">
          No {activeTab === "all" ? "" : PRODUCT_STATUS_LABEL[activeTab].toLowerCase() + " "}products here.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((product) => (
            <MyProductRow key={product.id} product={product} onStatusChange={handleStatusChange} />
          ))}
        </div>
      )}
    </div>
  );
}

/** The fully-empty state — no products at all, regardless of status (Part 11). */
export function MyProductsEmptyState() {
  return (
    <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-border py-16 text-center">
      <div className="flex flex-col gap-1">
        <p className="font-medium text-foreground">No agricultural products yet</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          List seeds, fertilizers, tools, equipment supplies, and more.
        </p>
      </div>
      <Link href="/list-product" className={cn(buttonVariants({ variant: "default" }))}>
        List Your Product
      </Link>
    </div>
  );
}

"use client";

import { Package, Sprout, Wrench } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  MyEquipmentServicesEmptyState,
  MyEquipmentServicesManager,
} from "@/components/equipment-services/my-equipment-services-manager";
import { MyListingsEmptyState, MyListingsManager } from "@/components/listings/my-listings-manager";
import { MyProductsEmptyState, MyProductsManager } from "@/components/products/my-products-manager";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { EquipmentServiceWithContext } from "@/lib/equipment-services/queries";
import type { ListingRecordWithImages } from "@/lib/listings/queries";
import type { ProductWithContext } from "@/lib/products/queries";

type Section = "land" | "products" | "equipment-services";

const SECTION_PATH: Record<Section, string> = {
  land: "/my-listings",
  products: "/my-listings?tab=products",
  "equipment-services": "/my-listings?tab=equipment-services",
};

/**
 * `/my-listings`'s top-level information architecture: AgriLand now has
 * three seller categories, Land, Products, and Equipment & Services, and
 * this is the single segmented control that switches between them — never
 * a separate "seller dashboard" page per category. All three arrays are
 * fetched once, up front, by the server page (`/my-listings/page.tsx`, in
 * parallel) and handed down here; switching segments is purely a
 * client-side state change, exactly like the status tabs nested inside
 * each section — no extra request, no flicker, no refetch.
 *
 * The URL's `?tab=products`/`?tab=equipment-services` (read once, as
 * `initialSection`, by the server page) is how "Go to My Products"/
 * "Manage Listings" links elsewhere in the app land directly on the right
 * segment; switching segments here afterward only updates the URL for
 * shareability (`router.replace`, no scroll), never triggers a fetch —
 * `listings`/`products`/`equipmentServices` are already all in memory.
 */
export function SellerDashboard({
  listings,
  products,
  equipmentServices,
  initialSection,
}: {
  listings: ListingRecordWithImages[];
  products: ProductWithContext[];
  equipmentServices: EquipmentServiceWithContext[];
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
          const next = value as Section;
          setSection(next);
          router.replace(SECTION_PATH[next], { scroll: false });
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
          <TabsTrigger value="equipment-services" className="gap-1.5 text-sm font-semibold">
            <Wrench className="size-4" aria-hidden="true" />
            Equipment
            <span className="text-xs font-normal text-muted-foreground">{equipmentServices.length}</span>
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {section === "land" &&
        (listings.length === 0 ? <MyListingsEmptyState /> : <MyListingsManager listings={listings} />)}
      {section === "products" &&
        (products.length === 0 ? <MyProductsEmptyState /> : <MyProductsManager products={products} />)}
      {section === "equipment-services" &&
        (equipmentServices.length === 0 ? (
          <MyEquipmentServicesEmptyState />
        ) : (
          <MyEquipmentServicesManager listings={equipmentServices} />
        ))}
    </div>
  );
}

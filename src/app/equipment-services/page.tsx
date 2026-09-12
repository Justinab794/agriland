import type { Metadata } from "next";
import { Suspense } from "react";

import { EquipmentServiceFilters } from "@/components/equipment-services/equipment-service-filters";
import { EquipmentServiceGrid } from "@/components/equipment-services/equipment-service-grid";
import { EquipmentServiceGridSkeleton } from "@/components/equipment-services/equipment-service-grid-skeleton";
import { EquipmentServiceSearchBar } from "@/components/equipment-services/equipment-service-search-bar";
import { ListEquipmentServiceCtaBanner } from "@/components/equipment-services/list-equipment-service-cta-banner";
import { Container } from "@/components/layout/container";
import { ResumePendingAction } from "@/components/listings/resume-pending-action";
import { equipmentServiceToCardView } from "@/lib/equipment-services/card-view";
import {
  getActiveEquipmentServiceCategories,
  searchPublishedEquipmentServices,
} from "@/lib/equipment-services/queries";
import { parseEquipmentServiceSearchParams } from "@/lib/equipment-services/query-params";
import type { EquipmentServiceCategory, EquipmentServiceListingType } from "@/lib/equipment-services/types";
import { getAuthUser } from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "Equipment & Services",
};

/**
 * `/equipment-services` — the public Equipment & Services marketplace.
 * Real data only: `public.equipment_services` /
 * `public.equipment_service_categories` / `public.equipment_service_images`
 * via `searchPublishedEquipmentServices`, scoped to `status = 'published'`
 * by that query's own filter — RLS independently enforces the same
 * restriction regardless. Browsing requires no authentication; only saving
 * a listing or publishing one gates on sign-in.
 *
 * Mirrors `/products`'s performance structure exactly (see that page's own
 * comment): the shell (hero, search bar, type/category chips, CTA banner)
 * never waits on the listing query — only `EquipmentServiceResults` is
 * async and Suspense-wrapped, keyed by the current filters, with a real
 * skeleton fallback. `EquipmentServiceFilters`'s client-side transition
 * gives instant chip feedback the same way `ProductCategoryFilter` does.
 */
export default async function EquipmentServicesPage({
  searchParams,
}: PageProps<"/equipment-services">) {
  const rawSearchParams = await searchParams;
  const { listingType, categorySlug, query } = parseEquipmentServiceSearchParams(rawSearchParams);

  const [user, equipmentCategories, serviceCategories] = await Promise.all([
    getAuthUser(),
    getActiveEquipmentServiceCategories("equipment").catch((error: unknown) => {
      console.error("EquipmentServicesPage: failed to load equipment categories", error);
      return [] as EquipmentServiceCategory[];
    }),
    getActiveEquipmentServiceCategories("service").catch((error: unknown) => {
      console.error("EquipmentServicesPage: failed to load service categories", error);
      return [] as EquipmentServiceCategory[];
    }),
  ]);
  const isAuthenticated = Boolean(user);

  const categoriesForType = listingType === "service" ? serviceCategories : equipmentCategories;
  const selectedCategory = categorySlug
    ? categoriesForType.find((category) => category.slug === categorySlug)
    : undefined;

  return (
    <>
      <Suspense fallback={null}>
        <ResumePendingAction />
      </Suspense>
      <main className="flex-1 py-4 sm:py-6">
        <Container className="flex flex-col gap-4 sm:gap-5">
          <section className="flex flex-col gap-3 rounded-2xl border border-primary/15 bg-gradient-to-b from-primary/[0.06] to-transparent p-4 sm:gap-4 sm:p-6">
            <div className="flex flex-col gap-1">
              <h1 className="text-xl font-semibold tracking-tight text-balance text-foreground sm:text-2xl">
                Equipment & Services
              </h1>
              <p className="text-xs text-muted-foreground sm:text-sm">
                Tractors, implements, and farm services — for sale or hire, across India.
              </p>
            </div>

            <EquipmentServiceSearchBar searchParams={rawSearchParams} />
          </section>

          <ListEquipmentServiceCtaBanner isAuthenticated={isAuthenticated} />

          <EquipmentServiceFilters
            equipmentCategories={equipmentCategories}
            serviceCategories={serviceCategories}
            selectedType={listingType}
            selectedCategorySlug={categorySlug}
            query={query}
          />

          <Suspense
            key={`${listingType ?? ""}:${categorySlug ?? ""}:${query ?? ""}`}
            fallback={<EquipmentServiceGridSkeleton />}
          >
            <EquipmentServiceResults
              listingType={listingType}
              categoryId={selectedCategory?.id}
              query={query}
              isAuthenticated={isAuthenticated}
              categories={[...equipmentCategories, ...serviceCategories]}
            />
          </Suspense>
        </Container>
      </main>
    </>
  );
}

async function EquipmentServiceResults({
  listingType,
  categoryId,
  query,
  isAuthenticated,
  categories,
}: {
  listingType?: EquipmentServiceListingType;
  categoryId?: string;
  query?: string;
  isAuthenticated: boolean;
  categories: EquipmentServiceCategory[];
}) {
  let listings: ReturnType<typeof equipmentServiceToCardView>[] | null = null;
  try {
    const results = await searchPublishedEquipmentServices({ listingType, categoryId, query }, categories);
    listings = results.map(equipmentServiceToCardView);
  } catch (error) {
    console.error("EquipmentServicesPage: failed to load listings", error);
  }

  if (listings === null) {
    return (
      <div className="rounded-xl border border-dashed border-destructive/40 bg-destructive/5 py-16 text-center text-muted-foreground">
        We couldn&apos;t load listings right now. Please try again shortly.
      </div>
    );
  }

  return <EquipmentServiceGrid listings={listings} isAuthenticated={isAuthenticated} />;
}

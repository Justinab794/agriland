"use client";

import { useRouter } from "next/navigation";
import { useTransition, type MouseEvent } from "react";

import { LISTING_TYPE_LABEL } from "@/lib/equipment-services/format";
import type { EquipmentServiceCategory, EquipmentServiceListingType } from "@/lib/equipment-services/types";
import { cn } from "@/lib/utils";

/**
 * Type (Equipment/Service) + category chips for `/equipment-services`,
 * combined into one component because the two are coupled: category slugs
 * only make sense within one listing type (a "Tractors" chip and a
 * "Ploughing / Tilling" chip should never appear side by side), so
 * changing type always clears any selected category. Mirrors
 * `ProductCategoryFilter`'s client-transition pattern exactly (instant
 * highlight via `useTransition` + `router.push`, real `<a>` elements so
 * modifier-clicks still work, Suspense downstream handles the actual data
 * swap — see `/equipment-services/page.tsx`).
 */
export function EquipmentServiceFilters({
  equipmentCategories,
  serviceCategories,
  selectedType,
  selectedCategorySlug,
  query,
}: {
  equipmentCategories: EquipmentServiceCategory[];
  serviceCategories: EquipmentServiceCategory[];
  selectedType?: EquipmentServiceListingType;
  selectedCategorySlug?: string;
  query?: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function hrefFor(type?: EquipmentServiceListingType, categorySlug?: string): string {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (type) params.set("type", type);
    if (categorySlug) params.set("category", categorySlug);
    const qs = params.toString();
    return qs ? `/equipment-services?${qs}` : "/equipment-services";
  }

  function handleClick(event: MouseEvent<HTMLAnchorElement>, href: string) {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    startTransition(() => {
      router.push(href, { scroll: false });
    });
  }

  const typeChipClass = (active: boolean) =>
    cn(
      "shrink-0 touch-manipulation rounded-full border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all duration-150 sm:text-sm",
      active
        ? "border-primary bg-primary text-primary-foreground shadow-sm"
        : "border-border/80 bg-card text-foreground hover:border-primary/40 hover:bg-primary/5",
      isPending && "opacity-70",
    );

  const categoryChipClass = (active: boolean) =>
    cn(
      "shrink-0 touch-manipulation rounded-full border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-all duration-150 sm:text-sm",
      active
        ? "border-primary bg-primary text-primary-foreground shadow-sm"
        : "border-border/80 bg-card text-foreground hover:border-primary/40 hover:bg-primary/5",
      isPending && "opacity-70",
    );

  const categories = selectedType === "service" ? serviceCategories : equipmentCategories;

  return (
    <div className="flex flex-col gap-2.5">
      <div
        className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:overflow-visible sm:px-0"
        role="list"
        aria-label="Filter by type"
      >
        <a
          href={hrefFor(undefined)}
          onClick={(event) => handleClick(event, hrefFor(undefined))}
          className={typeChipClass(!selectedType)}
          role="listitem"
          aria-current={!selectedType ? "true" : undefined}
        >
          All
        </a>
        <a
          href={hrefFor("equipment")}
          onClick={(event) => handleClick(event, hrefFor("equipment"))}
          className={typeChipClass(selectedType === "equipment")}
          role="listitem"
          aria-current={selectedType === "equipment" ? "true" : undefined}
        >
          {LISTING_TYPE_LABEL.equipment}
        </a>
        <a
          href={hrefFor("service")}
          onClick={(event) => handleClick(event, hrefFor("service"))}
          className={typeChipClass(selectedType === "service")}
          role="listitem"
          aria-current={selectedType === "service" ? "true" : undefined}
        >
          {LISTING_TYPE_LABEL.service}
        </a>
      </div>

      {selectedType && (
        <div
          className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
          role="list"
          aria-label="Filter by category"
        >
          <a
            href={hrefFor(selectedType, undefined)}
            onClick={(event) => handleClick(event, hrefFor(selectedType, undefined))}
            className={categoryChipClass(!selectedCategorySlug)}
            role="listitem"
            aria-current={!selectedCategorySlug ? "true" : undefined}
          >
            All {LISTING_TYPE_LABEL[selectedType]}
          </a>
          {categories.map((category) => (
            <a
              key={category.id}
              href={hrefFor(selectedType, category.slug)}
              onClick={(event) => handleClick(event, hrefFor(selectedType, category.slug))}
              className={categoryChipClass(selectedCategorySlug === category.slug)}
              role="listitem"
              aria-current={selectedCategorySlug === category.slug ? "true" : undefined}
            >
              {category.name}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

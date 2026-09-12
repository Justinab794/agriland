"use client";

import { useRouter } from "next/navigation";
import { useTransition, type MouseEvent } from "react";

import { NEWS_CATEGORIES } from "@/lib/news/categories";
import type { NewsCategorySlug } from "@/lib/news/types";
import { cn } from "@/lib/utils";

/**
 * Category chips for `/news` — mirrors `ProductCategoryFilter`'s/
 * `EquipmentServiceFilters`' client-transition pattern exactly (instant
 * highlight via `useTransition` + `router.push`, real `<a>` elements so
 * modifier-clicks still work, the Suspense boundary in `/news/page.tsx`
 * handles the actual data swap). Category labels only — never a
 * provider-specific category id.
 */
export function NewsCategoryFilter({
  selectedSlug,
  query,
}: {
  selectedSlug: NewsCategorySlug;
  query?: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function hrefFor(slug: NewsCategorySlug): string {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (slug !== "all") params.set("category", slug);
    const qs = params.toString();
    return qs ? `/news?${qs}` : "/news";
  }

  function handleClick(event: MouseEvent<HTMLAnchorElement>, href: string) {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    startTransition(() => {
      router.push(href, { scroll: false });
    });
  }

  const chipClass = (active: boolean) =>
    cn(
      "shrink-0 touch-manipulation rounded-full border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-all duration-150 sm:text-sm",
      active
        ? "border-primary bg-primary text-primary-foreground shadow-sm"
        : "border-border/80 bg-card text-foreground hover:border-primary/40 hover:bg-primary/5",
      isPending && "opacity-70",
    );

  return (
    <div
      className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
      role="list"
      aria-label="Filter by category"
    >
      {NEWS_CATEGORIES.map((category) => (
        <a
          key={category.slug}
          href={hrefFor(category.slug)}
          onClick={(event) => handleClick(event, hrefFor(category.slug))}
          className={chipClass(selectedSlug === category.slug)}
          role="listitem"
          aria-current={selectedSlug === category.slug ? "true" : undefined}
        >
          {category.label}
        </a>
      ))}
    </div>
  );
}

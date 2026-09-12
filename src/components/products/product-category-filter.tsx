"use client";

import { useRouter } from "next/navigation";
import { useTransition, type MouseEvent } from "react";

import type { ProductCategory } from "@/lib/products/types";
import { cn } from "@/lib/utils";

/**
 * Category filter chips for `/products`. A client component (previously
 * plain server-rendered `Link`s) so tapping a chip gets an immediate
 * highlight the instant it's pressed — `useTransition` marks the
 * `router.push` as a transition, so React keeps showing the current chip
 * highlighted as "selected" optimistically while the new URL's data
 * streams in behind the `ProductResults` Suspense boundary in
 * `src/app/products/page.tsx`, instead of the whole page waiting on the
 * network before anything visibly changes.
 *
 * Still real `<a href>` elements under the hood (rendered via a plain
 * anchor, not a `<button>`) so modifier-clicks (open in new tab, middle
 * click) keep working and the chips remain plain links for anyone without
 * JS; only a plain left-click is intercepted to use the transition.
 */
export function ProductCategoryFilter({
  categories,
  selectedSlug,
  query,
}: {
  categories: ProductCategory[];
  selectedSlug?: string;
  query?: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function hrefFor(slug?: string): string {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (slug) params.set("category", slug);
    const qs = params.toString();
    return qs ? `/products?${qs}` : "/products";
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
      <a
        href={hrefFor(undefined)}
        onClick={(event) => handleClick(event, hrefFor(undefined))}
        className={chipClass(!selectedSlug)}
        role="listitem"
        aria-current={!selectedSlug ? "true" : undefined}
      >
        All Categories
      </a>
      {categories.map((category) => (
        <a
          key={category.id}
          href={hrefFor(category.slug)}
          onClick={(event) => handleClick(event, hrefFor(category.slug))}
          className={chipClass(selectedSlug === category.slug)}
          role="listitem"
          aria-current={selectedSlug === category.slug ? "true" : undefined}
        >
          {category.name}
        </a>
      ))}
    </div>
  );
}

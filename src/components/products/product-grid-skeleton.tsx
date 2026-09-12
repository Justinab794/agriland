import { Skeleton } from "@/components/ui/skeleton";

/**
 * Loading placeholder for the `/products` grid — shown inside the Suspense
 * boundary around `ProductResults` (see `src/app/products/page.tsx`) while
 * a category/search change's real data is still loading, so the page shell
 * (hero, search bar, category chips) never has to wait for it. Mirrors
 * `ProductCard`'s own dense-row shape so the swap-in doesn't jump.
 */
export function ProductGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="rounded-xl bg-muted/60 p-2 sm:p-2.5">
      <div className="grid grid-cols-1 gap-2.5 sm:gap-3 lg:grid-cols-2 lg:gap-3.5">
        {Array.from({ length: count }, (_, index) => (
          <div
            key={index}
            className="flex gap-2.5 rounded-lg border border-border/70 bg-card p-2 sm:gap-3 sm:p-2.5"
          >
            <Skeleton className="size-20 shrink-0 rounded-md sm:size-24" />
            <div className="flex flex-1 flex-col justify-center gap-2 py-0.5">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="h-3 w-2/5" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

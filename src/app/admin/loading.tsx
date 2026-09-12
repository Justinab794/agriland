import { Container } from "@/components/layout/container";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Route-level loading UI for `/admin`, shown automatically by Next.js while
 * the page's server-side data fetch (`Promise.allSettled` in `page.tsx`)
 * is in flight. The dashboard itself has no client-side loading state to
 * skeleton — every tab's data is preloaded server-side, by design (see
 * `AdminDashboard`'s doc comment) — so this route-level skeleton is the
 * correct place for it, mirroring the real layout's shape (header, tab
 * bar, metric cards, a few list rows) rather than a bare spinner.
 */
export default function AdminLoading() {
  return (
    <main className="flex-1 py-5 pb-24 sm:py-6 md:pb-8">
      <Container className="mx-auto flex max-w-5xl flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-7 w-24" />
          <Skeleton className="h-4 w-40" />
        </div>

        <div className="flex gap-1.5">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-9 w-20 shrink-0 rounded-lg" />
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 7 }).map((_, index) => (
            <Skeleton key={index} className="h-20 rounded-xl" />
          ))}
        </div>

        <div className="flex flex-col gap-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex gap-3 rounded-xl border border-border/70 p-3">
              <Skeleton className="size-16 shrink-0 rounded-lg" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/3" />
                <Skeleton className="h-3 w-1/4" />
              </div>
            </div>
          ))}
        </div>
      </Container>
    </main>
  );
}

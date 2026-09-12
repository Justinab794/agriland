import type { Metadata } from "next";
import { Suspense } from "react";

import { Container } from "@/components/layout/container";
import { NewsCategoryFilter } from "@/components/news/news-category-filter";
import { NewsGrid } from "@/components/news/news-grid";
import { NewsGridSkeleton } from "@/components/news/news-grid-skeleton";
import { NewsSearchBar } from "@/components/news/news-search-bar";
import { parseNewsSearchParams } from "@/lib/news/query-params";
import { getNewsFeed } from "@/lib/news/service";
import type { NewsCategorySlug } from "@/lib/news/types";

export const metadata: Metadata = {
  title: "Agri News & Tips",
};

/**
 * `/news` — the public Agri News & Tips destination. Real, provider-backed
 * content only: `getNewsFeed()` (see `src/lib/news/service.ts`) fetches
 * from the configured news provider server-side, cached via Next.js's own
 * Data Cache (`fetch(..., { next: { revalidate: 900 } })` in the adapter) —
 * never called from the browser, no API key ever reaches the client.
 *
 * Read-only: there is no publishing/CMS surface here, so unlike
 * `/products`/`/equipment-services` this page needs no auth check at all —
 * every visitor sees the same public feed. "Read article" always opens the
 * original publisher's own URL; AgriLand never reproduces full article
 * text (see `NewsArticle`'s own doc comment).
 *
 * Mirrors `/products`'/`/equipment-services`' performance structure: the
 * shell (hero, search bar, category chips) never waits on the news
 * provider request — only `NewsResults` is async and Suspense-wrapped,
 * keyed by the current filters, with a real skeleton fallback.
 */
export default async function NewsPage({ searchParams }: PageProps<"/news">) {
  const rawSearchParams = await searchParams;
  const { categorySlug, query } = parseNewsSearchParams(rawSearchParams);

  return (
    <main className="flex-1 py-4 sm:py-6">
      <Container className="flex flex-col gap-4 sm:gap-5">
        <section className="flex flex-col gap-3 rounded-2xl border border-primary/15 bg-gradient-to-b from-primary/[0.06] to-transparent p-4 sm:gap-4 sm:p-6">
          <div className="flex flex-col gap-1">
            <h1 className="text-xl font-semibold tracking-tight text-balance text-foreground sm:text-2xl">
              Agri News & Tips
            </h1>
            <p className="text-xs text-muted-foreground sm:text-sm">
              Agriculture news, updates & useful tips
            </p>
          </div>

          <NewsSearchBar searchParams={rawSearchParams} />
        </section>

        <NewsCategoryFilter selectedSlug={categorySlug} query={query} />

        <Suspense key={`${categorySlug}:${query ?? ""}`} fallback={<NewsGridSkeleton />}>
          <NewsResults categorySlug={categorySlug} query={query} />
        </Suspense>
      </Container>
    </main>
  );
}

async function NewsResults({
  categorySlug,
  query,
}: {
  categorySlug: NewsCategorySlug;
  query?: string;
}) {
  const result = await getNewsFeed({ categorySlug, query });

  if (result.status === "unconfigured") {
    return <NewsStateMessage message="News is being configured. Please check back soon." />;
  }
  if (result.status === "error") {
    return <NewsStateMessage message="News is temporarily unavailable. Please try again later." />;
  }

  return <NewsGrid articles={result.articles} />;
}

function NewsStateMessage({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-muted/20 py-14 text-center text-sm text-muted-foreground">
      {message}
    </div>
  );
}

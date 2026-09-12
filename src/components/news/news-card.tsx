import { ArrowUpRight } from "lucide-react";

import { NewsCardImage } from "@/components/news/news-card-image";
import { formatRelativeTime } from "@/lib/messaging/format";
import type { NewsArticle } from "@/lib/news/types";

/**
 * A single News & Tips card — same dense-row shape (small thumbnail on the
 * left, everything else as compact text on the right) as `ProductCard`/
 * `EquipmentServiceCard`, so this feels like the same marketplace, not a
 * generic news reader. Never renders full article text: only the
 * headline, a short provider-supplied snippet, source, and a relative
 * timestamp — "Read article" is the only way to see the rest, and it
 * always opens the original publisher's own URL in a new tab, never an
 * AgriLand-hosted copy.
 */
export function NewsCard({ article }: { article: NewsArticle }) {
  return (
    <div className="flex min-w-0 gap-2.5 overflow-hidden rounded-lg border border-border/70 bg-card p-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md sm:gap-3 sm:p-2.5">
      <div className="relative size-20 shrink-0 overflow-hidden rounded-md bg-muted sm:size-24">
        <NewsCardImage src={article.imageUrl} />
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-1 py-0.5">
        <a
          href={article.sourceUrl}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="line-clamp-2 text-sm font-semibold text-foreground transition-colors hover:text-primary sm:text-base"
        >
          {article.title}
        </a>

        <p className="truncate text-[11px] text-muted-foreground sm:text-xs">
          {article.sourceName} · {formatRelativeTime(article.publishedAt)}
        </p>

        {article.description && (
          <p className="line-clamp-2 text-xs text-muted-foreground">{article.description}</p>
        )}

        <a
          href={article.sourceUrl}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="inline-flex w-fit items-center gap-1 text-xs font-semibold text-primary hover:underline"
        >
          Read article
          <ArrowUpRight className="size-3" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}

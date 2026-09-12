import { Newspaper } from "lucide-react";

import { NewsCard } from "@/components/news/news-card";
import type { NewsArticle } from "@/lib/news/types";

/** Mirrors `EquipmentServiceGrid`'s grid/empty-state/entrance-animation shape exactly. */
export function NewsGrid({
  articles,
  emptyMessage = "No agriculture news found.",
}: {
  articles: NewsArticle[];
  emptyMessage?: string;
}) {
  if (articles.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 py-14 text-center">
        <Newspaper className="size-6 text-muted-foreground/50" aria-hidden="true" />
        <p className="text-sm font-medium text-foreground">No news right now</p>
        <p className="max-w-xs text-sm text-muted-foreground">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-muted/60 p-2 sm:p-2.5">
      <div className="grid grid-cols-1 gap-2.5 sm:gap-3 lg:grid-cols-2 lg:gap-3.5">
        {articles.map((article, index) => (
          <div
            key={article.id}
            className="min-w-0 fill-mode-both animate-in fade-in duration-200"
            style={{ animationDelay: `${Math.min(index, 8) * 20}ms` }}
          >
            <NewsCard article={article} />
          </div>
        ))}
      </div>
    </div>
  );
}

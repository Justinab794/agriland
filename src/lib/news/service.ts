import "server-only";

import { getNewsCategory } from "@/lib/news/categories";
import { getConfiguredNewsProvider } from "@/lib/news/provider";
import type { NewsArticle, NewsCategorySlug, NewsFeedResult } from "@/lib/news/types";

const MAX_USER_QUERY_LENGTH = 100;

/**
 * Strips characters that could break the provider's boolean query syntax
 * (parentheses/quotes) out of raw user search input, and caps its length —
 * the only user-controlled text this server ever forwards to the provider.
 * Country, language, and the category's own query are always chosen
 * server-side from the fixed `NEWS_CATEGORIES` list, never client-supplied.
 */
function sanitizeUserQuery(query: string): string {
  return query.replace(/["()]/g, "").trim().slice(0, MAX_USER_QUERY_LENGTH);
}

/**
 * Builds the actual provider query for one request — a category's own
 * curated query, narrowed further by the user's search term when given.
 * Never concatenates every category's keywords together; exactly one
 * category's query is used per request (see `NEWS_CATEGORIES`'s own doc
 * comment).
 */
function buildProviderQuery(categorySlug: NewsCategorySlug, userQuery?: string): string {
  const category = getNewsCategory(categorySlug);
  if (!userQuery) return category.providerQuery;

  const safeQuery = sanitizeUserQuery(userQuery);
  if (!safeQuery) return category.providerQuery;

  return `${category.providerQuery} AND (${safeQuery})`;
}

/**
 * The "AgriLand news service" the UI actually calls — resolves the
 * requested category to a real provider query, calls the configured
 * provider adapter, and stamps AgriLand's own category onto every
 * returned article (an adapter has no concept of our taxonomy). Never
 * throws: a missing API key or a provider failure both resolve to a
 * typed, non-crashing result the page renders a graceful state for —
 * raw provider errors/stack traces are logged server-side only, never
 * surfaced to the client.
 */
export async function getNewsFeed({
  categorySlug,
  query,
}: {
  categorySlug: NewsCategorySlug;
  query?: string;
}): Promise<NewsFeedResult> {
  const provider = getConfiguredNewsProvider();
  if (!provider) {
    return { status: "unconfigured" };
  }

  try {
    const providerQuery = buildProviderQuery(categorySlug, query);
    const rawArticles = await provider.search({
      query: providerQuery,
      country: "in",
      language: "en",
      max: 15,
    });

    const articles: NewsArticle[] = rawArticles.map((article) => ({
      ...article,
      category: categorySlug,
    }));

    return { status: "ok", articles };
  } catch (error) {
    console.error("getNewsFeed: provider request failed", error);
    return { status: "error" };
  }
}

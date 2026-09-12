import "server-only";

import { createGNewsAdapter } from "@/lib/news/providers/gnews";
import type { NewsArticle } from "@/lib/news/types";

/**
 * The one contract every news provider adapter implements. The UI and
 * `src/lib/news/service.ts` only ever talk to this interface — never a
 * specific provider's SDK, request shape, or response shape. Swapping
 * providers later (a different vendor, or adding a second one) means
 * writing one new file implementing this interface and adding a branch to
 * `getConfiguredNewsProvider()` below; no UI component or page changes.
 */
export interface NewsProviderSearchParams {
  /** The fully-built provider query string — already assembled server-side by `src/lib/news/service.ts` from a fixed category's curated query plus an optional, sanitized user search term. Never raw, unsanitized client input. */
  query: string;
  /** ISO 3166-1 alpha-2, e.g. "in". */
  country?: string;
  /** ISO 639-1, e.g. "en". */
  language?: string;
  max?: number;
}

export interface NewsProviderAdapter {
  readonly name: string;
  /** `category` is intentionally absent from the returned shape — an adapter has no concept of AgriLand's own category taxonomy; the service layer stamps it on afterward from the request it made. */
  search(params: NewsProviderSearchParams): Promise<Omit<NewsArticle, "category">[]>;
}

/**
 * Resolves the configured provider from server-only environment variables
 * — `NEWS_API_KEY`, `NEWS_API_PROVIDER` (defaults to `"gnews"`),
 * `NEWS_API_BASE_URL` (optional override). Returns `null` — never throws —
 * when no API key is configured, so `getNewsFeed()` can render a graceful
 * "not configured" state instead of crashing the page. This is the only
 * place in the codebase that reads these three variables; nothing here is
 * ever exposed to the browser (no `NEXT_PUBLIC_` prefix, `"server-only"`
 * import guard at the top of this file and every adapter).
 */
export function getConfiguredNewsProvider(): NewsProviderAdapter | null {
  const apiKey = process.env.NEWS_API_KEY;
  if (!apiKey) return null;

  const providerName = process.env.NEWS_API_PROVIDER?.trim().toLowerCase() || "gnews";
  const baseUrl = process.env.NEWS_API_BASE_URL?.trim() || undefined;

  switch (providerName) {
    case "gnews":
    default:
      return createGNewsAdapter({ apiKey, baseUrl });
  }
}

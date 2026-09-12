import "server-only";

import type { NewsProviderAdapter, NewsProviderSearchParams } from "@/lib/news/provider";
import type { NewsArticle } from "@/lib/news/types";

/**
 * GNews (gnews.io) adapter — the concrete provider this foundation ships
 * with. Chosen over NewsAPI.org because NewsAPI's free "Developer" tier is
 * explicitly documented as development-only (it blocks requests from
 * non-localhost origins in production), which the product brief
 * specifically warned against assuming was acceptable; GNews has a
 * documented paid tier meant for production use, and a simple, stable
 * response shape. Swapping to a different provider later (NewsData.io,
 * Mediastack, etc.) means writing one more file like this one — see
 * `src/lib/news/provider.ts`'s own doc comment.
 *
 * Response shape per GNews's public API docs (`GET /v4/search`):
 * `{ totalArticles, articles: [{ title, description, content, url, image,
 * publishedAt, source: { name, url } }] }`. Parsed defensively throughout
 * (every field optional-checked) since this is hand-typed against
 * documentation, not a generated client — a provider response should never
 * be able to throw an unhandled exception deep inside this adapter.
 */

const DEFAULT_BASE_URL = "https://gnews.io/api/v4";
const MAX_DESCRIPTION_LENGTH = 220;

interface GNewsSource {
  name?: string;
  url?: string;
}

interface GNewsArticle {
  title?: string;
  description?: string | null;
  url?: string;
  image?: string | null;
  publishedAt?: string;
  source?: GNewsSource;
}

interface GNewsResponse {
  totalArticles?: number;
  articles?: GNewsArticle[];
}

function truncate(value: string | null | undefined, max: number): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max - 1).trimEnd()}…`;
}

function normalizeArticle(article: GNewsArticle & { url: string; title: string }): Omit<NewsArticle, "category"> {
  return {
    id: article.url,
    title: article.title,
    description: truncate(article.description, MAX_DESCRIPTION_LENGTH),
    sourceName: article.source?.name?.trim() || "Unknown source",
    sourceUrl: article.url,
    imageUrl: article.image?.trim() || null,
    publishedAt: article.publishedAt && !Number.isNaN(Date.parse(article.publishedAt))
      ? article.publishedAt
      : new Date().toISOString(),
    language: "en",
    country: "in",
  };
}

export function createGNewsAdapter({
  apiKey,
  baseUrl,
}: {
  apiKey: string;
  baseUrl?: string;
}): NewsProviderAdapter {
  const base = baseUrl || DEFAULT_BASE_URL;

  return {
    name: "gnews",
    async search({ query, country, language, max }: NewsProviderSearchParams) {
      const url = new URL(`${base}/search`);
      url.searchParams.set("q", query);
      url.searchParams.set("lang", language ?? "en");
      url.searchParams.set("country", country ?? "in");
      url.searchParams.set("max", String(max ?? 15));
      url.searchParams.set("sortby", "publishedAt");
      // The API key is only ever attached to this fixed, provider-owned
      // host — never forwarded to, or accepted from, any client-supplied
      // URL. This function is the only code path that ever calls out to
      // gnews.io.
      url.searchParams.set("apikey", apiKey);

      // Next.js Data Cache: identical requests (same category + search
      // term) within the revalidate window are served from cache rather
      // than re-hitting the provider on every page load, keeping provider
      // usage predictable without a separate caching service.
      const response = await fetch(url.toString(), {
        next: { revalidate: 900 },
      });

      if (!response.ok) {
        throw new Error(`GNews request failed with status ${response.status}`);
      }

      const data = (await response.json()) as GNewsResponse;
      const rawArticles = Array.isArray(data.articles) ? data.articles : [];

      return rawArticles
        .filter(
          (article): article is GNewsArticle & { url: string; title: string } =>
            typeof article.url === "string" &&
            article.url.length > 0 &&
            typeof article.title === "string" &&
            article.title.length > 0,
        )
        .map(normalizeArticle);
    },
  };
}

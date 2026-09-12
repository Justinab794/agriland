// ---------------------------------------------------------------------------
// Normalized internal article model — the UI and the news service only ever
// consume this shape, never a raw provider response. Swapping the
// underlying news provider later (see src/lib/news/provider.ts) means
// writing one new adapter that maps its own response into this type; no UI
// component or page needs to change.
//
// Deliberately excludes anything that would let AgriLand reproduce a full
// article: no body/content field exists here at all. `description` is
// whatever short snippet the provider legally supplies for display, capped
// defensively in the adapter — never the article's full text.
// ---------------------------------------------------------------------------

export type NewsCategorySlug =
  | "all"
  | "agriculture"
  | "government-schemes"
  | "market-prices"
  | "weather-climate"
  | "farming-technology"
  | "crops-farming"
  | "livestock"
  | "farming-tips";

export interface NewsCategory {
  slug: NewsCategorySlug;
  label: string;
  /** The curated provider query string for this category — see `src/lib/news/categories.ts`'s own doc comment for why this is a small controlled mapping, not every keyword concatenated together. */
  providerQuery: string;
}

export interface NewsArticle {
  /** A stable, URL-derived identifier — the source URL itself, since providers generally don't issue their own stable article ids. Never used to imply AgriLand hosts the article. */
  id: string;
  title: string;
  /** Short snippet only, whatever the provider supplies for display — never the full article body. `null` when the provider gives none. */
  description: string | null;
  sourceName: string;
  /** The original publisher's URL — every "Read article" action navigates here, never to an AgriLand-hosted copy. */
  sourceUrl: string;
  /** `null` renders a placeholder instead of an `<img>` — third-party images are displayed by reference only, never downloaded/rehosted. */
  imageUrl: string | null;
  /** ISO timestamp. */
  publishedAt: string;
  /** Assigned by AgriLand (which category the caller searched for) — never a provider-specific category id. */
  category: NewsCategorySlug;
  language: string;
  country: string;
}

/**
 * What `getNewsFeed()` (see `src/lib/news/service.ts`) always returns —
 * a discriminated union so the page can render the exact graceful state
 * the product brief calls for, and so a provider failure or missing API
 * key can never surface a raw error/stack trace to the UI.
 */
export type NewsFeedResult =
  | { status: "ok"; articles: NewsArticle[] }
  | { status: "unconfigured" }
  | { status: "error" };

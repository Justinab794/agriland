import type { NewsCategory, NewsCategorySlug } from "@/lib/news/types";

/**
 * The single, centralized source of truth for News & Tips categories — user
 * -facing label + the curated provider query behind it. Every category's
 * query is a small, deliberately-scoped OR-group of representative
 * keywords, not every keyword the product brief lists concatenated
 * together: a provider query has practical length/relevance limits, and a
 * focused query returns more relevant results than a kitchen-sink one.
 * `q="all"` uses its own broader cross-theme query rather than repeating
 * `"agriculture"`'s, so switching to "All" visibly widens the feed instead
 * of silently duplicating one category.
 *
 * Slugs (not opaque provider category ids) are what the URL/UI ever expose
 * — see `src/lib/news/query-params.ts`.
 */
export const NEWS_CATEGORIES: NewsCategory[] = [
  {
    slug: "all",
    label: "All",
    providerQuery:
      '(agriculture OR farming OR farmers OR crops OR mandi OR MSP OR monsoon OR "farm technology" OR dairy OR "farming tips")',
  },
  {
    slug: "agriculture",
    label: "Agriculture",
    providerQuery: '(agriculture OR farming OR farmers OR crops OR "agricultural policy")',
  },
  {
    slug: "government-schemes",
    label: "Government & Schemes",
    providerQuery:
      '("farmer schemes" OR "agriculture ministry" OR "PM-KISAN" OR "agricultural subsidies" OR "farming policy")',
  },
  {
    slug: "market-prices",
    label: "Market & Prices",
    providerQuery: '("crop prices" OR mandi OR "agricultural markets" OR "commodity prices" OR MSP)',
  },
  {
    slug: "weather-climate",
    label: "Weather & Climate",
    providerQuery: '(monsoon OR rainfall OR drought OR "agricultural weather" OR "climate and farming")',
  },
  {
    slug: "farming-technology",
    label: "Farming Technology",
    providerQuery:
      '("agri technology" OR "farm technology" OR "agricultural machinery" OR "precision farming" OR "irrigation technology")',
  },
  {
    slug: "crops-farming",
    label: "Crops & Farming",
    providerQuery:
      '(rice OR wheat OR cotton OR sugarcane OR pulses OR horticulture OR "organic farming")',
  },
  {
    slug: "livestock",
    label: "Livestock",
    providerQuery: '(dairy OR cattle OR poultry OR "livestock farming")',
  },
  {
    slug: "farming-tips",
    label: "Farming Tips",
    providerQuery:
      '("farming tips" OR "crop management" OR "pest management" OR irrigation OR "soil health")',
  },
];

export function getNewsCategory(slug: NewsCategorySlug): NewsCategory {
  return NEWS_CATEGORIES.find((category) => category.slug === slug) ?? NEWS_CATEGORIES[0]!;
}

export function isValidNewsCategorySlug(value: string): value is NewsCategorySlug {
  return NEWS_CATEGORIES.some((category) => category.slug === value);
}

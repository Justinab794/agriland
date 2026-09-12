import { isValidNewsCategorySlug } from "@/lib/news/categories";
import type { NewsCategorySlug } from "@/lib/news/types";

/** Single source of truth for reading `/news` query params — mirrors `parseEquipmentServiceSearchParams` in `src/lib/equipment-services/query-params.ts`. */

export type NewsPageSearchParams = Record<string, string | string[] | undefined>;

export interface ParsedNewsSearchParams {
  categorySlug: NewsCategorySlug;
  query?: string;
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * An unrecognized `?category=` value silently falls back to `"all"` rather
 * than erroring — the only validation this ever needs, since the category
 * is resolved against the fixed `NEWS_CATEGORIES` list, never trusted as
 * free text past that point (see `src/lib/news/service.ts`).
 */
export function parseNewsSearchParams(searchParams: NewsPageSearchParams): ParsedNewsSearchParams {
  const rawCategory = first(searchParams.category);
  return {
    categorySlug: rawCategory && isValidNewsCategorySlug(rawCategory) ? rawCategory : "all",
    query: first(searchParams.q)?.trim() || undefined,
  };
}

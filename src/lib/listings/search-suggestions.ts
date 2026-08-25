"use server";

import { getListingSuggestions, type ListingSuggestionRow } from "@/lib/listings/queries";

const MIN_SUGGESTION_QUERY_LENGTH = 2;
const SUGGESTION_LIMIT = 8;

/**
 * The search bar's autocomplete dropdown (Phase 3H-C) calls this directly
 * from a Client Component — no REST route needed, this *is* the "lightweight
 * server endpoint." Public: no auth check, matching every other public
 * marketplace read (`searchPublishedListings`, `getListingById`, etc.) —
 * search suggestions must work for a signed-out visitor.
 *
 * The caller (`SearchInput`) is responsible for debouncing keystrokes; this
 * only guards against a request slipping through under the minimum length
 * and against a raw Supabase error reaching the dropdown (empty results
 * read the same as "nothing matched", never a thrown error in the UI).
 */
export async function fetchListingSuggestionsAction(
  term: string,
): Promise<ListingSuggestionRow[]> {
  const trimmed = term.trim();
  if (trimmed.length < MIN_SUGGESTION_QUERY_LENGTH) return [];

  try {
    return await getListingSuggestions(trimmed, SUGGESTION_LIMIT);
  } catch (error) {
    console.error("fetchListingSuggestionsAction: getListingSuggestions failed", error);
    return [];
  }
}

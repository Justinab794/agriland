import "server-only";

/**
 * Root-cause fix for the admin dashboard's "shows 0, refresh fixes it" bug.
 *
 * `AdminPage` (`src/app/admin/page.tsx`) already fetches its six sections in
 * parallel via `Promise.allSettled`, so one broken section can't take the
 * rest of the page down — that part was already correct. The actual bug was
 * one level deeper: every section's own data function (`getAdminOverviewStats`,
 * `getAllListingsForAdmin`, etc.) runs its OWN sub-queries through a plain
 * `Promise.all`, and every one of those functions throws on the first
 * sub-query error. A single transient hiccup on any one of the ~15-20
 * Supabase requests a full dashboard load fires (a fresh serverless
 * invocation's first outbound connection is the likeliest moment for that —
 * a refresh a few seconds later usually hits an already-warm connection)
 * was therefore enough to make `unwrap()` in `page.tsx` fall back to that
 * whole section's zero/empty default — exactly the "sometimes 0, refresh
 * fixes it" symptom, with nothing in the UI to explain why.
 *
 * This wraps one Supabase call and retries it once, immediately, if it
 * fails — turning a single transient blip into a self-healing retry within
 * the SAME request, instead of requiring the user to notice and refresh. It
 * does not swallow a persistent failure: if the retry also fails, the exact
 * same `{ data, error }` (or `{ count, error }`) shape the caller already
 * checks (`if (error) throw error`) comes back unchanged, so a genuinely
 * broken query still surfaces (via the existing `console.error` in
 * `unwrap()`) rather than being silently hidden.
 *
 * Deliberately generic over the whole response shape (not just `data`)
 * rather than destructuring `data`/`error` out into separate generic
 * parameters — Supabase's response type is a discriminated union
 * (`data` present XOR `error` present), and re-assembling it through two
 * separate generics loses that relationship, which is what was causing
 * spurious "possibly null" errors at every call site. Passing the whole
 * response straight through preserves it exactly, so every existing
 * `if (error) throw error` call site narrows `data`/`count` afterward
 * exactly as it did before this wrapper existed.
 */
export async function withRetry<R extends { error: unknown }>(
  run: () => PromiseLike<R>,
  label: string,
): Promise<R> {
  const first = await run();
  if (!first.error) return first;

  console.error(`admin data fetch: "${label}" failed once, retrying`, first.error);
  return run();
}

/** Same helper, named for count-style (`{ count, error }`) responses — call sites read more clearly this way, but the behavior is identical to `withRetry`. */
export const withRetryCount = withRetry;

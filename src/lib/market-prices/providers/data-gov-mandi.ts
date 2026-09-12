import "server-only";

import type {
  CommodityFetchResult,
  MarketPriceProviderAdapter,
  RawMandiRecord,
} from "@/lib/market-prices/provider";

/**
 * data.gov.in adapter for "Current Daily Price of Various Commodities from
 * Various Markets (Mandi)" (resource id `9ef84268-d588-465a-a308-a864a43d0070`),
 * published by the Ministry of Agriculture and Farmers Welfare / Directorate
 * of Marketing & Inspection via the AGMARKNET Portal. This is the official,
 * primary Government of India source for this data — verified live during
 * this feature's Phase 1 research, not assumed from documentation alone.
 *
 * Confirmed by direct API calls against `https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070`:
 * - Response shape: `{ total, count, limit, offset, records: [...] }`.
 * - Exact record field names: `state`, `district`, `market`, `commodity`,
 *   `variety`, `grade`, `arrival_date` (`DD/MM/YYYY`), `min_price`,
 *   `max_price`, `modal_price`.
 * - `filters[commodity]=<value>` narrows results server-side (verified: an
 *   unfiltered call returned `total: 13058`; `filters[commodity]=Wheat`
 *   returned `total: 508`, every record's `commodity` field equal to
 *   "Wheat").
 * - The publicly documented sample/demo key is real but capped at 10
 *   records per request regardless of the requested `limit`, and is
 *   aggressively rate-limited (`{"error":"Rate limit exceeded"}` after a
 *   handful of rapid calls) — confirmed live. A personal, free, self-service
 *   API key (registered at data.gov.in, generated from "My Account") is
 *   required for this feature to return meaningful coverage in practice;
 *   see `AGMARKNET_API_KEY` in `.env.example`.
 * - No documented numeric rate limit is published for this specific
 *   endpoint (unlike e.g. api.data.gov's `X-RateLimit-*` headers) — the
 *   429 behavior above is the only concrete evidence available, which is
 *   exactly why this feature fetches once per commodity per cache window
 *   (see the `next.revalidate` below) rather than per page view.
 * - License: Government Open Data License – India (GODL-India) — see the
 *   attribution rendered alongside this data in the UI.
 *
 * Data-correctness audit (post-launch, pre-push): the API documents no
 * `sort`/`order_by` parameter, and none was found to exist by testing —
 * there is no confirmed guarantee that a single request's first page is
 * the most recent data. Paging 100 live Onion records (10 pages of the
 * demo key's forced 10-per-page cap) showed every one dated the same day,
 * with states interleaved in no discernible date order — consistent with
 * "no guaranteed ordering," not proof of one. `fetchByCommodity` below
 * therefore pages via `offset` until it has collected the provider's own
 * reported `total` for that commodity (i.e. the *complete* current record
 * set, not a partial window), bounded by `MAX_RECORDS_PER_COMMODITY` as a
 * safety ceiling — this makes "pick the max `arrival_date`" correct by
 * construction instead of dependent on an unverified sort order. Every
 * one of this feature's 13 curated commodities has a verified total of
 * 9–591 records (see `src/lib/market-prices/commodities.ts`), so with
 * `PAGE_SIZE` below this is typically exactly one request per commodity
 * per 30-minute cache window, not "per page view" — each page is its own
 * `next.revalidate`-cached URL, so repeat homepage/`/market-prices` loads
 * within the window cost zero additional upstream requests, exactly as
 * before.
 */

const BASE_URL = "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070";
/**
 * Third audit finding: a real, personal, registered key honors a large
 * requested `limit` in full — confirmed live: `limit=1000` against Onion
 * (591 real records that day) returned `count: 591` in one single request,
 * not silently capped the way the shared public demo key was (that key
 * forced 10 records/request regardless of what was asked, which is why the
 * original pagination design used a conservative page size). Matching this
 * to `MAX_RECORDS_PER_COMMODITY` means every one of this feature's 13
 * curated commodities — all verified between 9 and roughly 600 records —
 * now completes in exactly one request instead of up to ~6 paginated ones,
 * cutting both total request count and the request-pacing latency
 * (`waitForRequestSlot` below) by the same factor. The pagination loop
 * itself is unchanged and still pages further if a commodity's `total`
 * ever exceeds this in the future — nothing here assumes a single request
 * always suffices, it just no longer artificially forces extra ones today.
 */
const PAGE_SIZE = 1000;

/**
 * Third audit finding, corrected: an earlier version of this fix paced
 * *every* outgoing request through a blanket minimum-interval gate,
 * unconditionally, before each `fetch()` call. That was wrong — live
 * testing against `next start` (production mode) showed it added its full
 * delay even when Next's Data Cache would have served the request from
 * cache with zero real network I/O, since the gate has no way to know in
 * advance whether a given `fetch()` will hit cache or network. That made
 * every page load pay rate-limiting-avoidance latency even when nothing
 * was actually being rate-limited.
 *
 * The corrected approach only reacts to an actual 429, with a short bounded
 * retry-with-backoff — cache hits and ordinary successful requests pay no
 * artificial delay at all; only a request that genuinely gets rate-limited
 * waits, and only that one request.
 */
const MAX_RETRIES_ON_RATE_LIMIT = 2;
const RETRY_BACKOFF_MS = 800;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

interface DataGovMandiRecord {
  state?: string;
  district?: string;
  market?: string;
  commodity?: string;
  variety?: string;
  grade?: string;
  arrival_date?: string;
  min_price?: number | string;
  max_price?: number | string;
  modal_price?: number | string;
}

interface DataGovMandiResponse {
  records?: DataGovMandiRecord[];
  total?: number;
}

function toNumber(value: number | string | undefined): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string") {
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function normalizeRecord(record: DataGovMandiRecord): RawMandiRecord | null {
  const state = record.state?.trim();
  const district = record.district?.trim();
  const market = record.market?.trim();
  const commodity = record.commodity?.trim();
  const arrivalDate = record.arrival_date?.trim();
  const minPrice = toNumber(record.min_price);
  const maxPrice = toNumber(record.max_price);
  const modalPrice = toNumber(record.modal_price);

  // Defensive, field-by-field validation — this is hand-typed against a
  // live government API response, not a generated client, so a malformed
  // or partial record must be dropped rather than ever propagate a NaN or
  // an empty label into the UI.
  if (!state || !district || !market || !commodity || !arrivalDate) return null;
  if (minPrice === null || maxPrice === null || modalPrice === null) return null;

  return {
    state,
    district,
    market,
    commodity,
    variety: record.variety?.trim() || "",
    grade: record.grade?.trim() || "",
    arrivalDate,
    minPrice,
    maxPrice,
    modalPrice,
  };
}

async function fetchPage({
  apiKey,
  sourceValue,
  offset,
}: {
  apiKey: string;
  sourceValue: string;
  offset: number;
}): Promise<{ records: RawMandiRecord[]; total: number }> {
  const url = new URL(BASE_URL);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", String(PAGE_SIZE));
  url.searchParams.set("offset", String(offset));
  url.searchParams.set("filters[commodity]", sourceValue);
  // The API key is only ever attached to this fixed, government-owned
  // host — never forwarded to, or accepted from, any client-supplied URL.
  // This function is the only code path that ever calls out to
  // api.data.gov.in.
  url.searchParams.set("api-key", apiKey);

  // Next.js Data Cache: each distinct (commodity, offset) URL within the
  // revalidate window is served from cache instead of re-hitting the
  // upstream government API on every page load — the same mechanism
  // src/lib/news/providers/gnews.ts already relies on. If a background
  // revalidation fetch fails once the window has passed, Next continues
  // serving the last successfully cached response rather than an error,
  // which is exactly the "stale data over no data" behavior this feature
  // needs. A cache hit resolves this `fetch()` with zero real network I/O
  // and zero retry logic below ever running.
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url.toString(), {
      next: { revalidate: 1800 },
    });

    if (response.ok) {
      const data = (await response.json()) as DataGovMandiResponse;
      const rawRecords = Array.isArray(data.records) ? data.records : [];
      const records = rawRecords
        .map(normalizeRecord)
        .filter((record): record is RawMandiRecord => record !== null);
      return { records, total: typeof data.total === "number" ? data.total : records.length };
    }

    if (response.status === 429 && attempt < MAX_RETRIES_ON_RATE_LIMIT) {
      await sleep(RETRY_BACKOFF_MS * (attempt + 1));
      continue;
    }

    throw new Error(
      `data.gov.in mandi price request failed for commodity "${sourceValue}" (offset ${offset}) with status ${response.status}`,
    );
  }
}

export function createDataGovMandiAdapter({ apiKey }: { apiKey: string }): MarketPriceProviderAdapter {
  return {
    name: "data-gov-mandi",
    /**
     * Pages through `offset` until either the provider's own reported
     * `total` for this commodity has been fully collected, or `maxRecords`
     * (the safety ceiling — see `getMarketPrices`'s `MAX_RECORDS_PER_COMMODITY`)
     * is reached — see this file's own "Data-correctness audit" comment
     * for why fetching the complete current set, not a single partial
     * page, is what makes picking the max `arrival_date` correct.
     *
     * `complete` in the returned result is the honest signal of whether
     * that actually happened: `true` only if every record the API reports
     * for this commodity right now was retrieved. A later page 429ing (or
     * any other mid-pagination failure) still returns whatever was
     * collected so far — real records, never fabricated — but flags
     * `complete: false` so the caller (see `getMarketPrices`) knows this
     * fragment cannot be trusted to contain the true latest `arrival_date`
     * and must not be used to compute one.
     */
    async fetchByCommodity(sourceValue: string, maxRecords: number): Promise<CommodityFetchResult> {
      const collected: RawMandiRecord[] = [];
      let total = Number.POSITIVE_INFINITY;

      while (collected.length < total && collected.length < maxRecords) {
        let page;
        try {
          page = await fetchPage({ apiKey, sourceValue, offset: collected.length });
        } catch (error) {
          // A later page failing (e.g. a rate limit hit mid-pagination) still
          // leaves whatever was already collected usable for logging/
          // diagnostics, but never as a basis for "the latest price" — see
          // this function's own doc comment on `complete`. The very first
          // page failing throws normally (collected is empty), which the
          // service layer already treats as this commodity's fetch having
          // failed outright (see getMarketPrices's Promise.allSettled).
          if (collected.length === 0) throw error;
          console.error(
            `data-gov-mandi: pagination stopped early for "${sourceValue}" after ${collected.length}/${total === Number.POSITIVE_INFINITY ? "?" : total} records — treating as incomplete`,
            error,
          );
          return { records: collected, complete: false };
        }

        total = page.total;
        if (page.records.length === 0) break; // no more pages, regardless of what `total` claims
        collected.push(...page.records);
      }

      // `complete` is judged against the *raw* collected count (before the
      // exact-match filter below) — the API's own `total` counts every
      // substring match (e.g. "Onion" + "Onion Green"), so comparing an
      // already-filtered count against it would make `complete` false
      // forever even once every real record has genuinely been seen.
      const complete = collected.length >= total;
      if (!complete) {
        console.error(
          `data-gov-mandi: only collected ${collected.length}/${total} records for "${sourceValue}" before hitting the ${maxRecords}-record safety ceiling — treating as incomplete`,
        );
      }

      // Third audit finding (commodity expansion): `filters[commodity]`
      // does *substring* matching, not exact matching — confirmed live:
      // `filters[commodity]=Onion` silently included ~180 real
      // "Onion Green" records alongside genuine "Onion" ones, and
      // `filters[commodity]=Areca Nut` matched an unrelated commodity
      // ("Ground Nut Seed") entirely. Every record is re-verified here
      // against the exact `sourceValue` we asked for before being handed
      // back — a record whose own `commodity` field doesn't match exactly
      // is dropped rather than mislabeled as the requested commodity.
      const exactMatches = collected.filter((record) => record.commodity === sourceValue);
      return { records: exactMatches.slice(0, maxRecords), complete };
    },
  };
}

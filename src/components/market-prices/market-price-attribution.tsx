import { ExternalLink } from "lucide-react";

import { MARKET_PRICE_SOURCE_URL } from "@/lib/market-prices/normalize";

/** Small, unobtrusive attribution line — shared by the homepage section and `/market-prices` (GODL-India license requires attribution to the source; see Phase 1 research notes in `providers/data-gov-mandi.ts`). Deliberately plain text sizing, not a badge or callout. */
export function MarketPriceAttribution() {
  return (
    <a
      href={MARKET_PRICE_SOURCE_URL}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1 text-[11px] text-muted-foreground/80 hover:text-muted-foreground hover:underline"
    >
      Source: Government of India — AGMARKNET
      <ExternalLink className="size-3" aria-hidden="true" />
    </a>
  );
}

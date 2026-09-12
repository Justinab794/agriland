/** Formats an INR amount using Indian digit grouping — mandi prices are always whole-rupee-range per-quintal figures, never large enough to need `src/lib/listings/format.ts`'s Lakh/Crore compaction. */
export function formatMandiPrice(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

/** `YYYY-MM-DD` -> "12 Sep 2026". */
export function formatMandiDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/** Today's date as `YYYY-MM-DD`, in UTC — matched against a price's own `priceDate` (also UTC-parsed, see `parseArrivalDate`) to decide "Updated today" vs. "Latest available: …". */
export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

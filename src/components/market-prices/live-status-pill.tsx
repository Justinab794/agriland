/**
 * "Updated today" / "Latest available: …" status pill, shared by the
 * homepage section and `/market-prices`. The pulsing dot only ever renders
 * when `isLive` (i.e. the record's own `priceDate` really is today — see
 * `getLatestPriceDate`/`todayIsoDate` in the callers) — showing a "live"
 * pulse next to stale data would be dishonest, so a non-today freshness
 * label renders as plain text instead.
 *
 * The pulse itself is Tailwind's stock `animate-ping` (a growing, fading
 * ring behind a solid dot — the standard "live" indicator pattern), tuned
 * to an ~1.8s cycle via an arbitrary duration rather than accepting a
 * flashier default. `globals.css` already forces
 * `animation-duration: 0.01ms` on every element under
 * `prefers-reduced-motion: reduce`, so this automatically respects it
 * without any extra code here.
 */
export function LiveStatusPill({ label, isLive }: { label: string; isLive: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
      {isLive && (
        <span className="relative flex size-1.5" aria-hidden="true">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75 [animation-duration:1.8s]" />
          <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
        </span>
      )}
      {label}
    </span>
  );
}

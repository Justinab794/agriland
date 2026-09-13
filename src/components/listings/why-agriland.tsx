import { Handshake, MapPinned, Sprout, Users2 } from "lucide-react";

/**
 * Short, truthful labels only — no long descriptive sentences (strict
 * corrective pass). Deliberately does NOT copy the reference's "Verified
 * Listings" wording: this app has no listing verification/approval step
 * (see CLAUDE.md — "Listings do not require manual admin approval or
 * verification"), so that label would be a false functional claim. These
 * four instead restate the app's own real, existing value props (direct
 * owner contact, land-only focus, location/size search, no middlemen) as
 * short labels instead of full sentences.
 */
const VALUES = [
  { icon: Handshake, label: "Direct Owner Contact" },
  { icon: Sprout, label: "Land-Focused Listings" },
  { icon: MapPinned, label: "Search by Location" },
  { icon: Users2, label: "No Middlemen" },
];

export function WhyAgriLand() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
      {VALUES.map(({ icon: Icon, label }) => (
        <div
          key={label}
          className="flex flex-col items-center gap-1.5 rounded-xl bg-primary/5 px-2 py-3 text-center sm:py-4"
        >
          <span className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Icon className="size-4.5" aria-hidden="true" />
          </span>
          <span className="text-xs leading-tight font-semibold text-foreground sm:text-sm">
            {label}
          </span>
        </div>
      ))}
    </div>
  );
}

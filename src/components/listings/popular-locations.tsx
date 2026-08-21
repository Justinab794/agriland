import { MapPin } from "lucide-react";
import Link from "next/link";

export function PopularLocations({ states }: { states: string[] }) {
  if (states.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-3">
      {states.map((state) => (
        <Link
          key={state}
          href={`/listings?state=${encodeURIComponent(state)}`}
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        >
          <MapPin className="size-3.5" aria-hidden="true" />
          {state}
        </Link>
      ))}
    </div>
  );
}

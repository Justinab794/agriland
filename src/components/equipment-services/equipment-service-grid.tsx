import { SearchX } from "lucide-react";

import { EquipmentServiceCard } from "@/components/equipment-services/equipment-service-card";
import type { EquipmentServiceCardView } from "@/lib/equipment-services/card-view";

/** Mirrors `ProductGrid`'s grid/empty-state/entrance-animation shape exactly. */
export function EquipmentServiceGrid({
  listings,
  isAuthenticated,
  emptyMessage = "No equipment or services match your search yet. Try a different category or search term.",
}: {
  listings: EquipmentServiceCardView[];
  isAuthenticated: boolean;
  emptyMessage?: string;
}) {
  if (listings.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 py-14 text-center">
        <SearchX className="size-6 text-muted-foreground/50" aria-hidden="true" />
        <p className="text-sm font-medium text-foreground">No matching listings</p>
        <p className="max-w-xs text-sm text-muted-foreground">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-muted/60 p-2 sm:p-2.5">
      <div className="grid grid-cols-1 gap-2.5 sm:gap-3 lg:grid-cols-2 lg:gap-3.5">
        {listings.map((listing, index) => (
          <div
            key={listing.id}
            className="min-w-0 fill-mode-both animate-in fade-in duration-200"
            style={{ animationDelay: `${Math.min(index, 8) * 20}ms` }}
          >
            <EquipmentServiceCard listing={listing} isAuthenticated={isAuthenticated} />
          </div>
        ))}
      </div>
    </div>
  );
}

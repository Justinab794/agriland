import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { EquipmentServicePageSearchParams } from "@/lib/equipment-services/query-params";

/** Search bar for `/equipment-services` — mirrors `ProductSearchBar`'s plain, server-renderable GET-form shape exactly. */
export function EquipmentServiceSearchBar({
  searchParams,
}: {
  searchParams: EquipmentServicePageSearchParams;
}) {
  const preserved = Object.entries(searchParams).filter(([key]) => key !== "q");

  return (
    <form
      action="/equipment-services"
      method="get"
      className="flex w-full items-center gap-2 rounded-full bg-card p-2 shadow-md ring-1 ring-primary/15"
    >
      <Search className="ml-2 size-4 shrink-0 text-muted-foreground sm:size-5" aria-hidden="true" />
      <Input
        name="q"
        defaultValue={typeof searchParams.q === "string" ? searchParams.q : ""}
        placeholder="Search tractors, ploughing, rental…"
        aria-label="Search equipment or services"
        className="h-9 flex-1 border-none bg-transparent text-sm shadow-none focus-visible:ring-0"
      />
      {preserved.map(([key, value]) =>
        (Array.isArray(value) ? value : [value]).map(
          (single, index) =>
            single !== undefined && (
              <input key={`${key}-${index}`} type="hidden" name={key} value={single} />
            ),
        ),
      )}
      <Button
        type="submit"
        size="icon-lg"
        className="shrink-0 touch-manipulation rounded-full"
        aria-label="Search"
      >
        <Search className="size-4" aria-hidden="true" />
      </Button>
    </form>
  );
}

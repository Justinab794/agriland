"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";

import { MyEquipmentServiceRow } from "@/components/equipment-services/my-equipment-service-row";
import { buttonVariants } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EQUIPMENT_SERVICE_STATUS_LABEL } from "@/lib/equipment-services/format";
import type { EquipmentServiceWithContext } from "@/lib/equipment-services/queries";
import type { EquipmentServiceStatus } from "@/lib/equipment-services/types";
import { cn } from "@/lib/utils";

/**
 * Status tabs for the Equipment & Services section of `/my-listings` —
 * deliberately not every `EquipmentServiceStatus` union member, same
 * reasoning as `MyProductsManager`'s own `STATUS_TABS`: `draft`/`pending`/
 * `rejected` are real states in the type/schema but no code path in this
 * app ever sets them — `createEquipmentServiceAction` always hard-codes
 * `"published"`, and there is no moderation queue. `published`/`archived`
 * are the only statuses any real code path assigns.
 */
const STATUS_TABS: { value: "all" | EquipmentServiceStatus; label: string }[] = [
  { value: "all", label: "All" },
  { value: "published", label: EQUIPMENT_SERVICE_STATUS_LABEL.published },
  { value: "archived", label: EQUIPMENT_SERVICE_STATUS_LABEL.archived },
];

/** Owns status-tab filtering client-side over the single already-fetched `listings` array — mirrors `MyProductsManager` exactly. */
export function MyEquipmentServicesManager({
  listings: initialListings,
}: {
  listings: EquipmentServiceWithContext[];
}) {
  const [listings, setListings] = useState(initialListings);
  const [activeTab, setActiveTab] = useState<"all" | EquipmentServiceStatus>("all");

  const handleStatusChange = useCallback((listingId: string, status: EquipmentServiceStatus) => {
    setListings((prev) =>
      prev.map((listing) => (listing.id === listingId ? { ...listing, status } : listing)),
    );
  }, []);

  const counts = useMemo(() => {
    const result: Record<string, number> = { all: listings.length };
    for (const listing of listings) {
      result[listing.status] = (result[listing.status] ?? 0) + 1;
    }
    return result;
  }, [listings]);

  const visibleTabs = STATUS_TABS.filter(
    (tab) => tab.value === "all" || (counts[tab.value] ?? 0) > 0,
  );
  const filtered =
    activeTab === "all" ? listings : listings.filter((listing) => listing.status === activeTab);

  return (
    <div className="flex flex-col gap-4">
      {visibleTabs.length > 1 && (
        <Tabs
          value={activeTab}
          onValueChange={(value) => value && setActiveTab(value as "all" | EquipmentServiceStatus)}
        >
          <TabsList className="w-full sm:w-fit">
            {visibleTabs.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value} className="gap-1.5">
                {tab.label}
                <span className="text-xs text-muted-foreground">{counts[tab.value] ?? 0}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-12 text-center text-sm text-muted-foreground">
          No {activeTab === "all" ? "" : EQUIPMENT_SERVICE_STATUS_LABEL[activeTab].toLowerCase() + " "}listings here.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((listing) => (
            <MyEquipmentServiceRow key={listing.id} listing={listing} onStatusChange={handleStatusChange} />
          ))}
        </div>
      )}
    </div>
  );
}

/** The fully-empty state — no equipment/service listings at all, regardless of status. */
export function MyEquipmentServicesEmptyState() {
  return (
    <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-border py-16 text-center">
      <div className="flex flex-col gap-1">
        <p className="font-medium text-foreground">No equipment or services listed yet</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          List a tractor, implement, or a farm service like ploughing or transport.
        </p>
      </div>
      <Link href="/list-equipment-service" className={cn(buttonVariants({ variant: "default" }))}>
        List Your Equipment or Service
      </Link>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";

import { MyListingRow, STATUS_LABEL } from "@/components/listings/my-listing-row";
import { buttonVariants } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ListingRecordWithImages } from "@/lib/listings/queries";
import type { ListingStatus } from "@/lib/listings/types";
import { cn } from "@/lib/utils";

/**
 * Status tabs (Phase 4A) — deliberately not every `ListingStatus` union
 * member. `draft` and `pending` are real states in the type/schema but
 * nothing in the app ever sets them (there's no draft-save feature, and V1
 * has no approval queue — see CLAUDE.md's "no manual approval" decision);
 * a tab for either would always be empty and imply a capability that
 * doesn't exist. `published`, `archived`, and `rejected` are the only
 * statuses any code path actually assigns today (`createListingAction`,
 * `archiveListing`, and the admin reject action, respectively), so those
 * are exactly what's offered here, per the batch's "don't invent
 * statuses" instruction.
 */
const STATUS_TABS: { value: "all" | ListingStatus; label: string }[] = [
  { value: "all", label: "All" },
  { value: "published", label: STATUS_LABEL.published },
  { value: "archived", label: STATUS_LABEL.archived },
  { value: "rejected", label: STATUS_LABEL.rejected },
];

/**
 * Owns the status-tab filtering client-side, over the single already-fetched
 * `listings` array (see `/my-listings/page.tsx`) — switching tabs never
 * triggers a new request; the whole point of fetching every status once is
 * that a seller's own listing count is small enough to filter in memory,
 * and RLS already guarantees this array only ever contains their own rows.
 *
 * The fetched array becomes local state (Phase 4C), not just a prop read
 * directly: Archive/Restore (see `listing-lifecycle-actions.tsx`, wired via
 * `MyListingRow`'s `onStatusChange`) need to move a listing between tabs the
 * instant the server confirms the change, without a `router.refresh()`
 * round trip re-fetching this whole page. `handleStatusChange` only ever
 * applies a status the corresponding server action already confirmed —
 * never a client-side guess.
 */
export function MyListingsManager({
  listings: initialListings,
}: {
  listings: ListingRecordWithImages[];
}) {
  const [listings, setListings] = useState(initialListings);
  const [activeTab, setActiveTab] = useState<"all" | ListingStatus>("all");

  const handleStatusChange = useCallback((listingId: string, status: ListingStatus) => {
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
          onValueChange={(value) => value && setActiveTab(value as "all" | ListingStatus)}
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
          No {activeTab === "all" ? "" : STATUS_LABEL[activeTab].toLowerCase() + " "}listings here.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((listing) => (
            <MyListingRow key={listing.id} listing={listing} onStatusChange={handleStatusChange} />
          ))}
        </div>
      )}
    </div>
  );
}

/** The fully-empty state — no listings at all, regardless of status. */
export function MyListingsEmptyState() {
  return (
    <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-border py-16 text-center">
      <p className="text-muted-foreground">You haven&apos;t listed any land yet.</p>
      <Link href="/list-your-land" className={cn(buttonVariants({ variant: "default" }))}>
        List Your Land
      </Link>
    </div>
  );
}

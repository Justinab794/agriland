"use client";

import { Inbox, Sprout } from "lucide-react";
import { useCallback, useMemo, useState } from "react";

import { AdminModerationActions } from "@/components/admin/admin-moderation-actions";
import { AdminRecordCard } from "@/components/admin/admin-record-card";
import { AdminRecordThumbnail } from "@/components/admin/admin-record-thumbnail";
import { AdminSearchInput } from "@/components/admin/admin-search-input";
import { AdminStatusBadge } from "@/components/admin/admin-status-badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  adminArchiveListingAction,
  adminDeleteListingAction,
  adminHideListingAction,
  adminRestoreListingAction,
} from "@/lib/admin/land-actions";
import type { AdminListingRow } from "@/lib/admin/types";
import { formatInrCompact } from "@/lib/listings/format";
import { cn } from "@/lib/utils";

const STATUS_LABEL: Record<AdminListingRow["status"], string> = {
  draft: "Draft",
  pending: "Pending",
  published: "Published",
  archived: "Archived",
  rejected: "Hidden",
};

/**
 * Admin Land tab (Pre-Launch Admin Foundation, Part 3) — browses every land
 * listing regardless of status (fetched once via the service-role client
 * in `/admin/page.tsx`, filtered client-side the same way
 * `MyListingsManager` filters a seller's own listings; the marketplace's
 * current scale — dozens of rows — makes this simple approach the right
 * one for now, same tradeoff noted for the dashboard's own tab pattern).
 */
export function AdminLandManager({ listings: initialListings }: { listings: AdminListingRow[] }) {
  const [listings, setListings] = useState(initialListings);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | AdminListingRow["status"]>("all");

  const handleStatusChange = useCallback(
    (id: string, status: AdminListingRow["status"]) => {
      setListings((prev) => prev.map((row) => (row.id === id ? { ...row, status } : row)));
    },
    [],
  );

  const handleDeleted = useCallback((id: string) => {
    setListings((prev) => prev.filter((row) => row.id !== id));
  }, []);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return listings.filter((row) => {
      if (statusFilter !== "all" && row.status !== statusFilter) return false;
      if (query && !row.title.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [listings, search, statusFilter]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <AdminSearchInput value={search} onChange={setSearch} placeholder="Search by title…" />
        <Select value={statusFilter} onValueChange={(value) => value && setStatusFilter(value as typeof statusFilter)}>
          <SelectTrigger size="sm" className="w-32 shrink-0 sm:w-40">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {Object.entries(STATUS_LABEL).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <p className="text-xs text-muted-foreground">
        {filtered.length} of {listings.length} listing{listings.length === 1 ? "" : "s"}
      </p>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
          <Inbox className="size-5 text-muted-foreground/50" aria-hidden="true" />
          No land listings found.
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {filtered.map((row) => (
            <AdminRecordCard
              key={row.id}
              titleHref={`/listings/view/${row.id}`}
              title={row.title}
              thumbnail={
                <AdminRecordThumbnail src={row.coverImageUrl} alt={row.title} fallbackIcon={Sprout} />
              }
              status={<AdminStatusBadge status={row.status} />}
              metaLines={[
                row.ownerDisplayName ?? "Unnamed owner",
                `${row.district}, ${row.state}`,
                formatInrCompact(row.price),
              ]}
              actions={
                <>
                  <a
                    href={`/listings/view/${row.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mr-auto")}
                  >
                    View
                  </a>
                  <AdminModerationActions
                    id={row.id}
                    status={row.status}
                    itemLabel="Listing"
                    onArchive={adminArchiveListingAction}
                    onRestore={adminRestoreListingAction}
                    onHide={adminHideListingAction}
                    onDelete={adminDeleteListingAction}
                    onStatusChange={handleStatusChange}
                    onDeleted={handleDeleted}
                  />
                </>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}

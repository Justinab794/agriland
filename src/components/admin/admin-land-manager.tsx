"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";

import { AdminModerationActions } from "@/components/admin/admin-moderation-actions";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by title…"
          className="sm:max-w-xs"
        />
        <Select value={statusFilter} onValueChange={(value) => value && setStatusFilter(value as typeof statusFilter)}>
          <SelectTrigger className="w-full sm:w-40">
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
        <div className="rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
          No listings match.
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {filtered.map((row) => (
            <div key={row.id} className="flex flex-col gap-2 rounded-lg border border-border/80 px-3 py-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{row.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {row.ownerDisplayName ?? "Unnamed owner"} · {row.district}, {row.state} ·{" "}
                    {new Date(row.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <Badge variant="secondary" className="shrink-0">
                  {STATUS_LABEL[row.status]}
                </Badge>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link
                  href={`/listings/view/${row.id}`}
                  target="_blank"
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                >
                  View
                </Link>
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
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

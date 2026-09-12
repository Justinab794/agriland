"use client";

import { Inbox, Wrench } from "lucide-react";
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
  adminArchiveEquipmentServiceAction,
  adminDeleteEquipmentServiceAction,
  adminHideEquipmentServiceAction,
  adminRestoreEquipmentServiceAction,
} from "@/lib/admin/equipment-service-actions";
import type { AdminEquipmentServiceRow } from "@/lib/admin/types";
import { formatInrCompact } from "@/lib/listings/format";
import { cn } from "@/lib/utils";

const STATUS_LABEL: Record<AdminEquipmentServiceRow["status"], string> = {
  draft: "Draft",
  pending: "Pending",
  published: "Published",
  archived: "Archived",
  rejected: "Hidden",
};

const TYPE_LABEL: Record<AdminEquipmentServiceRow["listingType"], string> = {
  equipment: "Equipment",
  service: "Service",
};

/** Admin Equipment & Services tab — see `AdminLandManager`'s doc comment for the fetch-once/filter-client-side reasoning. */
export function AdminEquipmentManager({
  listings: initialListings,
}: {
  listings: AdminEquipmentServiceRow[];
}) {
  const [listings, setListings] = useState(initialListings);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | AdminEquipmentServiceRow["status"]>("all");
  const [typeFilter, setTypeFilter] = useState<"all" | AdminEquipmentServiceRow["listingType"]>("all");

  const handleStatusChange = useCallback(
    (id: string, status: AdminEquipmentServiceRow["status"]) => {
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
      if (typeFilter !== "all" && row.listingType !== typeFilter) return false;
      if (query && !row.title.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [listings, search, statusFilter, typeFilter]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <AdminSearchInput value={search} onChange={setSearch} placeholder="Search by title…" />
        <Select value={statusFilter} onValueChange={(value) => value && setStatusFilter(value as typeof statusFilter)}>
          <SelectTrigger size="sm" className="w-28 shrink-0 sm:w-36">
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
        <Select value={typeFilter} onValueChange={(value) => value && setTypeFilter(value as typeof typeFilter)}>
          <SelectTrigger size="sm" className="w-28 shrink-0 sm:w-36">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            {Object.entries(TYPE_LABEL).map(([value, label]) => (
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
          No equipment or services found.
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {filtered.map((row) => (
            <AdminRecordCard
              key={row.id}
              titleHref={`/equipment-services/${row.id}`}
              title={row.title}
              thumbnail={
                <AdminRecordThumbnail src={row.coverImageUrl} alt={row.title} fallbackIcon={Wrench} />
              }
              status={<AdminStatusBadge status={row.status} />}
              metaLines={[
                row.ownerDisplayName ?? "Unnamed owner",
                `${TYPE_LABEL[row.listingType]} · ${row.categoryName}`,
                ...(row.priceAmount !== null ? [formatInrCompact(row.priceAmount)] : []),
              ]}
              actions={
                <>
                  <a
                    href={`/equipment-services/${row.id}`}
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
                    onArchive={adminArchiveEquipmentServiceAction}
                    onRestore={adminRestoreEquipmentServiceAction}
                    onHide={adminHideEquipmentServiceAction}
                    onDelete={adminDeleteEquipmentServiceAction}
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

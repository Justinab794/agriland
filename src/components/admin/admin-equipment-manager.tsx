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
  adminArchiveEquipmentServiceAction,
  adminDeleteEquipmentServiceAction,
  adminHideEquipmentServiceAction,
  adminRestoreEquipmentServiceAction,
} from "@/lib/admin/equipment-service-actions";
import type { AdminEquipmentServiceRow } from "@/lib/admin/types";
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
        <Select value={typeFilter} onValueChange={(value) => value && setTypeFilter(value as typeof typeFilter)}>
          <SelectTrigger className="w-full sm:w-40">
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
                    {row.ownerDisplayName ?? "Unnamed owner"} · {TYPE_LABEL[row.listingType]} ·{" "}
                    {row.categoryName} · {new Date(row.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <Badge variant="secondary" className="shrink-0">
                  {STATUS_LABEL[row.status]}
                </Badge>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link
                  href={`/equipment-services/${row.id}`}
                  target="_blank"
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                >
                  View
                </Link>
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
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

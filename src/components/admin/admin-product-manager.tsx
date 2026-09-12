"use client";

import { Inbox, Package } from "lucide-react";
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
  adminArchiveProductAction,
  adminDeleteProductAction,
  adminHideProductAction,
  adminRestoreProductAction,
} from "@/lib/admin/product-actions";
import type { AdminProductRow } from "@/lib/admin/types";
import { formatInrCompact } from "@/lib/listings/format";
import { cn } from "@/lib/utils";

const STATUS_LABEL: Record<AdminProductRow["status"], string> = {
  draft: "Draft",
  pending: "Pending",
  published: "Published",
  archived: "Archived",
  rejected: "Hidden",
};

/** Admin Products tab — see `AdminLandManager`'s doc comment for the fetch-once/filter-client-side reasoning. */
export function AdminProductManager({ products: initialProducts }: { products: AdminProductRow[] }) {
  const [products, setProducts] = useState(initialProducts);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | AdminProductRow["status"]>("all");

  const categories = useMemo(
    () => Array.from(new Set(initialProducts.map((row) => row.categoryName))).sort(),
    [initialProducts],
  );
  const [categoryFilter, setCategoryFilter] = useState<"all" | string>("all");

  const handleStatusChange = useCallback((id: string, status: AdminProductRow["status"]) => {
    setProducts((prev) => prev.map((row) => (row.id === id ? { ...row, status } : row)));
  }, []);

  const handleDeleted = useCallback((id: string) => {
    setProducts((prev) => prev.filter((row) => row.id !== id));
  }, []);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((row) => {
      if (statusFilter !== "all" && row.status !== statusFilter) return false;
      if (categoryFilter !== "all" && row.categoryName !== categoryFilter) return false;
      if (query && !row.title.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [products, search, statusFilter, categoryFilter]);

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
        <Select value={categoryFilter} onValueChange={(value) => value && setCategoryFilter(value)}>
          <SelectTrigger size="sm" className="w-28 shrink-0 sm:w-36">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {categories.map((category) => (
              <SelectItem key={category} value={category}>
                {category}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <p className="text-xs text-muted-foreground">
        {filtered.length} of {products.length} product{products.length === 1 ? "" : "s"}
      </p>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
          <Inbox className="size-5 text-muted-foreground/50" aria-hidden="true" />
          No products found.
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {filtered.map((row) => (
            <AdminRecordCard
              key={row.id}
              titleHref={`/products/${row.id}`}
              title={row.title}
              thumbnail={
                <AdminRecordThumbnail src={row.coverImageUrl} alt={row.title} fallbackIcon={Package} />
              }
              status={<AdminStatusBadge status={row.status} />}
              metaLines={[
                row.vendorDisplayName ?? "Unnamed vendor",
                row.categoryName,
                formatInrCompact(row.price),
              ]}
              actions={
                <>
                  <a
                    href={`/products/${row.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mr-auto")}
                  >
                    View
                  </a>
                  <AdminModerationActions
                    id={row.id}
                    status={row.status}
                    itemLabel="Product"
                    onArchive={adminArchiveProductAction}
                    onRestore={adminRestoreProductAction}
                    onHide={adminHideProductAction}
                    onDelete={adminDeleteProductAction}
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

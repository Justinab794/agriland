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
  adminArchiveProductAction,
  adminDeleteProductAction,
  adminHideProductAction,
  adminRestoreProductAction,
} from "@/lib/admin/product-actions";
import type { AdminProductRow } from "@/lib/admin/types";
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
        <Select value={categoryFilter} onValueChange={(value) => value && setCategoryFilter(value)}>
          <SelectTrigger className="w-full sm:w-40">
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
        <div className="rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
          No products match.
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {filtered.map((row) => (
            <div key={row.id} className="flex flex-col gap-2 rounded-lg border border-border/80 px-3 py-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{row.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {row.vendorDisplayName ?? "Unnamed vendor"} · {row.categoryName} ·{" "}
                    {new Date(row.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <Badge variant="secondary" className="shrink-0">
                  {STATUS_LABEL[row.status]}
                </Badge>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link
                  href={`/products/${row.id}`}
                  target="_blank"
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                >
                  View
                </Link>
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
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type ContentStatus = "draft" | "pending" | "published" | "rejected" | "archived";

const STATUS_CONFIG: Record<ContentStatus, { label: string; className: string; dotClassName: string }> = {
  draft: {
    label: "Draft",
    className: "border-transparent bg-muted text-muted-foreground",
    dotClassName: "bg-muted-foreground/50",
  },
  pending: {
    label: "Pending",
    className: "border-transparent bg-muted text-muted-foreground",
    dotClassName: "bg-muted-foreground/50",
  },
  published: {
    label: "Published",
    className: "border-transparent bg-primary/10 text-primary dark:bg-primary/20",
    dotClassName: "bg-primary",
  },
  archived: {
    label: "Archived",
    className: "border-transparent bg-secondary text-secondary-foreground",
    dotClassName: "bg-secondary-foreground/50",
  },
  rejected: {
    label: "Hidden",
    className: "border-transparent bg-destructive/10 text-destructive",
    dotClassName: "bg-destructive",
  },
};

/**
 * One consistent, compact status pill for Land/Product/Equipment admin
 * cards — a small leading dot plus label, reusing the existing `Badge`
 * primitive's sizing/radius so it stays visually consistent with every
 * other badge in the app; only the color mapping is admin-specific.
 */
export function AdminStatusBadge({ status, className }: { status: ContentStatus; className?: string }) {
  const config = STATUS_CONFIG[status];
  return (
    <Badge className={cn("gap-1 px-1.5 font-medium", config.className, className)}>
      <span className={cn("size-1.5 shrink-0 rounded-full", config.dotClassName)} aria-hidden="true" />
      {config.label}
    </Badge>
  );
}

/** Same visual language, for a suspended/active user — kept separate since it's a different underlying boolean, not the 5-value content status enum. */
export function AdminUserStatusBadge({ isSuspended }: { isSuspended: boolean }) {
  return (
    <Badge
      className={cn(
        "gap-1 px-1.5 font-medium",
        isSuspended
          ? "border-transparent bg-destructive/10 text-destructive"
          : "border-transparent bg-primary/10 text-primary dark:bg-primary/20",
      )}
    >
      <span
        className={cn("size-1.5 shrink-0 rounded-full", isSuspended ? "bg-destructive" : "bg-primary")}
        aria-hidden="true"
      />
      {isSuspended ? "Suspended" : "Active"}
    </Badge>
  );
}

"use client";

import { RotateCcw, ShieldOff, Users as UsersIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { AdminSearchInput } from "@/components/admin/admin-search-input";
import { AdminUserStatusBadge } from "@/components/admin/admin-status-badge";
import { useToast } from "@/components/feedback/toast-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { adminRestoreUserAction, adminSuspendUserDirectAction } from "@/lib/admin/user-actions";
import type { AdminUserRow } from "@/lib/admin/types";

/**
 * Admin Users tab — browse/search real users (see `getAllUsersForAdmin`'s
 * doc comment for the "profiles ∪ suspended" roster boundary and why
 * `auth.users`/email/phone are never touched here). Suspend/restore both
 * one-click-with-confirm (suspension is a meaningful action worth a pause,
 * unlike the content Archive/Hide actions, which are lower-stakes and
 * instantly reversible from the same row).
 */
export function AdminUsersManager({ users: initialUsers }: { users: AdminUserRow[] }) {
  const [users, setUsers] = useState(initialUsers);
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return users;
    return users.filter((user) => (user.displayName ?? "").toLowerCase().includes(query));
  }, [users, search]);

  function handleSuspendChange(userId: string, isSuspended: boolean) {
    setUsers((prev) => prev.map((user) => (user.id === userId ? { ...user, isSuspended } : user)));
  }

  return (
    <div className="flex flex-col gap-3">
      <AdminSearchInput value={search} onChange={setSearch} placeholder="Search by display name…" />

      <p className="text-xs text-muted-foreground">
        {filtered.length} of {users.length} user{users.length === 1 ? "" : "s"}
      </p>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
          <UsersIcon className="size-5 text-muted-foreground/50" aria-hidden="true" />
          No users found.
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {filtered.map((user) => (
            <UserRow key={user.id} user={user} onSuspendChange={handleSuspendChange} />
          ))}
        </div>
      )}
    </div>
  );
}

function UserRow({
  user,
  onSuspendChange,
}: {
  user: AdminUserRow;
  onSuspendChange: (userId: string, isSuspended: boolean) => void;
}) {
  const { showToast } = useToast();
  const [pending, setPending] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  async function handleSuspend() {
    setPending(true);
    const result = await adminSuspendUserDirectAction(user.id);
    setPending(false);
    if (result.ok) {
      setConfirmOpen(false);
      onSuspendChange(user.id, true);
      showToast("User suspended.");
    } else {
      showToast(result.message);
    }
  }

  async function handleRestore() {
    setPending(true);
    const result = await adminRestoreUserAction(user.id);
    setPending(false);
    if (result.ok) {
      onSuspendChange(user.id, false);
      showToast("User restored.");
    } else {
      showToast(result.message);
    }
  }

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border/70 bg-card p-2.5 shadow-sm ring-1 ring-foreground/5 sm:flex-row sm:items-center sm:justify-between sm:p-3">
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <p className="truncate text-sm font-semibold text-foreground">
            {user.displayName ?? "Unnamed user"}
          </p>
          <AdminUserStatusBadge isSuspended={user.isSuspended} />
        </div>
        <p className="text-xs text-muted-foreground">
          {user.listingCount} land · {user.productCount} products · {user.equipmentServiceCount}{" "}
          equipment/services
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        {user.isSuspended ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={handleRestore}
            className="gap-1.5 text-muted-foreground"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            Restore
          </Button>
        ) : (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={() => setConfirmOpen(true)}
            className="gap-1.5 text-destructive hover:text-destructive"
          >
            <ShieldOff className="size-3.5" aria-hidden="true" />
            Suspend
          </Button>
        )}
      </div>

      <Dialog open={confirmOpen} onOpenChange={(next) => !pending && setConfirmOpen(next)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Suspend this user?</DialogTitle>
            <DialogDescription>
              They won&apos;t be able to create or edit listings, products, or equipment/service
              listings, or send messages, until restored. Existing enquiries and content stay
              exactly as they are.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirmOpen(false)} disabled={pending}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={handleSuspend} disabled={pending}>
              {pending ? "Suspending…" : "Suspend User"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

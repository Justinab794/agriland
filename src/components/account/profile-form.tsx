"use client";

import { useActionState } from "react";

import { SubmitButton } from "@/components/auth/submit-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { initialUpdateProfileActionState } from "@/lib/profiles/action-state";
import { updateProfileAction } from "@/lib/profiles/actions";

/**
 * `initialDisplayName` isn't fixed for this component's lifetime: a
 * successful save calls `revalidatePath("/account")`, which re-runs the
 * server-rendered `AccountPage` and passes a *new* `initialDisplayName`
 * into this already-mounted client component — without a full page
 * reload/remount. The `<Input>` below is intentionally uncontrolled
 * (`defaultValue`, not `value`) so the user's in-progress typing is never
 * fought by React on every keystroke; but an uncontrolled input's initial
 * value is only ever supposed to be set once, at mount. Giving it
 * `key={initialDisplayName}` turns "the same instance's initial value
 * silently changed underneath it" (Base UI's warning) into "a fresh
 * instance was born with this initial value" (fine) — the value shown
 * never visibly changes, since a save always resolves to the value the
 * user just submitted.
 */
export function ProfileForm({ initialDisplayName }: { initialDisplayName: string | null }) {
  const [state, formAction] = useActionState(
    updateProfileAction,
    initialUpdateProfileActionState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="displayName">Public display name</Label>
        <Input
          // Remounts (rather than mutates) the input whenever the server's
          // value legitimately changes — see the comment above the
          // component for why this is required, not cosmetic.
          key={initialDisplayName ?? ""}
          id="displayName"
          name="displayName"
          required
          maxLength={80}
          defaultValue={initialDisplayName ?? ""}
          placeholder="e.g. Ramesh Gowda"
        />
        <p className="text-xs text-muted-foreground">
          Shown to buyers on your listings — only once you have at least one
          published listing.
        </p>
      </div>

      {state.status === "error" && (
        <Alert variant="destructive">
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}
      {state.status === "success" && (
        <Alert>
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}

      <SubmitButton variant="outline" className="w-full" pendingText="Saving…">
        Save display name
      </SubmitButton>
    </form>
  );
}

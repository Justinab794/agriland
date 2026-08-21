import type { ComponentProps } from "react";

import { SubmitButton } from "@/components/auth/submit-button";
import { signOutAction } from "@/lib/auth/actions";

/**
 * Server Component: a plain `<form>` posting to the `signOutAction` Server
 * Action. No client JS boundary needed here — only the button inside needs
 * to be a Client Component (for pending state).
 */
export function SignOutButton(
  props: Omit<ComponentProps<typeof SubmitButton>, "pendingText" | "children">,
) {
  return (
    <form action={signOutAction}>
      <SubmitButton pendingText="Signing out…" {...props}>
        Sign out
      </SubmitButton>
    </form>
  );
}

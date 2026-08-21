"use client";

import { useCallback } from "react";

import { useAuthModal } from "@/components/auth/auth-modal-provider";
import type { PendingAction } from "@/lib/auth/pending-action";

/**
 * Shared gate for any account-specific action (bookmark, contact owner,
 * reveal phone, list your land). If the visitor is already authenticated,
 * runs the action immediately; otherwise opens the auth modal and, if a
 * `pendingAction` is given, resumes that action automatically after a
 * successful login (see `ResumePendingAction`).
 */
export function useRequireAuth() {
  const { openAuthModal } = useAuthModal();

  return useCallback(
    (
      isAuthenticated: boolean,
      onAuthenticated: () => void,
      pendingAction?: PendingAction,
      /** Explicit post-auth destination, for actions that navigate to a different route (see `AuthModalProvider`). */
      redirectTo?: string,
    ) => {
      if (isAuthenticated) {
        onAuthenticated();
        return;
      }
      openAuthModal({ mode: "login", pendingAction, redirectTo });
    },
    [openAuthModal],
  );
}

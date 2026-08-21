"use client";

import type { ReactNode } from "react";

import { AuthModalProvider } from "@/components/auth/auth-modal-provider";
import { ToastProvider } from "@/components/feedback/toast-provider";
import { MobileMenuProvider } from "@/components/layout/mobile-menu-provider";
import { BookmarksProvider } from "@/lib/listings/bookmarks-store";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <BookmarksProvider>
        <AuthModalProvider>
          <MobileMenuProvider>{children}</MobileMenuProvider>
        </AuthModalProvider>
      </BookmarksProvider>
    </ToastProvider>
  );
}

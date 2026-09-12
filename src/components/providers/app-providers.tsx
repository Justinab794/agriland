"use client";

import type { ReactNode } from "react";

import { AuthModalProvider } from "@/components/auth/auth-modal-provider";
import { ToastProvider } from "@/components/feedback/toast-provider";
import { MobileMenuProvider } from "@/components/layout/mobile-menu-provider";
import { SavedEquipmentServicesProvider } from "@/lib/equipment-services/saved-store";
import { BookmarksProvider } from "@/lib/listings/bookmarks-store";
import { SavedProductsProvider } from "@/lib/products/saved-products-store";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <BookmarksProvider>
        <SavedProductsProvider>
          <SavedEquipmentServicesProvider>
            <AuthModalProvider>
              <MobileMenuProvider>{children}</MobileMenuProvider>
            </AuthModalProvider>
          </SavedEquipmentServicesProvider>
        </SavedProductsProvider>
      </BookmarksProvider>
    </ToastProvider>
  );
}

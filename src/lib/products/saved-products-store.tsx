"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

import { saveProductAction, unsaveProductAction } from "@/lib/products/saved-actions";
import { createClient } from "@/lib/supabase/client";

/**
 * Saved-products equivalent of `src/lib/listings/bookmarks-store.tsx` —
 * same real-time optimistic-toggle shape, minus that file's mock-listing
 * half (every product id is a real `products.id`, there's no mock product
 * data to disambiguate against). A parallel store, not a shared one:
 * product ids and listing ids are both plain uuids, so a single merged
 * store would have no reliable way to tell "this uuid is a listing" from
 * "this uuid is a product" apart, and would risk querying the wrong table
 * entirely (`saved_listings` vs `saved_products`).
 */
interface SavedProductsContextValue {
  isSaved: (productId: string) => boolean;
  /** Resolves to the new state (true = now saved), or throws with a user-friendly message on failure. */
  toggleSaved: (productId: string) => Promise<boolean>;
  isPending: (productId: string) => boolean;
}

const SavedProductsContext = createContext<SavedProductsContextValue | null>(null);

export function SavedProductsProvider({ children }: { children: ReactNode }) {
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;

    async function loadSavedProductIds() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || cancelled) return;

      const { data, error } = await supabase
        .from("saved_products")
        .select("product_id")
        .eq("user_id", user.id);
      if (cancelled || error) return;

      setSavedIds((current) => {
        const next = new Set(current);
        for (const row of data) next.add(row.product_id);
        return next;
      });
    }

    void loadSavedProductIds();
    return () => {
      cancelled = true;
    };
  }, []);

  const isSaved = useCallback((productId: string) => savedIds.has(productId), [savedIds]);
  const isPending = useCallback((productId: string) => pendingIds.has(productId), [pendingIds]);

  const toggleSaved = useCallback(
    async (productId: string): Promise<boolean> => {
      if (pendingIds.has(productId)) {
        return !savedIds.has(productId);
      }

      const wasSaved = savedIds.has(productId);
      const willBeSaved = !wasSaved;

      setPendingIds((current) => new Set(current).add(productId));
      setSavedIds((current) => {
        const next = new Set(current);
        if (willBeSaved) next.add(productId);
        else next.delete(productId);
        return next;
      });

      try {
        const result = willBeSaved
          ? await saveProductAction(productId)
          : await unsaveProductAction(productId);

        if (!result.ok) {
          setSavedIds((current) => {
            const next = new Set(current);
            if (willBeSaved) next.delete(productId);
            else next.add(productId);
            return next;
          });
          throw new Error(result.message);
        }

        return willBeSaved;
      } finally {
        setPendingIds((current) => {
          const next = new Set(current);
          next.delete(productId);
          return next;
        });
      }
    },
    [savedIds, pendingIds],
  );

  return (
    <SavedProductsContext.Provider value={{ isSaved, toggleSaved, isPending }}>
      {children}
    </SavedProductsContext.Provider>
  );
}

export function useSavedProducts(): SavedProductsContextValue {
  const context = useContext(SavedProductsContext);
  if (!context) {
    throw new Error("useSavedProducts must be used within a SavedProductsProvider");
  }
  return context;
}

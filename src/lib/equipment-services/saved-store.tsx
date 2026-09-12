"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

import { saveEquipmentServiceAction, unsaveEquipmentServiceAction } from "@/lib/equipment-services/saved-actions";
import { createClient } from "@/lib/supabase/client";

/**
 * Saved-equipment/services equivalent of `src/lib/products/saved-products-store.tsx`
 * — same real-time optimistic-toggle shape. A parallel store, not a shared
 * one: listing ids, product ids, and land-listing ids are all plain uuids
 * with no reliable way to tell apart, so a single merged store would risk
 * querying the wrong table entirely.
 */
interface SavedEquipmentServicesContextValue {
  isSaved: (listingId: string) => boolean;
  /** Resolves to the new state (true = now saved), or throws with a user-friendly message on failure. */
  toggleSaved: (listingId: string) => Promise<boolean>;
  isPending: (listingId: string) => boolean;
}

const SavedEquipmentServicesContext = createContext<SavedEquipmentServicesContextValue | null>(null);

export function SavedEquipmentServicesProvider({ children }: { children: ReactNode }) {
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;

    async function loadSavedIds() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || cancelled) return;

      const { data, error } = await supabase
        .from("saved_equipment_services")
        .select("listing_id")
        .eq("user_id", user.id);
      if (cancelled || error) return;

      setSavedIds((current) => {
        const next = new Set(current);
        for (const row of data) next.add(row.listing_id);
        return next;
      });
    }

    void loadSavedIds();
    return () => {
      cancelled = true;
    };
  }, []);

  const isSaved = useCallback((listingId: string) => savedIds.has(listingId), [savedIds]);
  const isPending = useCallback((listingId: string) => pendingIds.has(listingId), [pendingIds]);

  const toggleSaved = useCallback(
    async (listingId: string): Promise<boolean> => {
      if (pendingIds.has(listingId)) {
        return !savedIds.has(listingId);
      }

      const wasSaved = savedIds.has(listingId);
      const willBeSaved = !wasSaved;

      setPendingIds((current) => new Set(current).add(listingId));
      setSavedIds((current) => {
        const next = new Set(current);
        if (willBeSaved) next.add(listingId);
        else next.delete(listingId);
        return next;
      });

      try {
        const result = willBeSaved
          ? await saveEquipmentServiceAction(listingId)
          : await unsaveEquipmentServiceAction(listingId);

        if (!result.ok) {
          setSavedIds((current) => {
            const next = new Set(current);
            if (willBeSaved) next.delete(listingId);
            else next.add(listingId);
            return next;
          });
          throw new Error(result.message);
        }

        return willBeSaved;
      } finally {
        setPendingIds((current) => {
          const next = new Set(current);
          next.delete(listingId);
          return next;
        });
      }
    },
    [savedIds, pendingIds],
  );

  return (
    <SavedEquipmentServicesContext.Provider value={{ isSaved, toggleSaved, isPending }}>
      {children}
    </SavedEquipmentServicesContext.Provider>
  );
}

export function useSavedEquipmentServices(): SavedEquipmentServicesContextValue {
  const context = useContext(SavedEquipmentServicesContext);
  if (!context) {
    throw new Error("useSavedEquipmentServices must be used within a SavedEquipmentServicesProvider");
  }
  return context;
}

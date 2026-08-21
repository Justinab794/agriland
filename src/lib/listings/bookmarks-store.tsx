"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import { saveListingAction, unsaveListingAction } from "@/lib/listings/bookmark-actions";
import { createClient } from "@/lib/supabase/client";

const STORAGE_KEY = "agriland:bookmarked-listings";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Real listings are identified by their uuid `id`; mock listings by a slug — never both. */
function isRealListingKey(key: string): boolean {
  return UUID_PATTERN.test(key);
}

/**
 * Bookmarks for real listings are backed by `public.saved_listings`
 * (Phase 2D) — see `src/lib/listings/bookmark-actions.ts`. Mock listings
 * (still used by the legacy `/listings/[slug]` route) keep the original
 * device-only localStorage persistence below; there's no real `listings`
 * row for a mock slug to reference, so they can never be saved server-side.
 * Both live behind the same `useBookmarks()` API so callers don't need to
 * know which kind of key they're passing.
 */

// ---------------------------------------------------------------------------
// Mock-listing half — localStorage, unchanged from the pre-Phase-2D design.
// ---------------------------------------------------------------------------

type Listener = () => void;

const mockListeners = new Set<Listener>();
let cachedMockSlugs: string[] = [];
let mockCacheInitialized = false;

function readMockSlugsFromStorage(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function writeMockSlugsToStorage(slugs: string[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(slugs));
  } catch {
    // Storage unavailable/full — in-memory state still updates for this session.
  }
}

function getMockSnapshot(): string[] {
  if (!mockCacheInitialized) {
    cachedMockSlugs = readMockSlugsFromStorage();
    mockCacheInitialized = true;
  }
  return cachedMockSlugs;
}

// A stable, module-level reference — useSyncExternalStore requires
// getServerSnapshot to return the same value on every call.
const EMPTY_SNAPSHOT: string[] = [];

function getMockServerSnapshot(): string[] {
  return EMPTY_SNAPSHOT;
}

function subscribeMock(listener: Listener): () => void {
  mockListeners.add(listener);
  return () => mockListeners.delete(listener);
}

function setMockSlugs(next: string[]): void {
  cachedMockSlugs = next;
  mockCacheInitialized = true;
  writeMockSlugsToStorage(next);
  mockListeners.forEach((listener) => listener());
}

function toggleMockSlug(slug: string): boolean {
  const current = getMockSnapshot();
  const willBeBookmarked = !current.includes(slug);
  const next = willBeBookmarked
    ? [...current, slug]
    : current.filter((existing) => existing !== slug);
  setMockSlugs(next);
  return willBeBookmarked;
}

// ---------------------------------------------------------------------------
// Real-listing half — Supabase-backed (Phase 2D).
// ---------------------------------------------------------------------------

interface BookmarksContextValue {
  isBookmarked: (key: string) => boolean;
  /** Resolves to the new state (true = now bookmarked), or throws with a user-friendly message on failure. */
  toggleBookmark: (key: string) => Promise<boolean>;
  /** True while a save/unsave request for this key is in flight — use to disable the button and avoid duplicate requests. */
  isPending: (key: string) => boolean;
  /**
   * False until the initial real-listing saved-ids fetch resolves (or
   * confirms there's no session). A consumer that already has an
   * authoritative server-fetched list (e.g. `/saved`) should trust its own
   * data over `isBookmarked()` while this is false, to avoid a false
   * "nothing saved" flash before this store catches up.
   */
  loaded: boolean;
}

const BookmarksContext = createContext<BookmarksContextValue | null>(null);

export function BookmarksProvider({ children }: { children: ReactNode }) {
  const bookmarkedMockSlugs = useSyncExternalStore(
    subscribeMock,
    getMockSnapshot,
    getMockServerSnapshot,
  );
  const [realBookmarkedIds, setRealBookmarkedIds] = useState<Set<string>>(new Set());
  const [pendingKeys, setPendingKeys] = useState<Set<string>>(new Set());
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadSavedListingIds() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        if (!cancelled) setLoaded(true);
        return;
      }
      if (cancelled) return;

      const { data, error } = await supabase
        .from("saved_listings")
        .select("listing_id")
        .eq("user_id", user.id);
      if (cancelled) return;
      if (error) {
        setLoaded(true);
        return;
      }

      // Merge rather than overwrite: a toggle that already landed while
      // this fetch was in flight must not be clobbered by a stale result.
      setRealBookmarkedIds((current) => {
        const next = new Set(current);
        for (const row of data) next.add(row.listing_id);
        return next;
      });
      setLoaded(true);
    }

    void loadSavedListingIds();
    return () => {
      cancelled = true;
    };
  }, []);

  const isBookmarked = useCallback(
    (key: string) =>
      isRealListingKey(key) ? realBookmarkedIds.has(key) : bookmarkedMockSlugs.includes(key),
    [realBookmarkedIds, bookmarkedMockSlugs],
  );

  const isPending = useCallback((key: string) => pendingKeys.has(key), [pendingKeys]);

  const toggleBookmark = useCallback(
    async (key: string): Promise<boolean> => {
      if (!isRealListingKey(key)) {
        return toggleMockSlug(key);
      }

      if (pendingKeys.has(key)) {
        // Already in flight — report the state it's heading toward rather
        // than starting a second, duplicate request.
        return !realBookmarkedIds.has(key);
      }

      const wasBookmarked = realBookmarkedIds.has(key);
      const willBeBookmarked = !wasBookmarked;

      setPendingKeys((current) => new Set(current).add(key));
      setRealBookmarkedIds((current) => {
        const next = new Set(current);
        if (willBeBookmarked) next.add(key);
        else next.delete(key);
        return next;
      });

      try {
        const result = willBeBookmarked
          ? await saveListingAction(key)
          : await unsaveListingAction(key);

        if (!result.ok) {
          // Roll back the optimistic update.
          setRealBookmarkedIds((current) => {
            const next = new Set(current);
            if (willBeBookmarked) next.delete(key);
            else next.add(key);
            return next;
          });
          throw new Error(result.message);
        }

        return willBeBookmarked;
      } finally {
        setPendingKeys((current) => {
          const next = new Set(current);
          next.delete(key);
          return next;
        });
      }
    },
    [realBookmarkedIds, pendingKeys],
  );

  return (
    <BookmarksContext.Provider value={{ isBookmarked, toggleBookmark, isPending, loaded }}>
      {children}
    </BookmarksContext.Provider>
  );
}

export function useBookmarks(): BookmarksContextValue {
  const context = useContext(BookmarksContext);
  if (!context) {
    throw new Error("useBookmarks must be used within a BookmarksProvider");
  }
  return context;
}

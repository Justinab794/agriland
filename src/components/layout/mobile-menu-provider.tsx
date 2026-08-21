"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

interface MobileMenuContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  /** Opens the menu. Safe to call from any number of trigger locations —
   * unlike a toggle, "open" can never race with the Sheet's own
   * outside-press-to-close handling, since there's nothing to close. */
  openMenu: () => void;
}

const MobileMenuContext = createContext<MobileMenuContextValue | null>(null);

/**
 * Shared open/closed state for the mobile nav Sheet, so both the header's
 * hamburger and the bottom nav's "Menu" button control the exact same
 * panel instead of each owning a separate one.
 */
export function MobileMenuProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  // Auto-close if the viewport is resized past the `md` breakpoint while
  // open, so the slide-out panel can never coexist with the desktop nav.
  useEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 768px)");
    function handleChange(event: MediaQueryListEvent) {
      if (event.matches) setOpen(false);
    }
    desktopQuery.addEventListener("change", handleChange);
    return () => desktopQuery.removeEventListener("change", handleChange);
  }, []);

  const openMenu = useCallback(() => setOpen(true), []);

  return (
    <MobileMenuContext.Provider value={{ open, setOpen, openMenu }}>
      {children}
    </MobileMenuContext.Provider>
  );
}

export function useMobileMenu(): MobileMenuContextValue {
  const context = useContext(MobileMenuContext);
  if (!context) {
    throw new Error("useMobileMenu must be used within a MobileMenuProvider");
  }
  return context;
}

"use client";

import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";

import { AuthModal } from "@/components/auth/auth-modal";
import { appendResumeParam, type PendingAction } from "@/lib/auth/pending-action";

interface OpenAuthModalOptions {
  mode?: "login" | "signup";
  /** If set, encoded into the post-auth redirect so the action can resume where it left off. */
  pendingAction?: PendingAction;
  /**
   * Explicit path to land on after auth, overriding the current-page
   * default. Takes priority over `pendingAction`. For gated actions that
   * navigate to a different route on success (e.g. "List Your Land" opening
   * `/list-your-land`) rather than resuming in place on the current page.
   */
  redirectTo?: string;
}

interface AuthModalContextValue {
  openAuthModal: (options?: OpenAuthModalOptions) => void;
}

const AuthModalContext = createContext<AuthModalContextValue | null>(null);

/**
 * Renders the shared login/signup modal once at the app root and exposes
 * `openAuthModal()` so any gated action (bookmark, contact owner, reveal
 * phone, list your land) can trigger it without navigating away from the
 * current page. See `useRequireAuth` for the common "gate this action"
 * pattern built on top of this.
 */
export function AuthModalProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [redirectTo, setRedirectTo] = useState(pathname);
  // Carries a typed email across tab switches inside the modal — set when
  // the signup tab's "account already exists" notice offers to switch to
  // login (Part 1), so the visitor doesn't have to retype it. Cleared on
  // every fresh `openAuthModal()` call so a stale email never leaks into an
  // unrelated later modal open.
  const [emailHint, setEmailHint] = useState("");
  // Same idea, for the phone tab's "already registered" notice (phone
  // duplicate-account batch) — see `PhoneAuthForm`'s doc comment.
  const [phoneHint, setPhoneHint] = useState("");

  const openAuthModal = useCallback(
    (options: OpenAuthModalOptions = {}) => {
      setMode(options.mode ?? "login");
      setEmailHint("");
      setPhoneHint("");
      setRedirectTo(
        options.redirectTo ??
          (options.pendingAction
            ? appendResumeParam(pathname, options.pendingAction)
            : pathname),
      );
      setOpen(true);
    },
    [pathname],
  );

  // `phone` is optional and unused by `EmailAuthForm`'s existing call sites
  // (`onSwitchToLogin(email)`) — widening this signature doesn't change
  // email's behavior at all, it only gives `PhoneAuthForm` a way to also
  // pass a hint through the same mechanism.
  const handleSwitchToLogin = useCallback((email: string, phone?: string) => {
    setEmailHint(email);
    setPhoneHint(phone ?? "");
    setMode("login");
  }, []);

  return (
    <AuthModalContext.Provider value={{ openAuthModal }}>
      {children}
      <AuthModal
        open={open}
        onOpenChange={setOpen}
        mode={mode}
        onModeChange={setMode}
        redirectTo={redirectTo}
        emailHint={emailHint}
        phoneHint={phoneHint}
        onSwitchToLogin={handleSwitchToLogin}
      />
    </AuthModalContext.Provider>
  );
}

export function useAuthModal(): AuthModalContextValue {
  const context = useContext(AuthModalContext);
  if (!context) {
    throw new Error("useAuthModal must be used within an AuthModalProvider");
  }
  return context;
}

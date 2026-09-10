"use client";

import { AuthTabs } from "@/components/auth/auth-tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function AuthModal({
  open,
  onOpenChange,
  mode,
  onModeChange,
  redirectTo,
  emailHint,
  phoneHint,
  onSwitchToLogin,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "login" | "signup";
  onModeChange: (mode: "login" | "signup") => void;
  redirectTo: string;
  emailHint?: string;
  phoneHint?: string;
  onSwitchToLogin?: (email: string, phone?: string) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {mode === "signup" ? "Create your AgriLand account" : "Welcome back to AgriLand"}
          </DialogTitle>
          <DialogDescription>
            {mode === "signup"
              ? "List your land, or save properties while you search."
              : "Sign in to save properties and connect with landowners."}
          </DialogDescription>
        </DialogHeader>

        <AuthTabs
          mode={mode}
          redirectTo={redirectTo}
          initialEmail={emailHint}
          initialPhone={phoneHint}
          onSwitchToLogin={onSwitchToLogin}
        />

        <p className="text-center text-sm text-muted-foreground">
          {mode === "signup" ? (
            <>
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => onModeChange("login")}
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                Log in
              </button>
            </>
          ) : (
            <>
              Don&apos;t have an account?{" "}
              <button
                type="button"
                onClick={() => onModeChange("signup")}
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                Sign up
              </button>
            </>
          )}
        </p>
      </DialogContent>
    </Dialog>
  );
}

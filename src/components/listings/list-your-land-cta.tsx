"use client";

import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import { useRequireAuth } from "@/hooks/use-require-auth";

/**
 * "List Your Land" is gated: anonymous visitors see the auth modal (landing
 * on /list-your-land afterward); authenticated users go straight to the
 * real listing-creation form at /list-your-land (see
 * src/app/list-your-land/page.tsx).
 */
export function ListYourLandCta({
  isAuthenticated,
  children = "List Your Land",
  ...props
}: Omit<ComponentProps<typeof Button>, "onClick" | "type"> & {
  isAuthenticated: boolean;
}) {
  const requireAuth = useRequireAuth();
  const router = useRouter();

  function handleClick() {
    requireAuth(
      isAuthenticated,
      () => router.push("/list-your-land"),
      undefined,
      "/list-your-land",
    );
  }

  return (
    <Button type="button" onClick={handleClick} {...props}>
      {children}
    </Button>
  );
}

"use client";

import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { Container } from "@/components/layout/container";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Route-level error boundary — must be a Client Component (Next.js
 * requirement for `error.tsx`). Catches unexpected rendering/runtime
 * errors below the root layout, so `SiteHeader`/`ConditionalSiteFooter`
 * still frame it, matching `not-found.tsx`'s section/typography language.
 *
 * `error` is logged to the browser console only (a standard debugging aid,
 * same pattern Next.js's own docs use) — never rendered into the page.
 * No `error.message`/`error.digest`/stack content is shown to the user;
 * the copy below is fixed and generic regardless of what actually failed.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex-1">
      <section className="bg-primary/5 py-16 sm:py-24">
        <Container className="flex flex-col items-center gap-4 text-center sm:gap-5">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive sm:size-16">
            <AlertTriangle className="size-6 sm:size-7" aria-hidden="true" />
          </span>

          <p className="text-sm font-semibold tracking-wide text-primary uppercase">Error</p>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Something went wrong
          </h1>
          <p className="max-w-md text-sm text-muted-foreground sm:text-base">
            An unexpected error occurred on our end. Please try again, or head back to the
            homepage.
          </p>

          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <Button size="lg" className="gap-1.5" onClick={() => reset()}>
              <RotateCcw className="size-4" aria-hidden="true" />
              Try again
            </Button>
            <Link
              href="/"
              className={cn(buttonVariants({ variant: "outline", size: "lg" }), "gap-1.5")}
            >
              <Home className="size-4" aria-hidden="true" />
              Back to homepage
            </Link>
          </div>
        </Container>
      </section>
    </main>
  );
}

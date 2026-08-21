import type { Metadata } from "next";
import { Briefcase } from "lucide-react";

import { Container } from "@/components/layout/container";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Careers",
};

/**
 * Placeholder only — no job openings exist yet, so none are listed or
 * implied. Do not add fabricated positions here.
 */
export default function CareersPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1 py-16 sm:py-24">
        <Container className="flex flex-col items-center gap-4 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Briefcase className="size-6" aria-hidden="true" />
          </span>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Careers
            </h1>
            <Badge variant="secondary">Coming Soon</Badge>
          </div>
          <p className="max-w-md text-sm text-muted-foreground sm:text-base">
            We&apos;re not hiring yet, but we&apos;re growing. Check back here
            for open roles at AgriLand in the future.
          </p>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}

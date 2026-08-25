import { LandPlot } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Container } from "@/components/layout/container";
import { ListYourLandForm } from "@/components/listings/list-your-land-form";
import { ListingProgressIndicator } from "@/components/listings/listing-progress-indicator";
import { getAuthUser } from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "List Your Land",
};

/**
 * Protected the same way as /account: a signed-out visitor who follows a
 * direct link here (rather than clicking a gated CTA, which opens the auth
 * modal first) is bounced to /login, consistent with the rest of the app.
 */
export default async function ListYourLandPage() {
  const user = await getAuthUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <>
      <main className="flex-1 py-8 sm:py-12">
        <Container className="mx-auto flex max-w-2xl flex-col gap-5">
          <div className="flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <LandPlot className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  List Your Land
                </h1>
                <p className="mt-1 text-sm text-muted-foreground sm:text-base">
                  Reach buyers and renters across India. Listing is free, and your
                  property goes live as soon as you publish.
                </p>
              </div>
            </div>
            <ListingProgressIndicator />
          </div>
          <ListYourLandForm ownerId={user.id} />
        </Container>
      </main>
    </>
  );
}

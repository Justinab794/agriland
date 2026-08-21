import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Container } from "@/components/layout/container";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { ListYourLandForm } from "@/components/listings/list-your-land-form";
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
      <SiteHeader />
      <main className="flex-1 py-8 sm:py-12">
        <Container className="mx-auto flex max-w-2xl flex-col gap-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              List Your Land
            </h1>
            <p className="mt-1 text-muted-foreground">
              Reach buyers and renters across India. Listing is free, and your
              property goes live as soon as you publish.
            </p>
          </div>
          <ListYourLandForm ownerId={user.id} />
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}

import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { Container } from "@/components/layout/container";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { ReportList } from "@/components/admin/report-list";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { isCurrentUserAdmin } from "@/lib/admin/auth";
import { getOpenReportsWithTargets } from "@/lib/admin/queries";
import { getAuthUser } from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "Admin — Reports",
};

/**
 * Reactive moderation dashboard (Phase 2F). Deliberately 404s for a
 * non-admin rather than showing an access-denied message — the panel's
 * existence isn't advertised to a random signed-in user who navigates
 * here. `isCurrentUserAdmin()` is the real security boundary; every
 * mutating action on this page independently re-checks it server-side too
 * (see `src/lib/admin/actions.ts`) — this page-level gate alone would not
 * be sufficient on its own.
 */
export default async function AdminPage() {
  const user = await getAuthUser();
  if (!user) {
    redirect("/login");
  }

  const isAdmin = await isCurrentUserAdmin();
  if (!isAdmin) {
    notFound();
  }

  let reports: Awaited<ReturnType<typeof getOpenReportsWithTargets>> = [];
  let loadError = false;
  try {
    reports = await getOpenReportsWithTargets();
  } catch (error) {
    console.error("AdminPage: failed to load reports", error);
    loadError = true;
  }

  return (
    <>
      <SiteHeader />
      <main className="flex-1 py-8 sm:py-10">
        <Container className="mx-auto flex max-w-3xl flex-col gap-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">Reports</h1>
            <p className="mt-1 text-muted-foreground">Open reports awaiting review.</p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Open Reports</CardTitle>
              <CardDescription>
                {loadError
                  ? "Reports are temporarily unavailable."
                  : `${reports.length} report${reports.length === 1 ? "" : "s"} awaiting review.`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loadError ? (
                <p className="text-sm text-muted-foreground">
                  We couldn&apos;t load reports right now. Please try again shortly.
                </p>
              ) : (
                <ReportList reports={reports} />
              )}
            </CardContent>
          </Card>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}

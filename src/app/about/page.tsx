import type { Metadata } from "next";
import { Landmark, Sparkles, Target } from "lucide-react";

import { Container } from "@/components/layout/container";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export const metadata: Metadata = {
  title: "About Us",
};

const WHAT_WE_ARE_BUILDING = [
  "Buying agricultural land",
  "Renting agricultural land",
  "Leasing agricultural land",
  "Listing agricultural land",
  "Discovering new agricultural opportunities",
];

/**
 * Static informational page — content is verbatim as approved (do not
 * reword or restructure). No claims beyond what's written here.
 */
export default function AboutPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <section className="bg-primary/5 py-10 sm:py-16">
          <Container className="flex flex-col gap-4 sm:gap-5">
            <p className="text-sm font-semibold tracking-wide text-primary uppercase">About Us</p>
            <h1 className="max-w-2xl text-2xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Revolutionizing Agriculture Through Technology
            </h1>
            <div className="flex max-w-2xl flex-col gap-3 text-sm text-muted-foreground sm:text-base">
              <p>
                AgriLand is built by farmers and technology professionals who
                believe agriculture can be smarter, more accessible, and more
                profitable.
              </p>
              <p>
                Coming from an agricultural background while working in the IT
                industry, we understand both sides of the challenge — the
                realities faced by farmers and the possibilities that modern
                technology can bring.
              </p>
              <p>
                Our goal is simple: to bring technology and agriculture
                together and create a revolution in the way agricultural land
                is discovered, used, rented, leased, and managed.
              </p>
            </div>
          </Container>
        </section>

        <section className="py-8 sm:py-14">
          <Container className="flex flex-col gap-8 sm:gap-12">
            <div className="flex flex-col gap-3 sm:flex-row sm:gap-6">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Sparkles className="size-5" aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-2">
                <h2 className="text-lg font-semibold tracking-tight text-foreground sm:text-2xl">
                  Our Vision
                </h2>
                <p className="text-sm text-muted-foreground sm:text-base">
                  We envision a future where every piece of agricultural land
                  can find the right farmer, investor, or agricultural
                  opportunity — helping landowners unlock the potential of
                  their land while enabling farmers to access more
                  opportunities.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:gap-6">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Landmark className="size-5" aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-2">
                <h2 className="text-lg font-semibold tracking-tight text-foreground sm:text-2xl">
                  What We Are Building
                </h2>
                <p className="text-sm text-muted-foreground sm:text-base">
                  AgriLand connects landowners and farmers through a simple
                  digital platform for:
                </p>
                <ul className="flex flex-col gap-1.5 text-sm text-foreground sm:text-base">
                  {WHAT_WE_ARE_BUILDING.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span
                        className="mt-2 size-1.5 shrink-0 rounded-full bg-primary"
                        aria-hidden="true"
                      />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:gap-6">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Target className="size-5" aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-2">
                <h2 className="text-lg font-semibold tracking-tight text-foreground sm:text-2xl">
                  Our Mission
                </h2>
                <p className="text-sm text-muted-foreground sm:text-base">
                  We are committed to building a technology-driven
                  agricultural ecosystem that creates better opportunities for
                  farmers, better utilization of land, and a stronger future
                  for agriculture.
                </p>
              </div>
            </div>
          </Container>
        </section>

        <section className="border-t border-border/80 bg-primary/5 py-8 sm:py-12">
          <Container>
            <p className="text-center text-base font-medium text-foreground sm:text-lg">
              From the field to the future — AgriLand is working to
              revolutionize agriculture, one piece of land at a time.
            </p>
          </Container>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

import { Handshake, MapPinned, Sprout } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Container } from "@/components/layout/container";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { siteConfig } from "@/config/site";

const values = [
  {
    icon: Sprout,
    title: "List your land",
    description:
      "Owners publish agricultural land for sale, rent, or lease directly — no agent required.",
  },
  {
    icon: MapPinned,
    title: "Search with clarity",
    description:
      "Buyers and renters browse listings by location, size, and price to find land that fits.",
  },
  {
    icon: Handshake,
    title: "Connect directly",
    description:
      "Every listing carries the owner's contact details, so conversations start immediately.",
  },
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <section className="py-20 sm:py-28">
          <Container className="flex flex-col items-center text-center">
            <Badge variant="secondary" className="mb-6">
              Building for landowners &amp; buyers across India
            </Badge>
            <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl md:text-6xl">
              Find Land. <span className="text-primary">Grow Future.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-muted-foreground text-balance">
              {siteConfig.description}
            </p>
            <div className="mt-10 flex flex-col items-center gap-3 sm:flex-row">
              <Button size="lg" disabled>
                Browse Land
              </Button>
              <Button size="lg" variant="outline" disabled>
                List Your Land
              </Button>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              Listings open soon — check back shortly.
            </p>
          </Container>
        </section>

        <section className="border-t border-border/80 bg-muted/40 py-16 sm:py-20">
          <Container>
            <div className="grid gap-6 sm:grid-cols-3">
              {values.map(({ icon: Icon, title, description }) => (
                <Card key={title} className="ring-border/80">
                  <CardHeader>
                    <span className="mb-3 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <CardTitle className="text-base">{title}</CardTitle>
                    <CardDescription>{description}</CardDescription>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </Container>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

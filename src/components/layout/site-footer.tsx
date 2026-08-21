import { Container } from "@/components/layout/container";
import { siteConfig } from "@/config/site";

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    // Extra bottom padding on mobile so the fixed bottom nav (see
    // MobileBottomNav) never covers the last bit of footer content;
    // unnecessary at md+ where there's no bottom nav.
    <footer className="border-t border-border/80 pb-20 md:pb-0">
      <Container className="flex flex-col items-center gap-2 py-8 text-sm text-muted-foreground sm:flex-row sm:justify-between">
        <p>
          &copy; {year} {siteConfig.name}. All rights reserved.
        </p>
        <p>India&apos;s agricultural land marketplace.</p>
      </Container>
    </footer>
  );
}

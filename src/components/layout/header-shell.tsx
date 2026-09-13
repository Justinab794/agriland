"use client";

import {
  Briefcase,
  Heart,
  Home,
  Info,
  ListChecks,
  Menu,
  MessageCircle,
  Newspaper,
  Package,
  ShieldCheck,
  Sprout,
  Store,
  Wrench,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, use, useEffect, useState, type ReactNode } from "react";

import { useAuthModal } from "@/components/auth/auth-modal-provider";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { AgriLandLogo } from "@/components/brand/agriland-logo";
import { Container } from "@/components/layout/container";
import { useMobileMenu } from "@/components/layout/mobile-menu-provider";
import { ListYourLandCta } from "@/components/listings/list-your-land-cta";
import { UserAvatar } from "@/components/profiles/user-avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "Buy Land", href: "/listings?dealType=sale" },
  { label: "Rent Land", href: "/listings?dealType=rent" },
  { label: "Lease Land", href: "/listings?dealType=lease" },
  { label: "Agricultural Products", href: "/products" },
  { label: "Equipment & Services", href: "/equipment-services" },
  { label: "Agri News & Tips", href: "/news" },
];

const DESKTOP_NAV_LINK_CLASS =
  "rounded-lg px-3 py-2 text-sm font-medium text-foreground/80 outline-none transition-colors hover:bg-muted hover:text-foreground active:bg-muted/80 focus-visible:ring-2 focus-visible:ring-ring/50";

const MOBILE_MENU_ID = "mobile-nav-menu";

// Density refinement batch: rows tightened from px-3/py-3/text-base to
// px-2.5/py-2/text-sm — on a real phone, the previous size pushed the Help
// section below the fold, forcing a scroll just to find About Us/Careers.
// py-2 still keeps a ~36px row (icon 16px + text-sm's own line-height,
// plus 8px top/bottom padding) — smaller than the 44px ideal, but a
// deliberate, requested trade-off for a dense secondary menu, not
// "dangerously small": still comfortably tappable, just no longer padded
// like a primary marketing CTA.
const MOBILE_NAV_LINK_CLASS =
  "rounded-lg px-2.5 py-2 text-sm font-medium text-foreground outline-none transition-colors hover:bg-muted active:bg-muted/80 focus-visible:ring-3 focus-visible:ring-ring/50";

/** Section heading for the hamburger menu — Marketplace / Your Activity / Sell / Help. Density refinement batch: pt-4/pb-1/11px tightened to pt-2.5/pb-1/10px — still visually distinct (uppercase, tracked, muted) from the rows around it, just no longer spending 33px per heading. */
function MobileNavSectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="px-2.5 pt-2.5 pb-1 text-[10px] font-semibold tracking-wide text-muted-foreground/70 uppercase first:pt-0.5">
      {children}
    </p>
  );
}

/**
 * Reads the streamed admin-status promise (see site-header.tsx) inside its
 * own component so only THIS leaf suspends while it resolves — never the
 * rest of the header/hamburger menu, which render immediately regardless.
 */
function AdminMenuLink({
  isAdminPromise,
  onNavigate,
}: {
  isAdminPromise: Promise<boolean>;
  onNavigate: () => void;
}) {
  const isAdmin = use(isAdminPromise);
  if (!isAdmin) return null;
  return (
    <Link
      href="/admin"
      onClick={onNavigate}
      className={cn(MOBILE_NAV_LINK_CLASS, "flex items-center gap-2")}
    >
      <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
      Admin
    </Link>
  );
}

export function HeaderShell({
  isAuthenticated,
  isAdminPromise,
  userDisplayName = null,
  userAvatarUrl = null,
}: {
  isAuthenticated: boolean;
  isAdminPromise: Promise<boolean>;
  /** Only ever meaningful when `isAuthenticated` — shown next to the hamburger menu's Account link. Optional so every other existing caller of `HeaderShell` keeps working unchanged. */
  userDisplayName?: string | null;
  userAvatarUrl?: string | null;
}) {
  const [scrolled, setScrolled] = useState(false);
  // Shared with the mobile bottom nav's "Menu" button, so both open the
  // exact same Sheet instance instead of each owning a separate one.
  const { open: menuOpen, setOpen: setMenuOpen } = useMobileMenu();
  const { openAuthModal } = useAuthModal();
  const requireAuth = useRequireAuth();
  const router = useRouter();
  const pathname = usePathname();

  // Active-route highlighting for the hamburger menu (Profile & Navigation
  // polish batch) — /messages matches its own conversation detail pages
  // too (/messages/[id]), everything else is an exact match.
  const isActivePath = (href: string) =>
    href === "/messages" ? pathname.startsWith("/messages") : pathname === href;
  const activeNavClass = "bg-primary/5 text-primary";

  // Visual redesign: on the homepage, before the user scrolls, the header
  // renders transparent so the hero photo (see HeroSection, which pulls
  // itself up under the header by this exact height via a negative
  // margin) shows through — position/z-index/routes/auth logic below are
  // completely unchanged, this only swaps which background/text classes
  // apply. The moment the user scrolls (or on every other route), it's
  // the exact same solid header as before this pass.
  const isHome = pathname === "/";
  const showTransparent = isHome && !scrolled;

  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > 8);
    }
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  function closeMenuThen(action: () => void) {
    setMenuOpen(false);
    action();
  }

  return (
    <header
      className={cn(
        "sticky top-0 z-40 transition-colors duration-200",
        showTransparent
          ? "bg-transparent"
          : "bg-background/95 backdrop-blur-sm supports-backdrop-filter:bg-background/80",
        scrolled ? "border-b border-border shadow-sm" : "border-b border-transparent",
      )}
    >
      {/* h-14 on mobile — tightened further per the visual-density refinement pass — h-20 from md: up, unchanged for desktop. */}
      <Container className="flex h-14 items-center justify-between gap-4 md:h-20">
        <Link
          href="/"
          className="flex shrink-0 items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <AgriLandLogo wordmarkClassName={showTransparent ? "text-[oklch(0.24_0.04_140)]" : undefined} />
        </Link>

        {/* Desktop navigation — unchanged structure, only List Your Land gets a
            stronger CTA treatment. Agri Products & Prices UX revision: the
            separate "List Your Product" nav button that briefly sat next to
            "List Your Land" here was removed — the Agricultural Products
            entry above (linking to /products) is now the one entry point,
            and /products itself carries its own "List Your Product" CTA
            banner, per the approved journey (Home → Agricultural Products →
            marketplace → CTA), not a second header-level button. */}
        <nav className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                DESKTOP_NAV_LINK_CLASS,
                showTransparent && "text-[oklch(0.24_0.04_140)]/90 hover:bg-white/40 hover:text-[oklch(0.24_0.04_140)]",
              )}
            >
              {link.label}
            </Link>
          ))}
          <ListYourLandCta
            isAuthenticated={isAuthenticated}
            variant="ghost"
            size="sm"
            className={cn(
              "ml-2 gap-1.5 border border-primary/40 font-semibold text-primary transition-all hover:border-primary hover:bg-primary/10 hover:text-primary active:scale-[0.98]",
              showTransparent && "border-primary bg-white/50 hover:bg-white/70",
            )}
          >
            <Sprout className="size-4" aria-hidden="true" />
            List Your Land
          </ListYourLandCta>
        </nav>

        {/* Desktop auth controls */}
        <div className="hidden shrink-0 items-center gap-2 md:flex">
          {isAuthenticated ? (
            <>
              <Link
                href="/saved"
                aria-label="Saved properties"
                className={cn(
                  buttonVariants({ variant: "ghost", size: "sm" }),
                  "gap-1.5",
                  showTransparent && "text-[oklch(0.24_0.04_140)] hover:bg-white/40 hover:text-[oklch(0.24_0.04_140)]",
                )}
              >
                <Heart className="size-4" aria-hidden="true" />
                Saved
              </Link>
              <Link
                href="/account"
                className={cn(
                  buttonVariants({ variant: "ghost", size: "sm" }),
                  showTransparent && "text-[oklch(0.24_0.04_140)] hover:bg-white/40 hover:text-[oklch(0.24_0.04_140)]",
                )}
              >
                Account
              </Link>
              <SignOutButton
                variant="outline"
                size="sm"
                className={showTransparent ? "border-[oklch(0.24_0.04_140)]/40 bg-white/50 hover:bg-white/70" : undefined}
              />
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => openAuthModal({ mode: "login" })}
                className={showTransparent ? "text-[oklch(0.24_0.04_140)] hover:bg-white/40 hover:text-[oklch(0.24_0.04_140)]" : undefined}
              >
                Log in
              </Button>
              <Button size="sm" onClick={() => openAuthModal({ mode: "signup" })}>
                Sign up
              </Button>
            </>
          )}
        </div>

        {/* Mobile/tablet: hamburger trigger + slide-out menu.
            Uses Sheet.Trigger (not a hand-rolled onClick) so Base UI's
            outside-press-to-close logic knows this button IS the trigger —
            without that registration, clicking it to close while open races
            against the dialog's own outside-click handling and can appear
            to "not work". */}
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                className={cn(
                  "size-11 shrink-0 touch-manipulation md:hidden",
                  showTransparent && "text-[oklch(0.24_0.04_140)] hover:bg-white/40 hover:text-[oklch(0.24_0.04_140)]",
                )}
                aria-label={menuOpen ? "Close menu" : "Open menu"}
                aria-controls={MOBILE_MENU_ID}
              />
            }
          >
            <span className="relative flex size-5 items-center justify-center">
              <Menu
                className={cn(
                  "absolute size-5 transition-all duration-200",
                  menuOpen ? "rotate-90 opacity-0" : "rotate-0 opacity-100",
                )}
                aria-hidden="true"
              />
              <X
                className={cn(
                  "absolute size-5 transition-all duration-200",
                  menuOpen ? "rotate-0 opacity-100" : "-rotate-90 opacity-0",
                )}
                aria-hidden="true"
              />
            </span>
          </SheetTrigger>

          <SheetContent
            id={MOBILE_MENU_ID}
            side="right"
            className="flex w-full max-w-xs flex-col gap-0 p-0"
          >
            <SheetHeader className="border-b border-border/80 p-3">
              <SheetTitle className="flex items-center">
                <AgriLandLogo markClassName="size-8" wordmarkClassName="text-lg" />
              </SheetTitle>
            </SheetHeader>

            {/* Section-based marketplace navigation (Profile & Navigation
                polish batch) — replaces the previous flat link list. Every
                destination below is a route that already existed; nothing
                here is new functionality, only grouping + section headings.
                The old free-standing "Saved/My Listings moved here from the
                bottom nav..." note still applies: those stay reachable here
                without spending one of the bottom nav's five slots. */}
            <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-2">
              <MobileNavSectionLabel>Marketplace</MobileNavSectionLabel>
              <Link
                href="/"
                onClick={() => setMenuOpen(false)}
                aria-current={isActivePath("/") ? "page" : undefined}
                className={cn(
                  MOBILE_NAV_LINK_CLASS,
                  "flex items-center gap-2",
                  isActivePath("/") && activeNavClass,
                )}
              >
                <Home className="size-4 shrink-0" aria-hidden="true" />
                Home
              </Link>
              <Link
                href="/listings"
                onClick={() => setMenuOpen(false)}
                aria-current={isActivePath("/listings") ? "page" : undefined}
                className={cn(
                  MOBILE_NAV_LINK_CLASS,
                  "flex items-center gap-2",
                  isActivePath("/listings") && activeNavClass,
                )}
              >
                <Store className="size-4 shrink-0" aria-hidden="true" />
                Browse Listings
              </Link>
              <Link
                href="/products"
                onClick={() => setMenuOpen(false)}
                aria-current={isActivePath("/products") ? "page" : undefined}
                className={cn(
                  MOBILE_NAV_LINK_CLASS,
                  "flex items-center gap-2",
                  isActivePath("/products") && activeNavClass,
                )}
              >
                <Package className="size-4 shrink-0" aria-hidden="true" />
                Agricultural Products
              </Link>
              <Link
                href="/equipment-services"
                onClick={() => setMenuOpen(false)}
                aria-current={isActivePath("/equipment-services") ? "page" : undefined}
                className={cn(
                  MOBILE_NAV_LINK_CLASS,
                  "flex items-center gap-2",
                  isActivePath("/equipment-services") && activeNavClass,
                )}
              >
                <Wrench className="size-4 shrink-0" aria-hidden="true" />
                Equipment & Services
              </Link>
              <Link
                href="/news"
                onClick={() => setMenuOpen(false)}
                aria-current={isActivePath("/news") ? "page" : undefined}
                className={cn(
                  MOBILE_NAV_LINK_CLASS,
                  "flex items-center gap-2",
                  isActivePath("/news") && activeNavClass,
                )}
              >
                <Newspaper className="size-4 shrink-0" aria-hidden="true" />
                Agri News & Tips
              </Link>
              <button
                type="button"
                onClick={() =>
                  closeMenuThen(() =>
                    requireAuth(isAuthenticated, () => router.push("/saved"), undefined, "/saved"),
                  )
                }
                aria-current={isActivePath("/saved") ? "page" : undefined}
                className={cn(
                  MOBILE_NAV_LINK_CLASS,
                  "flex items-center gap-2 text-left",
                  isActivePath("/saved") && activeNavClass,
                )}
              >
                <Heart className="size-4 shrink-0" aria-hidden="true" />
                Saved Properties
              </button>

              <Separator className="my-1" />
              <MobileNavSectionLabel>Your Activity</MobileNavSectionLabel>
              <button
                type="button"
                onClick={() =>
                  closeMenuThen(() =>
                    requireAuth(
                      isAuthenticated,
                      () => router.push("/my-listings"),
                      undefined,
                      "/my-listings",
                    ),
                  )
                }
                aria-current={isActivePath("/my-listings") ? "page" : undefined}
                className={cn(
                  MOBILE_NAV_LINK_CLASS,
                  "flex items-center gap-2 text-left",
                  isActivePath("/my-listings") && activeNavClass,
                )}
              >
                <ListChecks className="size-4 shrink-0" aria-hidden="true" />
                My Listings
              </button>
              <button
                type="button"
                onClick={() =>
                  closeMenuThen(() =>
                    requireAuth(
                      isAuthenticated,
                      () => router.push("/messages"),
                      undefined,
                      "/messages",
                    ),
                  )
                }
                aria-current={isActivePath("/messages") ? "page" : undefined}
                className={cn(
                  MOBILE_NAV_LINK_CLASS,
                  "flex items-center gap-2 text-left",
                  isActivePath("/messages") && activeNavClass,
                )}
              >
                <MessageCircle className="size-4 shrink-0" aria-hidden="true" />
                Messages
              </button>

              <Separator className="my-1" />
              <MobileNavSectionLabel>Sell</MobileNavSectionLabel>
              <button
                type="button"
                onClick={() =>
                  closeMenuThen(() =>
                    requireAuth(
                      isAuthenticated,
                      () => router.push("/list-your-land"),
                      undefined,
                      "/list-your-land",
                    ),
                  )
                }
                className={cn(
                  MOBILE_NAV_LINK_CLASS,
                  "flex items-center gap-2 rounded-lg bg-primary/5 text-left font-semibold text-primary hover:bg-primary/10",
                )}
              >
                <Sprout className="size-4 shrink-0" aria-hidden="true" />
                List Your Land
              </button>
              {/* No standalone "List Your Product" entry here (Agri Products
                  & Prices UX revision) — Agricultural Products above (in the
                  Marketplace section) is the entry point; /products carries
                  its own "List Your Product" CTA banner. */}

              <Separator className="my-1" />
              <MobileNavSectionLabel>Help</MobileNavSectionLabel>
              <Link
                href="/about"
                onClick={() => setMenuOpen(false)}
                aria-current={isActivePath("/about") ? "page" : undefined}
                className={cn(
                  MOBILE_NAV_LINK_CLASS,
                  "flex items-center gap-2",
                  isActivePath("/about") && activeNavClass,
                )}
              >
                <Info className="size-4 shrink-0" aria-hidden="true" />
                About Us
              </Link>
              <Link
                href="/careers"
                onClick={() => setMenuOpen(false)}
                aria-current={isActivePath("/careers") ? "page" : undefined}
                className={cn(
                  MOBILE_NAV_LINK_CLASS,
                  "flex items-center gap-2",
                  isActivePath("/careers") && activeNavClass,
                )}
              >
                <Briefcase className="size-4 shrink-0" aria-hidden="true" />
                Careers
              </Link>

              <Suspense fallback={null}>
                <AdminMenuLink
                  isAdminPromise={isAdminPromise}
                  onNavigate={() => setMenuOpen(false)}
                />
              </Suspense>
            </nav>

            <Separator />

            <div className="flex flex-col gap-1.5 p-2.5">
              {isAuthenticated ? (
                <>
                  <Link
                    href="/account"
                    onClick={() => setMenuOpen(false)}
                    className={cn(
                      buttonVariants({ variant: "outline" }),
                      "h-auto w-full justify-start gap-2.5 py-2",
                    )}
                  >
                    <UserAvatar avatarUrl={userAvatarUrl} name={userDisplayName} size="sm" />
                    <span className="min-w-0 flex-1 truncate text-left font-medium">
                      {userDisplayName ?? "Account"}
                    </span>
                  </Link>
                  <SignOutButton variant="ghost" className="w-full" onClick={() => setMenuOpen(false)} />
                </>
              ) : (
                <>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => closeMenuThen(() => openAuthModal({ mode: "login" }))}
                  >
                    Log in
                  </Button>
                  <Button
                    className="w-full"
                    onClick={() => closeMenuThen(() => openAuthModal({ mode: "signup" }))}
                  >
                    Sign up
                  </Button>
                </>
              )}
            </div>
          </SheetContent>
        </Sheet>
      </Container>
    </header>
  );
}

import Image from "next/image";

import { ListYourLandCta } from "@/components/listings/list-your-land-cta";

/**
 * Real, free-to-use Unsplash photo (Unsplash License) of a seedling
 * sprouting from soil — decorative CTA-section imagery only, same
 * reasoning as `HeroSection`'s photo: never presented as a real listing's
 * photo, and no config change needed since `images.unsplash.com` is
 * already whitelisted.
 */
const CTA_IMAGE_URL =
  "https://images.unsplash.com/photo-1712342109846-a8fcb1c883ba?q=80&w=1600&auto=format&fit=crop";

/**
 * "List Your Land" banner — second corrective pass. The first correction
 * (a tiny square photo thumbnail + a mostly-empty pale-green rectangle)
 * didn't match the reference at all — the reference's photo genuinely
 * fills the banner (blending into the pale-green base via a soft fade,
 * not sitting in a small boxed thumbnail), with the text block on the
 * left and a substantial CTA pill on the right. This rebuilds that exact
 * composition: the photo is absolutely positioned to cover the banner's
 * right portion, faded on its left edge into the same pale-green tone
 * the rest of the banner uses (`bg-gradient-to-r from-<bg> to-transparent`
 * over the image) so there's no hard rectangle edge. The actual call to
 * action is still exactly `ListYourLandCta` (unchanged: same
 * `useRequireAuth` gate, same route to `/list-your-land`) — only the
 * section around it changed. This stays a plain server component; handing
 * `isAuthenticated` straight to the client `ListYourLandCta` needs no
 * extra client boundary of its own.
 */
export function ListYourLandBanner({ isAuthenticated }: { isAuthenticated: boolean }) {
  return (
    <div className="relative flex items-center gap-3 overflow-hidden rounded-2xl bg-[oklch(0.94_0.035_140)] p-4 sm:gap-6 sm:p-6">
      <div className="absolute inset-y-0 right-0 w-[55%] sm:w-[42%]">
        <Image
          src={CTA_IMAGE_URL}
          alt=""
          fill
          sizes="(min-width: 640px) 24rem, 14rem"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[oklch(0.94_0.035_140)] via-[oklch(0.94_0.035_140)]/30 to-transparent" />
      </div>

      <div className="relative z-10 flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-[10px] font-semibold tracking-[0.15em] text-primary uppercase sm:text-xs">
          A Greener India, Together
        </p>
        <h2 className="text-lg leading-[1.15] font-bold text-foreground sm:text-3xl">
          List your land
          <br />
          today.
        </h2>
        <p className="mt-0.5 text-[11px] text-muted-foreground sm:text-sm">
          Reach genuine buyers &amp; tenants across India.
        </p>
      </div>

      <ListYourLandCta
        isAuthenticated={isAuthenticated}
        size="lg"
        className="relative z-10 shrink-0 gap-1.5 rounded-full bg-[oklch(0.2_0.05_150)] px-4 text-sm text-white hover:bg-[oklch(0.16_0.05_150)] sm:px-6 sm:text-base"
      >
        Post a Listing →
      </ListYourLandCta>
    </div>
  );
}

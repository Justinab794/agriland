import Image from "next/image";

import { CategoryShortcuts } from "@/components/home/category-shortcuts";
import { HomeSearchBar } from "@/components/home/home-search-bar";
import { Container } from "@/components/layout/container";

/**
 * Third corrective pass — the user supplied a second reference image
 * (`reference-image-2.png`, the same hero composition as the original
 * reference, re-supplied on its own to be unambiguous) and explicitly
 * required the hero photo itself to stop being a generic Unsplash
 * substitute and instead reproduce that reference's own landscape as
 * closely as possible. This is a local, generated (Higgsfield
 * `gpt_image_2_5`, using a crop of the reference image itself as an
 * `image_references` input) photorealistic image — misty blue-grey
 * mountain range, terraced green valley, scattered palm trees, bright
 * morning light — served from `public/images/hero-landscape.jpg`
 * (a real local asset, not hotlinked), not a stock photo pulled from a
 * search. No text/UI/people were generated into it (see the prompt) —
 * every word on the hero is still real HTML below.
 */
const HERO_IMAGE_URL = "/images/hero-landscape.jpg";

/**
 * Premium, photography-driven homepage hero — fourth corrective pass,
 * comparing `current-greater-tommorow.jpeg` against
 * `reference-greater-tommorow.png` directly. Two real problems there:
 * (1) the headline was flowing/wrapping organically to 2 lines instead of
 * the reference's exact 3-line break ("Find the right" / "land for your"
 * / "greater tomorrow."), which pushed "greater tomorrow." down into the
 * photo's busier foliage — now forced with explicit `<br />`s so the
 * wrap is identical at every width, not just "close" at one width; (2)
 * there was no readability treatment at all behind the text (a previous
 * pass removed it, assuming the generated photo's own haze was enough —
 * it wasn't, once the text got taller/3 lines). Added back a soft
 * WHITISH (never dark/black) atmospheric gradient sized to sit behind
 * all three lines and the eyebrow, same technique as the reference's own
 * misty-mountain readability band, fading to fully clear before the
 * search bar so the landscape stays bright everywhere else. `-mt-14
 * md:-mt-20` pulls this section up to sit directly underneath the
 * (homepage-transparent-until-scrolled) `HeaderShell` — see that file's
 * `showTransparent` logic. `HomeSearchBar`/`CategoryShortcuts` are
 * unchanged in behavior (same form action, same params, same real
 * routes) — only their own visual treatment changed, see those files.
 */
export function HeroSection() {
  return (
    <section className="relative -mt-14 overflow-hidden bg-[oklch(0.92_0.03_120)] md:-mt-20">
      <div className="absolute inset-0">
        <Image
          src={HERO_IMAGE_URL}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-[center_38%]"
        />
        {/* Soft whitish haze, not a dark scrim — sized to cover the eyebrow
            + all three headline lines + subhead, fading to fully
            transparent well above the search bar so the rest of the photo
            stays untouched and vivid. */}
        <div className="absolute inset-x-0 top-0 h-[72%] bg-gradient-to-b from-[oklch(0.98_0.015_95)]/85 via-[oklch(0.97_0.02_100)]/60 to-transparent sm:h-[78%]" />
      </div>

      <Container className="relative z-10 flex flex-col gap-4 pt-20 pb-5 sm:gap-5 sm:pt-28 sm:pb-8 lg:pt-36 lg:pb-10">
        <div className="flex max-w-md flex-col gap-1.5 text-[oklch(0.2_0.045_140)]">
          <p className="text-[11px] font-semibold tracking-[0.2em] uppercase sm:text-xs">
            Invest &middot; Cultivate &middot; Grow
          </p>
          <h1 className="text-[1.65rem] leading-[1.15] font-bold text-balance sm:text-4xl">
            Find the right
            <br />
            land for your
            <br />
            <span className="text-primary">greater tomorrow.</span>
          </h1>
          <p className="text-xs font-medium text-[oklch(0.28_0.05_140)] sm:text-base">
            Buy, rent or lease agricultural land across India.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:gap-4">
          <HomeSearchBar />
          <CategoryShortcuts />
        </div>
      </Container>
    </section>
  );
}

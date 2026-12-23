"use client";

import Link from "@/app/components/ShopLink";
import { useEffect, useState } from "react";
import LocaleSwitcher from "@/components/common/LocaleSwitcher";
import { useSohaLook, useStoreTheme } from "@/context/StoreThemeContext";
import { useTranslations } from "@/hooks/useTranslations";
import { onPageScroll, pageScrollY } from "@/lib/page-scroll";
import type { StoreInfo } from "@/lib/store-api";
import type { StoreTheme } from "@/lib/store-theme";
import { useStoreInfo } from "@/lib/use-store-info";
import { SearchInput } from "./SearchInput";
import { ShopMark, isLogoOnly } from "./ShopMark";
import { CloseIcon, SearchIcon } from "./icons/ShopIcons";

/** The id of the home page's cover hero, which Jurnal's header lies over. */
export const STORE_HERO_ID = "store-hero";

/**
 * Phone header: just the search pill and the language switch, sticky in the
 * normal flow (no fixed bar, no padding hack on every page). The shop itself is
 * named by the home page's h1, so there is no wordmark here. A hairline appears
 * only once content scrolls underneath.
 *
 * A storefront theme draws its own bar (ThemedMobileHeader). A trade theme
 * (lib/soha-looks) keeps this one and paints it through `.soha-bar` in its
 * CSS file, or, with `bar: "wordmark"`, shows the shop's name in it
 * (SohaWordmarkBar).
 */
export function MobileHeader({
  store,
  overlay = false,
  home = false,
}: {
  /** The shop, when the page has it from the server; fetched otherwise. */
  store?: StoreInfo | null;
  /** Jurnal home with a cover: the bar lies over the cover until it scrolls by. */
  overlay?: boolean;
  /** The home page: Tungi's bar then carries the shop's name as the page h1. */
  home?: boolean;
} = {}) {
  const theme = useStoreTheme();
  const soha = useSohaLook();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(pageScrollY() > 2);
    // A restored scroll position (back navigation) needs the hairline at once.
    const frame = requestAnimationFrame(onScroll);
    const stop = onPageScroll(onScroll);
    return () => {
      cancelAnimationFrame(frame);
      stop();
    };
  }, []);

  if (theme !== "default") {
    return <ThemedMobileHeader theme={theme} store={store} overlay={overlay} home={home} scrolled={scrolled} />;
  }
  if (soha?.bar === "wordmark") {
    return <SohaWordmarkBar store={store} home={home} scrolled={scrolled} />;
  }
  // A theme with a frame of its own (Javon) draws its bar from DesktopHeader, for every width.
  if (soha?.bar === "over") return null;

  return (
    <header
      data-scrolled={scrolled || undefined}
      className={`soha-bar top-cap sticky top-0 z-20 flex items-center gap-2 border-b bg-white py-2 pl-[max(16px,env(safe-area-inset-left))] pr-[max(16px,env(safe-area-inset-right))] transition-colors duration-150 dark:bg-gray-900 lg:hidden ${
        scrolled
          ? "border-gray-900/[0.06] dark:border-white/[0.06]"
          : "border-transparent"
      }`}
    >
      <SearchInput />
      <LocaleSwitcher />
    </header>
  );
}

/**
 * The phone bar of a storefront theme, sticky like the default one.
 * - Jurnal: search, the shop's name as a letter-spaced wordmark, language. On
 *   a home page with a cover it lies over the photo in white and turns to
 *   paper once the cover has scrolled by.
 * - Afisha: a ruled strip, the search field and the language cell.
 * - Tungi: the shop's logo and name (the page h1 on the home page), then a
 *   round search button and the language switch.
 * In Jurnal and Tungi the search button opens the field in the bar itself.
 */
function ThemedMobileHeader({
  theme,
  store,
  overlay,
  home,
  scrolled,
}: {
  theme: Exclude<StoreTheme, "default">;
  store?: StoreInfo | null;
  overlay: boolean;
  home: boolean;
  scrolled: boolean;
}) {
  const { t } = useTranslations();
  const info = useStoreInfo(store);
  const [searching, setSearching] = useState(false);
  // Over the cover until it has scrolled under the bar (56px).
  const [overHero, setOverHero] = useState(overlay);
  useEffect(() => {
    const hero = overlay ? document.getElementById(STORE_HERO_ID) : null;
    if (!hero) return;
    const observer = new IntersectionObserver(([entry]) => setOverHero(entry.isIntersecting), {
      rootMargin: "-56px 0px 0px 0px",
    });
    observer.observe(hero);
    return () => observer.disconnect();
  }, [overlay]);

  const name = info?.name ?? null;
  const safeX = "pl-[max(8px,env(safe-area-inset-left))] pr-[max(8px,env(safe-area-inset-right))]";

  const closeButton = (className: string) => (
    <button
      type="button"
      onClick={() => setSearching(false)}
      aria-label={t("common.close")}
      className={`flex h-11 w-11 shrink-0 items-center justify-center focus-visible:outline-none focus-visible:ring-2 ${className}`}
    >
      <CloseIcon className="h-5 w-5" />
    </button>
  );

  if (theme === "afisha") {
    return (
      <header className="top-cap sticky top-0 z-20 flex items-stretch border-b border-gray-900 bg-white lg:hidden">
        <SearchInput />
        <div className="flex border-l border-gray-900">
          <LocaleSwitcher buttonClassName="h-12 w-12 text-[12px] font-bold text-gray-900 hover:bg-gray-900 hover:text-white focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gray-900" />
        </div>
      </header>
    );
  }

  if (theme === "jurnal") {
    const solid = !overlay || !overHero || searching;
    return (
      <header
        className={`top-cap sticky top-0 z-30 flex h-14 items-center gap-1 border-b transition-colors duration-200 motion-reduce:transition-none lg:hidden ${safeX} ${
          overlay ? "-mb-14" : ""
        } ${solid ? "border-gray-200 bg-white text-gray-900" : "border-transparent bg-transparent text-white"}`}
      >
        {searching ? (
          <>
            <div className="min-w-0 flex-1 pl-2">
              <SearchInput autoFocus />
            </div>
            {closeButton("focus-visible:ring-gray-900")}
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setSearching(true)}
              aria-label={t("header.searchAria")}
              className="flex h-11 w-11 shrink-0 items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
            >
              <SearchIcon className="h-[21px] w-[21px]" strokeWidth={1.4} />
            </button>
            <div className="flex min-w-0 flex-1 justify-center">
              {name && (
                <Link
                  href="/"
                  className="flex h-11 min-w-0 items-center px-1 font-head text-[19px] font-medium uppercase tracking-[0.24em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
                >
                  <ShopMark info={info} logoClassName="h-9 max-w-[180px]" />
                </Link>
              )}
            </div>
            <LocaleSwitcher buttonClassName="h-11 w-11 text-[12px] font-medium tracking-[0.12em] text-current focus-visible:ring-2 focus-visible:ring-current" />
          </>
        )}
      </header>
    );
  }

  // Tungi
  const logo = info?.logo ?? null;
  const logoOnly = isLogoOnly(info);
  const tagline = home ? info?.tagline?.trim() || null : null;
  const nameClass = logoOnly ? "sr-only" : "truncate text-[18px] font-extrabold leading-6 tracking-[-0.01em] text-white";
  const identity = (
    <>
      {logo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logo}
          alt=""
          className={logoOnly ? "h-10 w-auto max-w-[160px] shrink-0 rounded-md object-contain" : "h-10 w-10 shrink-0 rounded-full bg-white object-cover"}
        />
      )}
      <div className="min-w-0">
        {home ? <h1 className={nameClass}>{name}</h1> : <p className={nameClass}>{name}</p>}
        {tagline && <p className="truncate text-[12px] font-medium leading-4 text-gray-400">{tagline}</p>}
      </div>
    </>
  );
  return (
    <header
      className={`top-cap sticky top-0 z-20 flex h-16 items-center gap-2.5 border-b bg-gray-900 pl-[max(16px,env(safe-area-inset-left))] pr-[max(12px,env(safe-area-inset-right))] transition-colors duration-150 lg:hidden ${
        scrolled ? "border-white/[0.06]" : "border-transparent"
      }`}
    >
      {searching ? (
        <>
          <div className="min-w-0 flex-1">
            <SearchInput autoFocus />
          </div>
          {closeButton("rounded-full text-white focus-visible:ring-brand-400")}
        </>
      ) : (
        <>
          {/* On the home page the name is the page's title, not a link to it. */}
          {home ? (
            <div className="flex min-w-0 flex-1 items-center gap-2.5">{identity}</div>
          ) : (
            <Link
              href="/"
              className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
            >
              {identity}
            </Link>
          )}
          <button
            type="button"
            onClick={() => setSearching(true)}
            aria-label={t("header.searchAria")}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gray-800 text-white transition-colors hover:bg-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
          >
            <SearchIcon className="h-[19px] w-[19px]" strokeWidth={2} />
          </button>
          <LocaleSwitcher buttonClassName="h-11 w-11 rounded-full bg-gray-800 text-[13px] font-bold text-white hover:bg-gray-700 focus-visible:ring-2 focus-visible:ring-brand-400" />
        </>
      )}
    </header>
  );
}

/**
 * A trade theme's phone bar with the shop's name in it (Guldasta, Marafon):
 * a search button, the wordmark, the language switch. The search field opens
 * in the bar itself. On the home page the name is the page's h1. The theme's
 * CSS file sets the wordmark's face and where it stands (`.soha-wordmark`).
 */
function SohaWordmarkBar({ store, home, scrolled }: { store?: StoreInfo | null; home: boolean; scrolled: boolean }) {
  const { t } = useTranslations();
  const info = useStoreInfo(store);
  const [searching, setSearching] = useState(false);
  const name = info?.name ?? null;
  const mark = "soha-wordmark flex h-11 min-w-0 items-center px-1 font-head text-[22px] leading-none text-ink";

  return (
    <header
      data-scrolled={scrolled || undefined}
      className={`soha-bar soha-bar--wordmark top-cap sticky top-0 z-20 flex h-14 items-center gap-1 border-b bg-page pl-[max(8px,env(safe-area-inset-left))] pr-[max(8px,env(safe-area-inset-right))] transition-colors duration-150 lg:hidden ${
        scrolled ? "border-line" : "border-transparent"
      }`}
    >
      {searching ? (
        <>
          <div className="min-w-0 flex-1 pl-2">
            <SearchInput autoFocus />
          </div>
          <button
            type="button"
            onClick={() => setSearching(false)}
            aria-label={t("common.close")}
            className="flex h-11 w-11 shrink-0 items-center justify-center text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </>
      ) : (
        <>
          <button
            type="button"
            onClick={() => setSearching(true)}
            aria-label={t("header.searchAria")}
            className="soha-bar-search flex h-11 w-11 shrink-0 items-center justify-center text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
          >
            <SearchIcon className="h-[21px] w-[21px]" strokeWidth={1.7} />
          </button>
          <div className="soha-bar-name flex min-w-0 flex-1 justify-center">
            {name &&
              (home ? (
                <h1 id="store-title" className={mark}>
                  <ShopMark info={info} logoClassName="h-9 max-w-[180px] rounded-md" />
                </h1>
              ) : (
                <Link href="/" className={`${mark} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current`}>
                  <ShopMark info={info} logoClassName="h-9 max-w-[180px] rounded-md" />
                </Link>
              ))}
          </div>
          <LocaleSwitcher buttonClassName="h-11 w-11 text-[12px] font-semibold text-ink focus-visible:ring-2 focus-visible:ring-current" />
        </>
      )}
    </header>
  );
}

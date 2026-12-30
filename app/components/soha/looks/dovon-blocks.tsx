"use client";

import Link from "@/app/components/ShopLink";
import { useEffect, useRef, useState } from "react";
import { usePrice } from "@/hooks/usePrice";
import { useTranslations } from "@/hooks/useTranslations";
import { placeOf } from "@/lib/sample-place";
import type { StoreInfo } from "@/lib/store-api";
import { pagePreview } from "@/lib/theme-preview";
import { ChevronRightIcon, PlusIcon } from "../../icons/ShopIcons";
import { CategoryPhoto, categoryHref, focus } from "../parts";

// Pieces of Dovon's pages used both on the home page (./dovon) and inside the
// shared pages (./dovon-pages). They import nothing of either, so the two can
// load in any order. Paint: app/soha/dovon.css.

export const pill = `dovon-btn ${focus}`;

export type FeatureProduct = { id: string; name: string; image?: string; price: number; priceFrom?: boolean; quantityType: Parameters<ReturnType<typeof usePrice>["parts"]>[1]; optionValues?: string[] };

/**
 * Blocks below the first screen rise into place as they are reached, and the
 * cards in them turn to face the shopper one after another. They are hidden
 * only once this runs, so the page is whole without it, and never when the
 * shopper asked for less motion.
 */
export function useRise() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const blocks = [...root.querySelectorAll<HTMLElement>("[data-rise]")].filter((el) => el.getBoundingClientRect().top > window.innerHeight);
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        // Passed by a jump down the page: there is nothing to play for it.
        if (!e.isIntersecting && e.boundingClientRect.top > 0) continue;
        (e.target as HTMLElement).dataset.rise = "in";
        io.unobserve(e.target);
      }
    });
    for (const el of blocks) {
      el.dataset.rise = "wait";
      io.observe(el);
    }
    return () => {
      io.disconnect();
      for (const el of blocks) el.dataset.rise = "";
    };
  }, []);
  return ref;
}

/** A row to swipe, with a button at each end when it does not fit; past an end it starts over from the other. */
export function Track({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const { t } = useTranslations();
  const ref = useRef<HTMLUListElement>(null);
  const [long, setLong] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const sizes = new ResizeObserver(() => setLong(el.scrollWidth > el.clientWidth + 8));
    sizes.observe(el);
    return () => sizes.disconnect();
  }, []);
  const go = (way: 1 | -1) => {
    const el = ref.current;
    const step = el?.firstElementChild?.getBoundingClientRect().width;
    if (!el || !step) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const end = el.scrollWidth - el.clientWidth;
    const over = way > 0 ? el.scrollLeft > end - 8 : el.scrollLeft < 8;
    const left = over ? (way > 0 ? 0 : end) : el.scrollLeft + way * (step + 12);
    el.scrollTo({ left, behavior: calm ? "auto" : "smooth" });
  };
  return (
    <div className="dovon-track-box">
      <ul ref={ref} className={`dovon-track dovon-turn no-scrollbar ${className}`}>
        {children}
      </ul>
      {long && (
        <button type="button" onClick={() => go(-1)} aria-label={t("home.outfitPrev")} className={`dovon-arrow dovon-arrow--back ${focus}`}>
          <ChevronRightIcon className="h-5 w-5 rotate-180" strokeWidth={2} />
        </button>
      )}
      {long && (
        <button type="button" onClick={() => go(1)} aria-label={t("home.outfitNext")} className={`dovon-arrow ${focus}`}>
          <ChevronRightIcon className="h-5 w-5" strokeWidth={2} />
        </button>
      )}
    </div>
  );
}

type Placed = Pick<StoreInfo, "samples"> | null;

/**
 * The sample picture of a place, only in the owner's preview of a shop with
 * nothing on sale yet: these places stand for one product, and a stranger's
 * photo must not stand over a product of the shop's own. Else null.
 */
export const sampleAt = (info: Placed | undefined, place: string) => (info?.samples?.empty ? placeOf(info, place) : null);

/** The same for the parts of a shared page that are not given the shop: told by the goods they are given. */
export function usePlaces(products: { id: string }[]): Placed {
  const sample = products[0]?.id.startsWith("sample-") ?? false;
  const [held, setHeld] = useState<Placed>(null);
  useEffect(() => {
    const theme = sample ? pagePreview() : null;
    if (!theme) return;
    let live = true;
    void import("@/lib/theme-samples").then((m) => live && setHeld({ samples: m.dressInfo({} as StoreInfo, theme, true).samples }));
    return () => {
      live = false;
    };
  }, [sample]);
  return sample ? held : null;
}

/** One product on a wide panel: its photo with pulsing marks, its words and two ways on beside it. */
export function Feature({ product: p, category, photo }: { product: FeatureProduct; category: { id: string; name: string } | null; photo?: string | null }) {
  const { t } = useTranslations();
  const { parts, partsFrom } = usePrice();
  const price = p.priceFrom ? partsFrom(p.price) : parts(p.price, p.quantityType);
  const sizes = p.optionValues?.slice(0, 3).join(" · ");
  const href = `/products/${p.id}`;
  return (
    <section aria-labelledby="home-feature" data-rise="" className="dovon-feature">
      <div className="dovon-feature-words">
        {category && <p className="dovon-kicker">{category.name}</p>}
        <h2 id="home-feature" className="dovon-title line-clamp-4 break-words">
          {p.name}
        </h2>
        <div className="dovon-feature-ways">
          {category && (
            <Link href={categoryHref(category.id)} className={`${pill} dovon-btn--line`}>
              <span className="truncate">{category.name}</span>
            </Link>
          )}
          <Link href={href} className={pill}>
            {t("home.viewProduct")}
          </Link>
        </div>
      </div>
      <Link href={href} tabIndex={-1} aria-hidden className="dovon-feature-photo">
        <CategoryPhoto key={photo ?? "own"} src={photo ?? p.image ?? null} fit="contain" className="h-full w-full" />
        {p.price > 0 && (
          <span className="dovon-mark dovon-mark--a">
            <span className="dovon-dot">
              <PlusIcon className="h-5 w-5" strokeWidth={1.8} />
            </span>
            <span className="dovon-mark-words">
              {price.amount} {price.suffix}
            </span>
          </span>
        )}
        {sizes && (
          <span className="dovon-mark dovon-mark--b">
            <span className="dovon-dot">
              <PlusIcon className="h-5 w-5" strokeWidth={1.8} />
            </span>
            <span className="dovon-mark-words">{sizes}</span>
          </span>
        )}
      </Link>
    </section>
  );
}

/** The departments' names running by without end; the same words are links above. */
export function Running({ names, star = "★" }: { names: string[]; star?: string }) {
  // Enough words to fill a wide screen whatever the names' length.
  const once = Array.from({ length: Math.max(1, Math.ceil(8 / names.length)) }, () => names).flat();
  return (
    <div aria-hidden data-rise="" className="dovon-running">
      {[0, 1].map((n) => (
        <div key={n} className="dovon-running-set" style={{ animationDuration: `${once.length * 6}s` }}>
          {once.map((name, i) => (
            <span key={i}>
              <span className="dovon-running-word">{name}</span>
              <span className="dovon-running-word">{star}</span>
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

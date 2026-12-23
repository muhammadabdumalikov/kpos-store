"use client";

/* eslint-disable @next/next/no-img-element -- campaign pictures, stored at the size of their place */

import Link from "@/app/components/ShopLink";
import { useEffect, type CSSProperties } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import { usePrice } from "@/hooks/usePrice";
import { formatAmount } from "@/lib/format";
import { usePickedMedia, useThemeMedia } from "@/lib/preview-media";
import type { MediaSlot, ThemeShot } from "@/lib/theme-media";
import { AddControl, CartCount } from "../../AddControl";
import { HomeCard, type HomeProduct } from "../../HomeContent";
import { CardPhoto, type CardModel } from "../../ProductCard";
import { SearchInput } from "../../SearchInput";
import { StatePanel } from "../../StatePanel";
import { BoxIcon, ChevronDownIcon, ChevronRightIcon, SortIcon } from "../../icons/ShopIcons";
import { SohaAbout, categoryHref, focus, type HomeProps, type IntroProps, type SohaParts } from "../parts";
import { JavonBanners } from "./javon-banners";
import { JavonHero } from "./javon-hero";
import { useShotPair } from "./javon-pair";

// Javon: a sneaker shop on black. The shop's name fills the screen from edge
// to edge behind one of its pairs (javon-hero); under it the catalogue, the
// packshots on light boxes, with tall campaign pictures of the shop's own
// pairs set among the cards; then one pair the width of the screen;
// the shop's banners and its facts last. The pictures are the theme's slots,
// filled with the shop's goods (lib/theme-media); an empty slot leaves no gap.
// Roboto Flex for the name and the headings, Onest for the rest.
// Paint: app/soha/javon.css.
//
// Left out, as the shop has no such thing: the heart (no favourites); the bag
// bar (the bar on top has the bag).

/** Nothing above the bar: the hero opens the page under it. */
function Intro() {
  return null;
}

function AfterBar({ info, products }: IntroProps) {
  return <JavonHero info={info} products={products ?? []} />;
}

/** Shoe sizes as a shop says them, "36–41"; other choices listed. */
function sizeRange(values: string[]): string {
  const sizes = values.map((v) => Number(v.replace(",", ".")));
  if (values.length > 2 && sizes.every((n) => n > 0)) return `${Math.min(...sizes)}–${Math.max(...sizes)}`;
  return values.slice(0, 4).join(" · ");
}

/** The card: the packshot on a light box, the "+" in its corner; the name, the sizes and the price under it on the page's black. */
function Card({ card }: { card: CardModel }) {
  const sizes = sizeRange(card.optionValues);
  return (
    <article className="javon-card relative flex h-full min-w-0 flex-col">
      <Link href={`/products/${card.id}`} aria-label={card.spoken} className={`group flex min-w-0 flex-col ${focus}`}>
        <CardPhoto card={card} tile="javon-tile" />
        <strong className="javon-name line-clamp-2 break-words">{card.name}</strong>
        {sizes && <small className="javon-sizes truncate">{sizes}</small>}
        {card.orderLabel && <small className="javon-sizes truncate">{card.orderLabel}</small>}
        <span className={`javon-price flex flex-wrap items-baseline gap-x-1.5 tabular-nums ${card.soldOut ? "text-muted" : ""}`}>
          <span className="whitespace-nowrap">
            {card.amount} {card.suffix}
          </span>
          {card.was && <s className="whitespace-nowrap text-[0.86em] text-muted">{formatAmount(card.was)}</s>}
        </span>
      </Link>
      {/* Laid over the tile; only the control takes taps. */}
      <div className="javon-quick-row pointer-events-none absolute inset-x-0 top-0">
        <div className="javon-quick absolute flex justify-end">
          {card.hasOptions ? (
            <CartCount id={card.id} unit={card.unit} />
          ) : (
            <AddControl id={card.id} name={card.name} price={card.price} max={card.max} soldOut={card.soldOut} unit={card.unit} shape="corner" />
          )}
        </div>
      </div>
    </article>
  );
}

const SORTS = [
  { value: "new", key: "catalog.sort.new" },
  { value: "price_asc", key: "catalog.sort.priceAsc" },
  { value: "price_desc", key: "catalog.sort.priceDesc" },
] as const;

/** The sort: a pill that opens its three orders; any but the newest opens the catalogue in it. */
function Sort() {
  const { t } = useTranslations();
  return (
    <details className="javon-sort">
      <summary className={`javon-outline javon-sort-trigger ${focus}`}>
        <SortIcon className="h-4 w-4" strokeWidth={1.7} />
        <span>{t("catalog.sort.new")}</span>
        <ChevronDownIcon className="javon-sort-chevron h-3 w-3" strokeWidth={2} />
      </summary>
      <div className="javon-sort-options">
        {SORTS.map((s) =>
          s.value === "new" ? (
            <span key={s.value} aria-current="true" className="javon-sort-option">
              {t(s.key)}
              <i aria-hidden className="javon-sort-check" />
            </span>
          ) : (
            <Link key={s.value} href={`/catalog?sort=${s.value}`} className={`javon-sort-option ${focus}`}>
              {t(s.key)}
            </Link>
          ),
        )}
      </div>
    </details>
  );
}

/** A picture of one of the shop's pairs, its name and price on it, leading to it. */
function Shot({ slot, shot, held, className, big = false }: { slot: MediaSlot; shot: ThemeShot; held: HomeProduct[]; className: string; big?: boolean }) {
  const { t } = useTranslations();
  const { format, partsFrom } = usePrice();
  const pair = useShotPair(shot, held);
  const from = pair?.priceFrom ? partsFrom(pair.price) : null;
  const picture = <img src={shot.src} alt="" loading="lazy" decoding="async" draggable={false} />;
  const place = { "data-slot": slot, "data-own": shot.own || undefined };
  if (!pair) {
    return (
      <div className={`shot ${className}`} {...place}>
        {picture}
      </div>
    );
  }
  return (
    <Link href={`/products/${pair.id}`} className={`shot ${className} ${focus}`} {...place}>
      {picture}
      <span className="shot-what">
        <strong className="line-clamp-3 break-words">{pair.name}</strong>
        <span className="tabular-nums">{from ? `${from.amount} ${from.suffix}`.trim() : format(pair.price, pair.quantityType)}</span>
        {big && (
          <span className="shot-go">
            {t("home.viewProduct")}
            <ChevronRightIcon className="h-4 w-4" strokeWidth={2} />
          </span>
        )}
      </span>
    </Link>
  );
}

/** In the dashboard's preview: goes to the place whose picture the owner has just changed. */
function useLook() {
  const { look } = usePickedMedia();
  useEffect(() => {
    if (!look) return;
    if (look.slot === "hero") window.scrollTo({ top: 0, behavior: "smooth" });
    else document.querySelector(`[data-slot="${look.slot}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [look]);
}

/** Cards beside a tall picture on a wide screen: two rows of two. */
const BESIDE = 4;
const COLS = 4;

function Home({ info, categories, products, sections, total, sharedLead, banners = [] }: HomeProps) {
  const { t } = useTranslations();
  const media = useThemeMedia(info);
  useLook();
  const held = [...products, ...sections.flatMap((s) => s.products)];
  const tall = (["first", "second"] as const).flatMap((slot) => (media[slot] ? [{ slot, shot: media[slot] }] : []));
  // A tall picture needs its four cards beside it, or the grid has holes.
  const shots = tall.slice(0, Math.floor(products.length / BESIDE));
  const rest = (products.length - shots.length * BESIDE) % COLS;
  const card = (p: HomeProduct) => (
    <div key={p.id} className="min-w-0">
      <HomeCard product={p} sharedLead={sharedLead} />
    </div>
  );

  return (
    <>
      <section id="catalog" aria-labelledby="home-catalog" className="javon-catalog">
        <div className="javon-top">
          <h2 id="home-catalog" className="javon-h2">
            {t("home.catalog")}
          </h2>
          {total > 0 && <span className="javon-count tabular-nums">{total}</span>}
          <div className="javon-tools">
            <div className="javon-find">
              <SearchInput />
            </div>
            <Sort />
          </div>
        </div>
        {categories.length > 1 && (
          <nav aria-label={t("home.categories")} className="javon-tabs no-scrollbar">
            <span aria-current="page" className="javon-tab javon-tab--on">
              {t("home.seeAll")}
            </span>
            {categories.map((c) => (
              <Link key={c.id} href={categoryHref(c.id)} className={`javon-tab ${focus}`}>
                <span className="truncate">{c.name}</span>
              </Link>
            ))}
          </nav>
        )}
        {products.length > 0 ? (
          <div className="javon-grid">
            {shots.flatMap(({ slot, shot }, i) => [
              ...products.slice(i * BESIDE, (i + 1) * BESIDE).map(card),
              <Shot key={slot} slot={slot} shot={shot} held={held} className={`shot--tall shot--tall-${i + 1}`} />,
            ])}
            {products.slice(shots.length * BESIDE).map(card)}
            {total > products.length && (
              <Link href="/catalog" className={`javon-end ${focus}`} style={{ "--span": COLS - rest } as CSSProperties} data-odd={products.length % 2 === 1 || undefined}>
                <strong>{t("home.wholeCatalog")}</strong>
                <span className="tabular-nums">{total}</span>
                <ChevronRightIcon className="h-7 w-7" strokeWidth={1.6} />
              </Link>
            )}
          </div>
        ) : (
          <StatePanel icon={<BoxIcon className="h-7 w-7" />} title={t("home.emptyTitle")} body={t("home.emptyBody")} />
        )}
      </section>

      {media.wide && <Shot slot="wide" shot={media.wide} held={held} className="shot--wide" big />}
      <JavonBanners banners={banners} />
      <SohaAbout info={info} orderLead={sharedLead} />
    </>
  );
}

export const javon: SohaParts = { Intro, AfterBar, Home, Card };

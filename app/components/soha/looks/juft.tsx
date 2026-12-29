"use client";
/* eslint-disable @next/next/no-img-element -- shop photos come from whatever host the shop's storage uses */

import Link from "@/app/components/ShopLink";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useCategoryNames } from "@/hooks/useCategoryNames";
import { usePrice } from "@/hooks/usePrice";
import { useTranslations } from "@/hooks/useTranslations";
import { formatAmount } from "@/lib/format";
import { usePlainTones, type PlacePart, type PlainTone } from "@/lib/photo-ground";
import { stockOf } from "@/lib/stock";
import type { ShopCover } from "../../shop-facts";
import { CartCount } from "../../AddControl";
import { HomeCard, type HomeCategory, type HomeProduct } from "../../HomeContent";
import { STORE_HERO_ID } from "../../MobileHeader";
import type { CardModel } from "../../ProductCard";
import { StatePanel } from "../../StatePanel";
import { BoxIcon, ChevronRightIcon } from "../../icons/ShopIcons";
import { Filled, useWhole } from "../Filled";
import { CoverImg, DEALS_HREF, categoryHref, dealsOf, focus, useShopFace, type HomeProps, type IntroProps, type SohaParts } from "../parts";
import { JavonBanners } from "./javon-banners";
import { openQuick } from "./qator-ask";

// Juft ("a pair"): a clothes brand shown in pairs of photos. The direction is
// toteme.com (the owner's pick of 2026-12-29), its colours, sizes and motion
// measured there and drawn anew; the owner's two changes to it: the words of
// the opening pair stand on the first screen, and a card has a small "+".
// White, one thin sans in small sizes, nothing drawn: two photos of half a
// screen with a word on each, one photo framed by white, then rows of four
// with no gaps between them, and pairs again.
//
// The bar, the menu and the footer: juft-chrome.tsx. The catalogue's own
// controls: juft-catalog.tsx. The "+" panel and the product page are Qator's
// (qator-quick.tsx, qator-product.tsx), painted here. Paint: app/soha/juft.css.

/** The name is in the bar, which lies on the pair: nothing stands above it. */
function Intro() {
  return null;
}

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** One half of a pair, and where it leads: a category or, in a shop with fewer than two, a product. */
type Lead = { id: string; href: string; title: string; image: string; product: HomeProduct | null };

/** The photos the pairs are made of, no photo twice: every category's, else the newest products'. */
function leadsOf(categories: HomeCategory[], products: HomeProduct[]): Lead[] {
  const seen = new Set<string>();
  const once = (image: string | null | undefined): image is string => Boolean(image) && !seen.has(image!) && Boolean(seen.add(image!));
  const kinds = categories.flatMap((c): Lead[] => (once(c.image) ? [{ id: c.id, href: categoryHref(c.id), title: c.name, image: c.image!, product: null }] : []));
  if (kinds.length >= 2) return kinds;
  seen.clear();
  return products.flatMap((p): Lead[] =>
    !stockOf(p.quantity, p.preorder).soldOut && once(p.image) ? [{ id: p.id, href: `/products/${p.id}`, title: p.name, image: p.image, product: p }] : []
  );
}

function useMoney() {
  const { t } = useTranslations();
  const { format, partsFrom } = usePrice();
  return (p: HomeProduct) => {
    if (p.price <= 0) return t("product.priceOnRequest");
    const from = partsFrom(p.price);
    return p.priceFrom ? `${from.amount} ${from.suffix}`.trim() : format(p.price, p.quantityType);
  };
}

/** `--u` of juft.css: the words grow with the window. */
const unit = () => Math.min(1.4, Math.max(1, 0.04 + window.innerWidth * 0.000667));

/** Where the title and the line under it stand on a half. */
const wordsAt = (_: number, h: number): PlacePart[] => {
  const up = (px: number) => Math.max(0, 1 - (px * unit()) / h);
  return [
    [0.28, 0.72, up(132), up(106)],
    [0.4, 0.6, up(102), up(78)],
  ];
};

/** Where the bar's own words lie on the opening pair: the menu and half of the name on the left photo, the other half and the tools on the right. */
const barAt = (left: boolean) => (w: number, h: number): PlacePart[] => {
  const u = unit();
  const on = (from: number, to: number): PlacePart => [from, to, (24 * u) / h, (48 * u) / h, 0.97];
  // A phone's bar lies on one photo, from edge to edge.
  if (w > window.innerWidth * 0.75) return [on(0, 1)];
  return left ? [on(0, (270 * u) / w), on(1 - (150 * u) / w, 1)] : [on(0, (150 * u) / w), on(1 - (215 * u) / w, 1)];
};
const BAR_AT = { left: barAt(true), right: barAt(false) };

/** One colour for two parts; `mixed` where each asks for its own. */
const both = (a: PlainTone, b: PlainTone): PlainTone => (a === b ? a : "mixed");

/** `side`: the half opens the page, on that side of the pair; it says what the bar reads on it. */
function Half({ lead, side = null, onTop }: { lead: Lead; side?: "left" | "right" | null; onTop?: (tone: PlainTone) => void }) {
  const { t } = useTranslations();
  const money = useMoney();
  const ref = useRef<HTMLImageElement>(null);
  const whole = useWhole(ref, lead.image, true);
  const words = usePlainTones(ref, lead.image, whole, wordsAt);
  // Read from the whole place, not from the photo: that one steps down when the bar needs a ground of its own.
  const place = useRef<HTMLSpanElement>(null);
  const top = usePlainTones(place, side && lead.image, whole, BAR_AT[side ?? "left"])?.reduce(both);
  const eager = side !== null;
  useEffect(() => {
    if (top) onTop?.(top);
  }, [top, onTop]);
  return (
    <Link href={lead.href} className={`juft-half ${focus}`} data-tone={words?.reduce(both)}>
      <span ref={place} className="juft-half-photo">
        <img ref={ref} data-packshot={whole || undefined} src={lead.image} alt="" loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async" draggable={false} />
      </span>
      <span className="juft-words">
        <strong className="line-clamp-2 break-words">{lead.title}</strong>
        <span className="juft-line">{lead.product ? money(lead.product) : t("home.viewProduct")}</span>
      </span>
    </Link>
  );
}

/** The shop's own words, in place of a photo the opening pair is short of. */
function Said({ info }: { info: IntroProps["info"] }) {
  const { t } = useTranslations();
  const face = useShopFace(info);
  return (
    <Link href="/catalog" className={`juft-half ${focus}`} data-tone="ink">
      <span className="juft-half-photo" />
      <span className="juft-words">
        <strong className="line-clamp-3 break-words">{face.tagline ?? face.name}</strong>
        <span className="juft-line">{t("home.heroCta")}</span>
      </span>
    </Link>
  );
}

function AfterBar({ info, products = [], categories: given = [] }: IntroProps) {
  const { t } = useTranslations();
  const categories = useCategoryNames(given);
  const [left, right] = useMemo(() => leadsOf(categories, products), [categories, products]);
  const [tops, setTops] = useState<{ left?: PlainTone; right?: PlainTone }>({});
  const onLeft = useCallback((tone: PlainTone) => setTops((v) => ({ ...v, left: tone })), []);
  const onRight = useCallback((tone: PlainTone) => setTops((v) => ({ ...v, right: tone })), []);
  const over = right ? tops.right : "ink";
  return (
    <section
      id={STORE_HERO_ID}
      aria-label={t(left ? "home.sections" : "nav.catalog")}
      className="hero juft-pair juft-open juft-bleed"
      // A phone's bar lies on the first alone.
      data-top-phone={left ? tops.left : "ink"}
      // `mixed` gives the bar a ground of its own, and the photos start under it.
      data-top={left ? tops.left && over && both(tops.left, over) : "ink"}
      data-one={!left || undefined}
    >
      {left && <Half key={left.id} lead={left} side="left" onTop={onLeft} />}
      {right ? <Half key={right.id} lead={right} side="right" onTop={onRight} /> : <Said info={info} />}
    </section>
  );
}

function Pair({ leads }: { leads: Lead[] }) {
  return (
    <div className="juft-pair juft-bleed">
      {leads.map((l) => (
        <Half key={l.id} lead={l} />
      ))}
    </div>
  );
}

/** One photo framed by the page's white, its words under it. The photo leads where the line does. */
function Framed({ href, title, line, ratio, children }: { href: string; title: string; line: string; ratio: number | null; children: ReactNode }) {
  return (
    <section className="juft-frame juft-bleed" style={ratio ? ({ "--ratio": ratio } as CSSProperties) : undefined}>
      <div className="juft-frame-room">
        <Link href={href} tabIndex={-1} aria-hidden className="juft-frame-photo">
          {children}
        </Link>
      </div>
      <h2 className="line-clamp-3 break-words">{title}</h2>
      <Link href={href} aria-label={`${title}: ${line}`} className={`juft-line ${focus}`}>
        {line}
      </Link>
    </section>
  );
}

/** The shop's cover at its own shape. */
function FramedCover({ info, cover }: { info: IntroProps["info"]; cover: ShopCover }) {
  const { t } = useTranslations();
  const room = useRef<HTMLSpanElement>(null);
  // Most covers are twice as wide as tall; the picture says its own shape once it is here.
  const [ratio, setRatio] = useState(2);
  useEffect(() => {
    const img = room.current?.querySelector("img");
    if (!img) return;
    const tell = () => img.naturalWidth > 0 && setRatio(img.naturalWidth / img.naturalHeight);
    if (img.complete) tell();
    img.addEventListener("load", tell);
    return () => img.removeEventListener("load", tell);
  }, [cover.url, cover.phone]);
  return (
    <Framed href="/catalog" title={info.tagline?.trim() || info.name || t("nav.catalog")} line={t("home.heroCta")} ratio={ratio}>
      <span ref={room} className="contents">
        <CoverImg cover={cover} alt="" loading="lazy" />
      </span>
    </Framed>
  );
}

function FramedProduct({ product: p }: { product: HomeProduct }) {
  const money = useMoney();
  return (
    <Framed href={`/products/${p.id}`} title={p.name} line={money(p)} ratio={null}>
      <Filled src={p.image!} />
    </Framed>
  );
}

/** Fades a photo in once it has loaded, unless it was there before the page came alive. */
function Shot({ src, first, onError }: { src: string; first: boolean; onError?: () => void }) {
  const ref = useRef<HTMLImageElement>(null);
  const whole = useWhole(ref, src);
  useEffect(() => {
    const img = ref.current;
    if (!img || img.complete) return;
    img.dataset.wait = "";
    const done = () => delete img.dataset.wait;
    img.addEventListener("load", done);
    img.addEventListener("error", done);
    return () => {
      done();
      img.removeEventListener("load", done);
      img.removeEventListener("error", done);
    };
  }, []);
  return <img ref={ref} data-packshot={whole || undefined} src={src} alt="" loading={first ? "lazy" : "eager"} decoding="async" draggable={false} onError={onError} />;
}

const VALUES = 6;
const GAP = "\u2002"; // an en space: two plain ones would fall into one

/**
 * The card: the photo, the name and the price in small letters under its
 * middle. Under the pointer two arrows, a line that says which photo it is,
 * and the sizes in place of the label; a finger swipes the photos. All but
 * the first are fetched only then.
 */
function Card({ card }: { card: CardModel }) {
  const { t } = useTranslations();
  const slides = useRef<HTMLSpanElement>(null);
  const [near, setNear] = useState(false);
  const [at, setAt] = useState(0);
  const { photos, pill } = card;
  const many = photos.length > 1 && !card.soldOut;
  const shown = many ? photos : photos.slice(0, 1);
  const label = pill?.text ?? card.orderLabel;
  const values = card.soldOut ? [] : card.optionValues;
  const go = (by: 1 | -1) => {
    const el = slides.current;
    if (!el) return;
    setNear(true);
    const next = (at + by + shown.length) % shown.length;
    el.scrollTo({ left: next * el.clientWidth, behavior: calm() ? "instant" : "smooth" });
  };
  // For a mouse alone: the product page has every photo for the rest.
  const arrow = (by: 1 | -1) => (
    <button type="button" tabIndex={-1} aria-hidden onClick={() => go(by)} data-to={by < 0 ? "prev" : "next"} className="juft-arrow">
      <ChevronRightIcon className="h-4 w-4" strokeWidth={1.5} />
    </button>
  );
  return (
    <article className="juft-card" data-sold={card.soldOut || undefined} onPointerEnter={many ? () => setNear(true) : undefined} onPointerDown={many ? () => setNear(true) : undefined}>
      <Link href={`/products/${card.id}`} aria-label={card.spoken} className={focus}>
        <span className="juft-shot">
          <span
            ref={slides}
            className="juft-slides no-scrollbar"
            onScroll={
              many
                ? (e) => {
                    const el = e.currentTarget;
                    if (el.clientWidth > 0) setAt(Math.round(el.scrollLeft / el.clientWidth));
                  }
                : undefined
            }
          >
            {shown.map((src, i) => (
              <span key={src}>{(i === 0 || near) && <Shot src={src} first={i === 0} onError={i === 0 ? card.onImageError : undefined} />}</span>
            ))}
            {shown.length === 0 && (
              <span className="juft-none">
                <BoxIcon className="h-9 w-9" strokeWidth={0.8} />
                <span className="sr-only">{t("product.noPhoto")}</span>
              </span>
            )}
          </span>
        </span>
        <span className="juft-info">
          <h3 className="truncate">{card.name}</h3>
          <span>
            <span className="whitespace-nowrap">
              {card.amount} {card.suffix}
            </span>
            {card.was && <s className="whitespace-nowrap">{formatAmount(card.was)}</s>}
          </span>
          {(label || values.length > 0) && (
            <small>
              {label && <span>{label}</span>}
              {values.length > 0 && (
                <span aria-hidden className="truncate">
                  {values.slice(0, VALUES).join(GAP)}
                  {values.length > VALUES && `${GAP}+${values.length - VALUES}`}
                </span>
              )}
            </small>
          )}
        </span>
      </Link>
      {/* Laid over the photo; only the buttons take the pointer. */}
      <div className="juft-over">
        {many && (
          <>
            {arrow(-1)}
            {arrow(1)}
            <span aria-hidden className="juft-which">
              {shown.map((src, i) => (
                <i key={src} data-on={i === at || undefined} />
              ))}
            </span>
          </>
        )}
        <CartCount id={card.id} unit={card.unit} />
        {!card.soldOut && (
          <button type="button" onClick={() => openQuick(card)} aria-label={`${card.name}: ${t("product.quickView")}`} aria-haspopup="dialog" className={`juft-plus ${focus}`}>
            <i aria-hidden />
          </button>
        )}
      </div>
    </article>
  );
}

const ROW = 4;

function Part({ id, title, all, products }: { id: string; title: string; all: { href: string; aria: string } | null; products: HomeProduct[] }) {
  const { t } = useTranslations();
  return (
    <section aria-labelledby={id} className="juft-part">
      <div className="juft-head">
        <h2 id={id} className="min-w-0 break-words">
          {title}
        </h2>
        {all && (
          <Link href={all.href} aria-label={all.aria} className={`juft-line ${focus}`}>
            {t("home.seeAll")}
          </Link>
        )}
      </div>
      <ul className="juft-grid">
        {products.map((p) => (
          <li key={p.id}>
            {/* Every card says its own lead time: this page has no line that says it for all. */}
            <HomeCard product={p} sharedLead={null} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A product without a photo goes last. */
const photosFirst = (list: HomeProduct[]) => [...list.filter((p) => p.image), ...list.filter((p) => !p.image)];

function Home({ info, categories, products, sections, total, deals: marked = null, banners = [] }: HomeProps) {
  const { t } = useTranslations();
  const { cover } = useShopFace(info);
  const shelved = sections.length > 0;
  const all = useMemo(() => [...products, ...sections.flatMap((s) => s.products)], [products, sections]);
  const leads = useMemo(() => leadsOf(categories, all), [categories, all]);
  // The first two opened the page. Only categories come again: products stand in the rows.
  const kinds = leads.slice(2).filter((l) => l.product === null);
  const pairs = [kinds.slice(0, 2), kinds.slice(2, 4)].filter((p) => p.length === 2);

  // What the page has shown already goes last in the rows after it.
  const shown = new Set(leads.slice(0, 2).map((l) => l.image));
  const framed = !cover.url && all.length > ROW + 2 ? all.find((p) => p.image && !shown.has(p.image) && !stockOf(p.quantity, p.preorder).soldOut) : undefined;
  if (framed) shown.add(framed.image!);
  const fresh = (list: HomeProduct[], size: number) => {
    const isShown = (p: HomeProduct) => Boolean(p.image && shown.has(p.image));
    const row = photosFirst([...list.filter((p) => !isShown(p)), ...list.filter(isShown)]).slice(0, size);
    row.forEach((p) => p.image && shown.add(p.image));
    return row;
  };
  // A shop with more than this page holds shows two full rows, a small one all it has.
  const first = fresh(products, total > products.length ? 2 * ROW : products.length);
  const deals = shelved && marked ? fresh(dealsOf(marked.products, []), ROW) : [];
  const shelves = sections.map((s) => ({ ...s, products: fresh(s.products, ROW) }));

  const shelf = (s: (typeof shelves)[number]) => (
    <Part key={s.id} id={`home-shelf-${s.id}`} title={s.name} all={{ href: categoryHref(s.id), aria: `${t("home.seeAll")}: ${s.name}` }} products={s.products} />
  );

  return (
    <>
      {info && cover.url ? <FramedCover info={info} cover={cover} /> : framed && <FramedProduct product={framed} />}

      {products.length === 0 ? (
        <section className="juft-part">
          <StatePanel icon={<BoxIcon className="h-7 w-7" />} title={t("home.emptyTitle")} body={t("home.emptyBody")} />
        </section>
      ) : (
        <Part
          id="home-products"
          title={t(total > products.length ? "home.newArrivals" : "home.popular")}
          all={total > products.length ? { href: "/catalog", aria: t("home.allProducts") } : null}
          products={first}
        />
      )}

      {pairs[0] && <Pair leads={pairs[0]} />}
      {deals.length >= 2 && <Part id="home-deals" title={t("home.deals")} all={{ href: DEALS_HREF, aria: `${t("home.seeAll")}: ${t("home.deals")}` }} products={deals} />}
      {shelves.slice(0, 2).map(shelf)}
      {pairs[1] && <Pair leads={pairs[1]} />}
      {shelves.slice(2).map(shelf)}
      <JavonBanners banners={banners} />
    </>
  );
}

export const juft: SohaParts = { Intro, AfterBar, Home, Card };

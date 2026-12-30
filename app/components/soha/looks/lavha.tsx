"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */

import Link from "@/app/components/ShopLink";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { usePrice } from "@/hooks/usePrice";
import { useTranslations } from "@/hooks/useTranslations";
import { formatAmount, formatPhone } from "@/lib/format";
import { placeOf } from "@/lib/sample-place";
import type { StoreBanner } from "@/lib/store-api";
import { AddControl, CartCount } from "../../AddControl";
import { HomeCard, type HomeCategory, type HomeProduct, type HomeSection } from "../../HomeContent";
import type { CardModel } from "../../ProductCard";
import { StatePanel } from "../../StatePanel";
import { BoxIcon, ChevronRightIcon } from "../../icons/ShopIcons";
import { useReveal, useSecondPhoto } from "../motion";
import { ShopVideo } from "../ShopVideo";
import { CategoryPhoto, CoverPhoto, categoryHref, dealsOf, focus, useShopFace, type HomeProps, type IntroProps, type SohaParts } from "../parts";
import { LavhaQuickView } from "./lavha-quick";

// Lavha: clothes, sold by collection. The page follows Shopify's Impulse demo
// block for block (looked at 2026-12-29, written anew): the cover from edge to
// edge with the shop's line and a few of its goods marked on it, four
// collections, a row of five goods, two collections side by side, another row,
// a collection across the page, the shop's own story, its banners, the other
// collections as a mosaic, and three facts under line drawings. Its bar and
// footer: lavha-chrome.tsx. Paint and motion: app/soha/lavha.css.

/** The bar (lavha-chrome) opens the page; nothing goes above it. */
function Intro() {
  return null;
}

/** Where the marks stand on the cover, in percent: wide, then phone. */
const MARKS = [
  { x: 25, y: 53, px: 10, py: 61 },
  { x: 58, y: 49, px: 38, py: 51 },
  { x: 77, y: 67, px: 83, py: 65 },
];

/** A "+" on the cover: one of the shop's goods, named and priced when it is pressed. */
function Mark({ product: p, at }: { product: HomeProduct; at: (typeof MARKS)[number] }) {
  const { t } = useTranslations();
  const { format, partsFrom } = usePrice();
  const id = useId();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);
  const from = partsFrom(p.price);
  return (
    <div
      ref={box}
      className="lv-mark"
      data-open={open || undefined}
      data-edge={at.px < 25 ? "left" : at.px > 75 ? "right" : undefined}
      style={{ "--x": `${at.x}%`, "--y": `${at.y}%`, "--px": `${at.px}%`, "--py": `${at.py}%` } as React.CSSProperties}
    >
      <button type="button" aria-expanded={open} aria-controls={id} aria-label={p.name} onClick={() => setOpen((v) => !v)} className={focus}>
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
          <path d="M10 2v16M2 10h16" />
        </svg>
      </button>
      {open && (
        <div id={id} className="lv-mark-card">
          <p>{p.name}</p>
          <p className="tabular-nums">{p.price <= 0 ? t("product.priceOnRequest") : p.priceFrom ? `${from.amount} ${from.suffix}` : format(p.price, p.quantityType)}</p>
          <Link href={`/products/${p.id}`} className={focus}>
            {t("home.viewProduct")}
            <ChevronRightIcon className="h-3 w-3" strokeWidth={2.4} />
          </Link>
        </div>
      )}
    </div>
  );
}

/**
 * The cover as wide as the screen, the shop's name, line and a way in on its
 * lower left; on a phone the words stand under it. Without a cover the words
 * stand alone and the bar keeps its white.
 */
function AfterBar({ info, products = [] }: IntroProps) {
  const { t } = useTranslations();
  const { name, tagline, cover } = useShopFace(info);
  const marked = products.filter((p) => p.image).slice(0, MARKS.length);
  const words = (
    <div className="lv-hero-words">
      <p className="lv-hero-title">{name}</p>
      {tagline && <p>{tagline}</p>}
      <Link href="/catalog" className={`lv-btn ${focus}`}>
        {t("home.heroCta")}
      </Link>
    </div>
  );
  if (!cover.url) return tagline ? <section className="lv-hero lv-hero-bare">{words}</section> : null;
  return (
    <section className="lv-hero lv-hero-photo">
      <div className="lv-hero-cover">
        <CoverPhoto cover={cover} className="lv-fade" />
        {marked.map((p, i) => (
          <Mark key={p.id} product={p} at={MARKS[i]} />
        ))}
      </div>
      {words}
    </section>
  );
}

/** The one label, square in the photo's upper right corner. */
const TAG: Record<string, string> = { sale: "lv-tag-sale", new: "lv-tag-new", popular: "lv-tag-new", soldOut: "lv-tag-plain", low: "lv-tag-plain" };

/**
 * The card: the photo, the name and the price under it. Under a mouse the
 * second photo comes in and a bar opens the product over the page; a phone
 * keeps the small "+", which goes straight to the cart.
 */
function Card({ card }: { card: CardModel }) {
  const { t } = useTranslations();
  const second = useSecondPhoto(card.id);
  const [quick, setQuick] = useState(false);
  return (
    <article className="lv-card" onPointerEnter={second.onPointerEnter}>
      <Link href={`/products/${card.id}`} aria-label={card.spoken} className={focus}>
        <div className="lv-card-photo aspect-card">
          {card.image ? (
            <img src={card.image} alt="" loading="lazy" decoding="async" onError={card.onImageError} data-out={card.soldOut || undefined} />
          ) : (
            <span>
              <BoxIcon className="h-9 w-9" />
              <span className="sr-only">{t("product.noPhoto")}</span>
            </span>
          )}
          {card.image && second.photo && <img src={second.photo} alt="" className="lv-card-second" />}
          {card.pill && <span className={`lv-tag tabular-nums ${TAG[card.pill.kind]}`}>{card.pill.text}</span>}
        </div>
        <h3>{card.name}</h3>
        <p className="lv-card-price tabular-nums">
          {card.was && <s>{formatAmount(card.was)}</s>}
          <span className={card.soldOut ? "text-muted" : ""}>
            {card.amount} {card.suffix}
          </span>
          {card.was && <span className="lv-save">−{formatAmount(card.was - card.price)}</span>}
        </p>
        {card.orderLabel && <p className="lv-card-order">{card.orderLabel}</p>}
      </Link>
      {/* Laid over the photo; only the controls take taps. */}
      <div className="lv-card-over aspect-card">
        <button type="button" onClick={() => setQuick(true)} aria-haspopup="dialog" aria-label={`${t("home.viewProduct")}: ${card.name}`} className={`lv-card-quick ${focus}`}>
          {t("home.viewProduct")}
        </button>
        <div className="lv-card-add">
          {card.hasOptions ? (
            <CartCount id={card.id} unit={card.unit} />
          ) : (
            <AddControl id={card.id} name={card.name} price={card.price} max={card.max} soldOut={card.soldOut} unit={card.unit} shape="corner" />
          )}
        </div>
      </div>
      <LavhaQuickView card={card} open={quick} onClose={() => setQuick(false)} />
    </article>
  );
}

/** A picture that comes in when it is first scrolled to. */
function Seen({ className, children }: { className: string; children: ReactNode }) {
  const ref = useReveal<HTMLDivElement>();
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

const FIRST = 4;

/** Four collections, upright, the name under each. */
function Collections({ categories }: { categories: HomeCategory[] }) {
  const { t } = useTranslations();
  return (
    <section aria-label={t("home.categories")} className="lv-page lv-gap">
      <ul className="lv-tiles" data-count={categories.length}>
        {categories.map((c) => (
          <li key={c.id}>
            <Link href={categoryHref(c.id)} className={focus}>
              <Seen className="lv-tile-photo lv-reveal">
                <CategoryPhoto src={c.image} className="h-full w-full" />
              </Seen>
              <span>{c.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A titled row of five goods; on a phone it is swiped and slides in from the right. */
function Row({ id, title, list, all, wrap = false, sharedLead }: { id: string; title: string; list: HomeProduct[]; all: boolean; wrap?: boolean; sharedLead: string | null }) {
  const { t } = useTranslations();
  const ref = useReveal<HTMLUListElement>();
  return (
    <section aria-labelledby={id} className="lv-page lv-gap">
      <div className="lv-title">
        <h2 id={id}>{title}</h2>
        {all && (
          <Link href="/catalog" aria-label={t("home.allProducts")} className={`lv-btn lv-btn-line ${focus}`}>
            {t("home.seeAll")}
          </Link>
        )}
      </div>
      <div className={wrap ? "" : "lv-row-clip"}>
        <ul ref={wrap ? undefined : ref} className={`lv-row ${wrap ? "lv-row-wrap" : "no-scrollbar"}`}>
          {list.map((p) => (
            <li key={p.id}>
              <HomeCard product={p} sharedLead={sharedLead} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** What a collection holds, in the names of its first goods. */
const inside = (s: HomeSection) =>
  s.products
    .slice(0, 3)
    .map((p) => p.name)
    .join(", ");

/** A picture for a collection's large block: one of its goods further down the list, which the rows above have not shown. */
const pictureOf = (s: HomeSection, tile: string | null) => s.products.findLast((p) => p.image && p.image !== tile)?.image ?? tile;

function Promos({ info, list, tiles }: { info: HomeProps["info"]; list: HomeSection[]; tiles: Map<string, string | null> }) {
  const { t } = useTranslations();
  return (
    <div className="lv-promos lv-gap">
      {list.map((s, i) => (
        <section key={s.id} aria-labelledby={`home-shelf-${s.id}`}>
          <Seen className="lv-cover lv-reveal">
            <CategoryPhoto src={placeOf(info, `promo-${i + 1}`, pictureOf(s, tiles.get(s.id) ?? null))} className="h-full w-full" />
          </Seen>
          <div className="lv-over">
            <h2 id={`home-shelf-${s.id}`}>{s.name}</h2>
            <p className="line-clamp-2">{inside(s)}</p>
            <Link href={categoryHref(s.id)} aria-label={`${t("home.seeAll")}: ${s.name}`} className={`lv-btn ${focus}`}>
              {t("home.viewProduct")}
            </Link>
          </div>
        </section>
      ))}
    </div>
  );
}

/** One collection across the page, its words rising into place. */
function Wide({ section: s, tile, video }: { section: HomeSection; tile: string | null; video?: string | null }) {
  const { t } = useTranslations();
  const ref = useReveal<HTMLElement>();
  return (
    <section ref={ref} aria-labelledby={`home-shelf-${s.id}`} className="lv-wide-hero lv-gap">
      <div className="lv-cover">
        <CategoryPhoto src={pictureOf(s, tile)} className="h-full w-full" />
        <ShopVideo src={video} />
      </div>
      <div className="lv-over lv-rise">
        <h2 id={`home-shelf-${s.id}`}>{s.name}</h2>
        <p className="line-clamp-2">{inside(s)}</p>
        <Link href={categoryHref(s.id)} aria-label={`${t("home.seeAll")}: ${s.name}`} className={`lv-btn ${focus}`}>
          {t("home.viewProduct")}
        </Link>
      </div>
    </section>
  );
}

// What the sample shop says of itself, for the owner trying the theme on an empty shop.
const SAMPLE_STORY = "Uslub gʻoyalari, mavsumiy qaydlar va toʻplamlarimizga jon kirituvchi mazmunli hikoyalarni oʻqing.";

/** The shop about itself, beside two of its pictures: a square laid over an arch. */
function Story({ info, photos }: { info: IntroProps["info"]; photos: string[] }) {
  const { t } = useTranslations();
  const { tagline, contacts, facts } = useShopFace(info);
  // The shop's own line always comes first; the sample's stands only in the preview of an empty shop.
  const text = tagline ?? (info?.samples?.empty ? SAMPLE_STORY : null) ?? facts.find((f) => f.detail)?.detail ?? null;
  const chat = contacts.find((c) => c.key !== "phone") ?? contacts[0] ?? null;
  const square = placeOf(info, "journal-1", photos[0]);
  const arch = placeOf(info, "journal-2", photos[1]);
  if (!text || photos.length < 2) return null;
  return (
    <section aria-labelledby="home-about" className="lv-story lv-gap">
      <div className="lv-story-words">
        <h2 id="home-about">{t("home.about")}</h2>
        <p>{text}</p>
        {chat && (
          <a href={chat.href} target={chat.key === "phone" ? undefined : "_blank"} rel="noopener noreferrer" className={`lv-btn lv-btn-dark ${focus}`}>
            {chat.key === "phone" ? t("home.call") : t("product.askSeller")}
          </a>
        )}
      </div>
      <div className="lv-story-photos" aria-hidden>
        <Seen className="lv-story-square lv-reveal">
          <CategoryPhoto src={square} className="h-full w-full" />
        </Seen>
        <Seen className="lv-story-arch lv-reveal">
          <CategoryPhoto src={arch} className="h-full w-full" />
        </Seen>
      </div>
    </section>
  );
}

function bannerHref(b: StoreBanner): string | null {
  const { type, value } = b.link;
  if (!value) return null;
  return type === "product" ? `/products/${encodeURIComponent(value)}` : type === "category" ? categoryHref(value) : type === "url" && /^https?:\/\//.test(value) ? value : null;
}

type Slide = { key: string; image: string | null; title: string | null; text: string | null; button: string | null; href: string | null };

const TURN = 7000;

/** The shop's banners as wide slides; without any, one more collection stands here. */
function Slides({ slides }: { slides: Slide[] }) {
  const { t } = useTranslations();
  const ref = useReveal<HTMLElement>();
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);
  const many = slides.length > 1;
  useEffect(() => {
    if (!many || held || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setAt((i) => (i + 1) % slides.length), TURN);
    return () => clearInterval(timer);
  }, [many, held, slides.length]);
  return (
    <section
      ref={ref}
      aria-roledescription="carousel"
      aria-label={slides[0].title ?? undefined}
      className="lv-slides lv-gap"
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocusCapture={() => setHeld(true)}
      onBlurCapture={() => setHeld(false)}
    >
      {slides.map((s, i) => {
        const outside = s.href?.startsWith("http");
        const props = { className: `${s.button ? "lv-btn lv-btn-clear" : "lv-slide-link"} ${focus}`, ...(s.button ? {} : { "aria-label": s.title ?? t("home.viewProduct") }) };
        return (
          <div key={s.key} className="lv-slide" data-on={i === at || undefined} inert={i !== at}>
            <div className="lv-cover">
              <CategoryPhoto src={s.image} className="h-full w-full" />
            </div>
            <div className="lv-over lv-rise">
              {s.title && <h2>{s.title}</h2>}
              {s.text && <p className="line-clamp-2">{s.text}</p>}
              {s.href &&
                (outside ? (
                  <a href={s.href} target="_blank" rel="noopener noreferrer" {...props}>
                    {s.button}
                  </a>
                ) : (
                  <Link href={s.href} {...props}>
                    {s.button}
                  </Link>
                ))}
            </div>
          </div>
        );
      })}
      {many && (
        <div className="lv-dots">
          {slides.map((s, i) => (
            <button key={s.key} type="button" aria-label={t("home.bannerNth").replace("{n}", String(i + 1))} aria-current={i === at} onClick={() => setAt(i)} className={focus} />
          ))}
        </div>
      )}
    </section>
  );
}

/** The columns of a mosaic of `n` tiles: four small ones, then the rest large. */
function mosaic(n: number, i: number): 3 | 4 | 6 | 12 {
  if (n <= 3) return n === 1 ? 12 : n === 2 ? 6 : 4;
  if (n === 5) return i < 3 ? 4 : 6;
  if (n === 4 || i < 4) return 3;
  const rest = n - 4;
  return rest === 1 ? 12 : rest === 2 ? 6 : rest === 3 ? 4 : 3;
}

/** The other collections: the names in the middle of darkened pictures, which clear under a mouse. */
function Mosaic({ categories }: { categories: HomeCategory[] }) {
  const { t } = useTranslations();
  return (
    <section aria-label={t("home.sections")} className="lv-page lv-gap">
      <ul className="lv-mosaic">
        {categories.map((c, i) => (
          <li key={c.id} style={{ "--span": mosaic(categories.length, i) } as React.CSSProperties} data-wide={(categories.length % 2 === 1 && i === categories.length - 1) || undefined}>
            <Link href={categoryHref(c.id)} className={focus}>
              <Seen className="lv-tile-photo lv-reveal">
                <CategoryPhoto src={c.image} className="h-full w-full" />
              </Seen>
              <span>{c.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

const DRAWINGS: Record<string, ReactNode> = {
  pickup: <path d="M14 30 18 14h34l4 16M14 30a7 7 0 0 0 14 0 7 7 0 0 0 14 0 7 7 0 0 0 14 0M18 37v19h34V37M29 56V43h12v13" />,
  delivery: <path d="M10 20h32v28H28M42 29h10l8 10v9h-4M20 48h-6M10 27h12M10 34h8M20 48a4 4 0 1 0 8 0 4 4 0 0 0-8 0M48 48a4 4 0 1 0 8 0 4 4 0 0 0-8 0" />,
  "on-order": <path d="M35 13a22 22 0 1 0 0 44 22 22 0 0 0 0-44M35 22v13l9 6" />,
  phone: <path d="M14 18h42v30H34L23 57v-9h-9zM25 29h20M25 37h13" />,
};

/** Three facts the shop set itself, under line drawings. */
function Facts({ info, orderLead }: { info: IntroProps["info"]; orderLead: string | null }) {
  const { t } = useTranslations();
  const { facts, contacts } = useShopFace(info, orderLead);
  const call = contacts.find((c) => c.key === "phone");
  const list: { key: string; label: string; detail: ReactNode }[] = facts.slice(0, 3).map((f) => ({ key: f.key, label: f.label, detail: f.detail }));
  if (call && list.length < 3) {
    list.push({
      key: "phone",
      label: t("home.call"),
      detail: (
        <a href={call.href} className={`tabular-nums underline-offset-4 hover:underline ${focus}`}>
          {formatPhone(info.contacts?.phone ?? "")}
        </a>
      ),
    });
  }
  if (list.length === 0) return null;
  return (
    <section aria-label={t("home.fulfilmentAria")} className="lv-facts lv-gap">
      <ul className="lv-page">
        {list.map((f) => (
          <li key={f.key}>
            <svg viewBox="0 0 70 70" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              {DRAWINGS[f.key] ?? DRAWINGS.phone}
            </svg>
            <h3>{f.label}</h3>
            {f.detail && <p>{f.detail}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}

const ROW = 5;

function Home({ info, categories, products, sections, total, sharedLead, banners = [] }: HomeProps) {
  const { t } = useTranslations();
  const shelved = sections.length > 0;
  const tiles = new Map(categories.map((c) => [c.id, c.image]));
  const first = shelved ? products.slice(0, ROW) : products;
  const shown = new Set(first.map((p) => p.id));
  // The second row: what is marked down; one such product is not a sale.
  const deals = shelved ? dealsOf(products, sections).filter((p) => !shown.has(p.id)).slice(0, ROW) : [];
  const second = deals.length > 1 ? deals : shelved ? products.slice(ROW, ROW * 2) : [];
  const [promoA, promoB, wide, last] = sections;
  const promos = [promoA, promoB].filter(Boolean);
  // Pictures for the story that no block near it shows.
  const photos = [...new Set(products.map((p) => p.image).filter((u): u is string => Boolean(u)))].slice(-2);
  const slides: Slide[] = banners.length
    ? banners.map((b) => ({ key: b.id, image: b.image, title: b.title, text: b.subtitle, button: b.buttonLabel, href: bannerHref(b) }))
    : last
      ? [{ key: last.id, image: pictureOf(last, tiles.get(last.id) ?? null), title: last.name, text: inside(last), button: t("home.viewProduct"), href: categoryHref(last.id) }]
      : [];
  const rest = categories.slice(FIRST, FIRST + 8);

  return (
    <div className="lv-home">
      {categories.length > 0 && <Collections categories={categories.slice(0, FIRST)} />}
      {products.length > 0 ? (
        <Row id="home-products" title={shelved ? t("home.newArrivals") : t("home.popular")} list={first} all={total > first.length} wrap={!shelved} sharedLead={sharedLead} />
      ) : (
        <div className="lv-page lv-gap">
          <StatePanel icon={<BoxIcon className="h-7 w-7" />} title={t("home.emptyTitle")} body={t("home.emptyBody")} />
        </div>
      )}
      {promos.length > 0 && <Promos info={info} list={promos} tiles={tiles} />}
      {second.length > 0 && (
        <div className="lv-ruled lv-gap">
          <Row id="home-deals" title={deals.length > 1 ? t("home.deals") : t("home.popular")} list={second} all={false} sharedLead={sharedLead} />
        </div>
      )}
      {wide && <Wide section={wide} tile={tiles.get(wide.id) ?? null} video={info?.coverVideo} />}
      {info && <Story info={info} photos={photos} />}
      {slides.length > 0 && <Slides slides={slides} />}
      {rest.length > 0 && <Mosaic categories={rest} />}
      {info && <Facts info={info} orderLead={sharedLead} />}
    </div>
  );
}

export const lavha: SohaParts = { Intro, AfterBar, Home, Card };

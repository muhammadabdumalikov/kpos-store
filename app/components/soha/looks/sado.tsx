"use client";

import Link from "@/app/components/ShopLink";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { isWeighed, usePrice } from "@/hooks/usePrice";
import { useTranslations } from "@/hooks/useTranslations";
import { formatAmount } from "@/lib/format";
import { placeOf } from "@/lib/sample-place";
import { stockOf } from "@/lib/stock";
import { AddControl, CartCount } from "../../AddControl";
import { HomeCard, type HomeCategory, type HomeProduct, type HomeSection } from "../../HomeContent";
import { STORE_HERO_ID } from "../../MobileHeader";
import { CardPhoto, type CardModel } from "../../ProductCard";
import { StatePanel } from "../../StatePanel";
import { TruckIcon } from "../../icons/DeliveryIcons";
import { BoxIcon, ChevronDownIcon, ChevronRightIcon } from "../../icons/ShopIcons";
import { sohaCols } from "../classes";
import { ShopVideo } from "../ShopVideo";
import { CategoryPhoto, CoverImg, categoryHref, focus, useShopFace, type HomeProps, type IntroProps, type SohaParts } from "../parts";
import { useSecondPhoto } from "../motion";
import { JavonBanners } from "./javon-banners";
import { Running, SadoContacts, SadoPhoto } from "./sado-chrome";
import { useSohaLook } from "@/context/StoreThemeContext";

// Sado ("sound"): headphones, speakers, gadgets. The owner asked on 2026-12-29
// for the look and the movement of Shopify's Impact demo ("Sound"): its order
// of sections, sizes, colours, hovers and the way things appear. All of it is
// written here anew and shows the shop's own data only. What the demo has and a
// shop here has no data for (press quotes, a comparison table, a timeline,
// ratings, a newsletter) is left out. The bar, the menu and the
// footer are in sado-chrome.tsx.
// Paint and movement: app/soha/sado.css.

// ── Movement ────────────────────────────────────────────────────────────────

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * What is below the window waits (`data-wait`) and appears once it is scrolled
 * to (`data-seen`); the CSS says how. Set from here and not in the markup, so a
 * page without scripts hides nothing.
 */
function useReveal() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el || calm()) return;
    const seen = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue;
          target.removeAttribute("data-wait");
          target.setAttribute("data-seen", "");
          seen.unobserve(target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    for (const target of el.querySelectorAll("[data-rise]")) {
      if (target.getBoundingClientRect().top < window.innerHeight) continue;
      target.setAttribute("data-wait", "");
      seen.observe(target);
    }
    return () => seen.disconnect();
  }, []);
  return root;
}

/**
 * A title whose lines swing up one after another. Every word turns about the
 * start of its own line, so a line moves as one piece; the words are told their
 * line whenever the width changes.
 */
function Lines({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const place = () => {
      let line = -1;
      let top = Number.NEGATIVE_INFINITY;
      for (const word of el.children as HTMLCollectionOf<HTMLElement>) {
        if (word.offsetTop > top + 4) {
          line += 1;
          top = word.offsetTop;
        }
        word.style.setProperty("--line", String(line));
        word.style.transformOrigin = `${el.offsetLeft - word.offsetLeft}px 100%`;
      }
    };
    const observer = new ResizeObserver(place);
    observer.observe(el);
    return () => observer.disconnect();
  }, [text]);
  return (
    <span ref={ref} className="sado-lines">
      {text.split(/\s+/).map((word, i) => (
        <span key={i}>{word} </span>
      ))}
    </span>
  );
}

// ── Small parts ─────────────────────────────────────────────────────────────

/** The round arrow that a picture shows under the pointer. */
function Arrow({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden className={`sado-arrow ${className}`}>
      <ChevronRightIcon className="h-4 w-4" strokeWidth={2.2} />
    </span>
  );
}

function Title({ id, children, className = "sado-h2" }: { id?: string; children: string; className?: string }) {
  return (
    <h2 id={id} data-rise="lines" className={className}>
      <Lines text={children} />
    </h2>
  );
}

function ViewAll({ href, aria }: { href: string; aria: string }) {
  const { t } = useTranslations();
  return (
    <Link href={href} aria-label={aria} className={`sado-all ${focus}`}>
      <span>{t("home.seeAll")}</span>
      <i aria-hidden>
        <ChevronRightIcon className="h-3.5 w-3.5" strokeWidth={2.4} />
      </i>
    </Link>
  );
}

const productHref = (id: string) => `/products/${id}`;

function usePriceText(p: HomeProduct) {
  const { t } = useTranslations();
  const { parts, partsFrom } = usePrice();
  if (p.price <= 0) return { now: t("product.priceOnRequest"), was: null };
  const { amount, suffix } = p.priceFrom ? partsFrom(p.price) : parts(p.price, p.quantityType);
  return { now: `${amount} ${suffix}`, was: p.oldPrice && p.oldPrice > p.price ? formatAmount(p.oldPrice) : null };
}

// ── The top ─────────────────────────────────────────────────────────────────

/** The strip over the bar is on every page, so the bar brings it (sado-chrome.tsx). */
function Intro() {
  return null;
}

const SLIDE_MS = 6000;

/**
 * In the owner's preview of an empty shop (lib/theme-samples) the last six
 * sample goods are the ones photographed for the slides, the feature and the
 * mosaic: they lead here, while the catalogue opens with the packshots.
 */
const STAGED = 6;
const staged = (info: HomeProps["info"], list: HomeProduct[]) => (info?.samples?.empty && list.length > STAGED ? [...list.slice(-STAGED), ...list.slice(0, -STAGED)] : list);

type Slide = { key: string; kind: "cover" | "plain" | "product"; small: string | null; line: string; href: string; action: string; product?: HomeProduct };

/**
 * The first screen: up to three slides in one rounded frame on a ground that
 * takes each slide's colours. The shop's cover with its line, then two of its
 * goods. They change by themselves every six seconds, not under the pointer, not
 * while something in them has the focus and never with reduced motion.
 */
function AfterBar({ info, products = [] }: IntroProps) {
  const { t } = useTranslations();
  const face = useShopFace(info);
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);
  // A product photographed wide, in its surroundings, fills the frame like the cover; a packshot stands on the ground.
  const [wide, setWide] = useState<Record<string, boolean>>({});

  const slides: Slide[] = [
    { key: "shop", kind: face.cover.url ? "cover" : "plain", small: face.tagline ? face.name : null, line: face.tagline ?? face.name, href: "/catalog", action: t("nav.catalog") },
    ...staged(info, showable(products))
      .slice(0, 2)
      .map((p) => ({ key: p.id, kind: "product" as const, small: null, line: p.name, href: productHref(p.id), action: t("home.viewProduct"), product: p })),
  ];
  const measure = (key: string, el: HTMLImageElement | null) => {
    if (el?.complete && el.naturalWidth > el.naturalHeight * 1.5) setWide((was) => (was[key] ? was : { ...was, [key]: true }));
  };
  const many = slides.length > 1;
  const now = Math.min(at, slides.length - 1);

  useEffect(() => {
    if (!many || held || calm()) return;
    const timer = setInterval(() => {
      if (!document.hidden) setAt((now + 1) % slides.length);
    }, SLIDE_MS);
    return () => clearInterval(timer);
  }, [many, held, now, slides.length]);

  return (
    <section
      id={STORE_HERO_ID}
      className="hero sado-hero sado-bleed"
      data-held={held || undefined}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocusCapture={(e) => e.target.matches(":focus-visible") && setHeld(true)}
      onBlurCapture={() => setHeld(false)}
    >
      {slides.map((s, i) => (
        <span key={s.key} aria-hidden className="sado-ground" data-tone={i} data-on={i === now || undefined} />
      ))}
      <div className="sado-slides">
        {slides.map((s, i) => (
          <div key={s.key} className="sado-slide" data-kind={wide[s.key] ? "cover" : s.kind} data-on={i === now || undefined} inert={i !== now}>
            {s.kind === "cover" && <CoverImg cover={face.cover} alt="" fetchPriority="high" className="sado-slide-img" />}
            {s.product && (
              <span className="sado-slide-pack">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.product.image ?? undefined} alt="" decoding="async" ref={(el) => measure(s.key, el)} onLoad={(e) => measure(s.key, e.currentTarget)} className="sado-slide-img" />
              </span>
            )}
            <div className="sado-slide-words">
              {s.small && <p className="sado-sub">{s.small}</p>}
              <p className="sado-h1" data-size={s.line.length <= 40 ? "l" : s.line.length <= 80 ? "m" : "s"}>
                <Lines text={s.line} />
              </p>
              <Link href={s.href} aria-label={s.product ? `${s.action}: ${s.line}` : undefined} className={`sado-btn sado-btn--light ${focus}`}>
                {s.action}
              </Link>
            </div>
          </div>
        ))}
        {many && (
          <div className="sado-nums">
            {slides.map((s, i) => (
              <button key={s.key} type="button" onClick={() => setAt(i)} aria-label={`${i + 1}: ${s.line}`} aria-current={i === now || undefined} className={focus}>
                <svg viewBox="0 0 32 32" aria-hidden>
                  <circle cx="16" cy="16" r="14.9" />
                  {i === now && <circle key={`${now}-${held}`} cx="16" cy="16" r="14.9" pathLength={100} className="sado-ring" />}
                </svg>
                {i + 1}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

// ── The card ────────────────────────────────────────────────────────────────

/** Small capsules in the tile's corner: black, violet for "new", red for a markdown. */
function tagged(card: CardModel): CardModel {
  if (!card.pill) return card;
  return { ...card, pill: { ...card.pill, className: `sado-tag sado-tag--${card.pill.kind}` } };
}

/**
 * One white card: the packshot from edge to edge, the name in bold and the price
 * under it. The black "+ Qo'shish" rises under the pointer; where there is no
 * pointer a round "+" is always there. A product with choices goes to its page.
 */
function Card({ card: model }: { card: CardModel }) {
  const { t } = useTranslations();
  const card = tagged(model);
  const buys = !card.hasOptions && !card.soldOut && card.price > 0;
  const second = useSecondPhoto(card.id);
  return (
    <article className="sado-card" data-second={second.photo ? "" : undefined} onPointerEnter={second.onPointerEnter}>
      <Link href={productHref(card.id)} aria-label={card.spoken} className={`sado-card-link ${focus}`}>
        <span className="sado-card-pic">
          <CardPhoto card={card} tile="sado-card-photo" />
          {second.photo && !card.soldOut && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={second.photo} alt="" decoding="async" className="sado-card-second" />
          )}
        </span>
        <span className="sado-card-words">
          <h3 className="line-clamp-2 break-words">{card.name}</h3>
          <span className="sado-price">
            <span className="whitespace-nowrap" data-sale={card.was ? "" : undefined}>
              {card.amount} {card.suffix}
            </span>
            {card.was && <s className="whitespace-nowrap">{formatAmount(card.was)}</s>}
          </span>
          {card.optionValues.length > 0 && <span className="sado-card-values truncate">{card.optionValues.slice(0, 4).join(" · ")}</span>}
          {card.orderLabel && <span className="sado-card-values truncate">{card.orderLabel}</span>}
        </span>
      </Link>
      <div className="sado-quick">
        {card.hasOptions ? (
          <>
            <CartCount id={card.id} unit={card.unit} />
            <span aria-hidden className="sado-quick-see">
              {t("home.viewProduct")}
            </span>
          </>
        ) : (
          buys && <AddControl id={card.id} name={card.name} price={card.price} max={card.max} soldOut={card.soldOut} unit={card.unit} />
        )}
      </div>
    </article>
  );
}

// ── The page ────────────────────────────────────────────────────────────────

/** In stock and with a photo; what the shop marked popular first. */
function showable(products: HomeProduct[]): HomeProduct[] {
  const ok = products.filter((p) => p.image && !stockOf(p.quantity, p.preorder).soldOut);
  return [...ok.filter((p) => p.popular), ...ok.filter((p) => !p.popular)];
}

function unique(products: HomeProduct[]): HomeProduct[] {
  const seen = new Set<string>();
  return products.filter((p) => !seen.has(p.id) && Boolean(seen.add(p.id)));
}

/** The departments as white squares, the name in the corner. */
function Tiles({ categories }: { categories: HomeCategory[] }) {
  const { t } = useTranslations();
  return (
    <section aria-labelledby="home-categories" className="sado-sec">
      <h2 id="home-categories" className="sr-only">
        {t("home.categories")}
      </h2>
      <ul className="sado-tiles sado-swipe no-scrollbar">
        {categories.map((c) => (
          <li key={c.id}>
            <Link href={categoryHref(c.id)} className={`sado-tile ${focus}`}>
              <SadoPhoto src={c.image} />
              <span className="sado-tile-name">
                <span className="line-clamp-2 break-words">{c.name}</span>
                <Arrow />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Three departments as tall pictures with the name on them. */
function Posters({ items }: { items: { id: string; name: string; image: string | null }[] }) {
  return (
    <section aria-hidden={items.length === 0 || undefined} className="sado-sec sado-sec--tight">
      <ul className="sado-posters sado-swipe no-scrollbar">
        {items.map((c, i) => (
          <li key={c.id} data-rise="poster" style={{ "--i": i } as CSSProperties}>
            <Link href={categoryHref(c.id)} className={`sado-poster ${focus}`} data-tone={i}>
              <SadoPhoto src={c.image} />
              <span className="sado-poster-words">
                <Arrow className="sado-arrow--up" />
                <span className="sado-h3 line-clamp-3 break-words">{c.name}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A row of cards to swipe; round arrows come out at its ends under the pointer. */
function Shelf({ products, sharedLead, label }: { products: HomeProduct[]; sharedLead: string | null; label: string }) {
  const { t } = useTranslations();
  const ref = useRef<HTMLUListElement>(null);
  const [ends, setEnds] = useState({ start: true, end: true });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const look = () => setEnds({ start: el.scrollLeft < 4, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 4 });
    const observer = new ResizeObserver(look);
    observer.observe(el);
    el.addEventListener("scroll", look, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", look);
    };
  }, [products.length]);
  const move = (way: 1 | -1) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: way * (el.clientWidth - 96), behavior: calm() ? "auto" : "smooth" });
  };
  return (
    <div className="sado-shelf">
      <ul ref={ref} aria-label={label} className="sado-goods sado-swipe no-scrollbar">
        {products.map((p, i) => (
          <li key={p.id} data-rise="card" style={{ "--i": Math.min(i, 5) } as CSSProperties}>
            <HomeCard product={p} sharedLead={sharedLead} />
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => move(-1)} disabled={ends.start} aria-label={t("home.bannerPrev")} className="sado-turn sado-turn--back">
        <ChevronRightIcon className="h-4 w-4" strokeWidth={2.2} />
      </button>
      <button type="button" onClick={() => move(1)} disabled={ends.end} aria-label={t("home.bannerNext")} className="sado-turn">
        <ChevronRightIcon className="h-4 w-4" strokeWidth={2.2} />
      </button>
    </div>
  );
}

/** The width of a line in Barlow's bold, in ems, so one line can fill the room. */
const ems = (text: string) => ({ "--ems": Math.max(2, [...text].reduce((sum, ch) => sum + (/[MWmwШЩЖшщж]/.test(ch) ? 0.86 : /[iljtfI'ʼʻ., ]/.test(ch) ? 0.32 : 0.6), 0)) }) as CSSProperties;

/** A name that still reads large in one line; of a longer one its first word. */
const short = (name: string) => (name.length > 18 ? name.split(/[\s,]+/)[0] : name);

/** One product: its department in fading letters, the name, the price, the button and the photo at large. */
function Feature({ product: p, word }: { product: HomeProduct; word: string }) {
  const { t } = useTranslations();
  const price = usePriceText(p);
  return (
    <section aria-labelledby="home-feature" className="sado-sec sado-feature">
      <div className="sado-room">
        <p data-rise="up" className="sado-giant" style={ems(word)}>
          {word}
        </p>
      </div>
      <h2 id="home-feature" className="sado-h3 break-words">
        {p.name}
      </h2>
      <p className="sado-feature-price">
        {price.now} {price.was && <s>{price.was}</s>}
      </p>
      <Link href={productHref(p.id)} aria-label={`${t("home.viewProduct")}: ${p.name}`} className={`sado-btn ${focus}`}>
        {t("home.viewProduct")}
      </Link>
      <Link href={productHref(p.id)} tabIndex={-1} aria-hidden data-rise="fade" className="sado-feature-photo">
        <SadoPhoto src={p.image ?? null} fit="contain" className="h-full w-full" />
      </Link>
    </section>
  );
}

/** The shop's silent clip as a tile, over the cover it stands in for: it is the shop's own, so it leads to the catalogue and not to one product. */
function Clip({ info }: { info: NonNullable<HomeProps["info"]> }) {
  const { t } = useTranslations();
  const line = info.tagline?.trim() || info.name;
  return (
    <div className="sado-poster sado-clip" data-tone={0}>
      <i hidden data-scene />
      <SadoPhoto src={placeOf(info, "clip", info.cover)} className="h-full w-full" />
      <ShopVideo src={info.coverVideo} toggleClassName="top-3 right-3" />
      <Link href="/catalog" className={`sado-clip-link ${focus} focus-visible:ring-inset`}>
        <span className="sado-poster-words">
          <span className="sado-h3 line-clamp-2 break-words">{line || t("nav.catalog")}</span>
        </span>
      </Link>
    </div>
  );
}

/** Four tiles as a mosaic: one large, two small, one wide. All goods, or the shop's clip at large and three goods. */
function Mosaic({ products, info }: { products: HomeProduct[]; info: HomeProps["info"] }) {
  const clip = products.length === 3 ? 1 : 0;
  return (
    <section className="sado-sec">
      <ul className="sado-mosaic">
        {clip === 1 && info && (
          <li data-rise="tile" style={{ "--i": 0 } as CSSProperties}>
            <Clip info={info} />
          </li>
        )}
        {products.map((p, i) => (
          <li key={p.id} data-rise="tile" style={{ "--i": i + clip } as CSSProperties}>
            <Link href={productHref(p.id)} className={`sado-poster ${focus}`} data-tone={i + clip}>
              <SadoPhoto src={p.image ?? null} />
              <span className="sado-poster-words">
                <span className={(i + clip) % 3 === 0 ? "sado-h3 line-clamp-2 break-words" : "sado-h4 line-clamp-2 break-words"}>{p.name}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The olive ground: one product, and how much two departments hold in large figures. */
function Band({ product: p, figures }: { product: HomeProduct | null; figures: { id: string; name: string; count: number }[] }) {
  const { t } = useTranslations();
  return (
    <section className="sado-sec sado-band sado-bleed">
      {p && (
        <div className="sado-band-top">
          <div className="sado-band-words">
            <Title className="sado-h2 break-words">{p.name}</Title>
            {(p.optionValues?.length ?? 0) > 0 && <p>{p.optionValues!.slice(0, 5).join(", ")}</p>}
            <Link href={productHref(p.id)} aria-label={`${t("home.viewProduct")}: ${p.name}`} className={`sado-btn sado-btn--light ${focus}`}>
              {t("home.viewProduct")}
            </Link>
          </div>
          <Link href={productHref(p.id)} tabIndex={-1} aria-hidden className="sado-band-photo">
            <SadoPhoto src={p.image ?? null} fit="contain" className="h-full w-full" />
          </Link>
        </div>
      )}
      {figures.length > 0 && (
        <ul className="sado-figures">
          {figures.map((f) => (
            <li key={f.id}>
              <Link href={categoryHref(f.id)} className={focus}>
                <span data-rise="up" className="sado-figure" aria-hidden>
                  {f.count}
                </span>
                <span className="sado-h4 break-words">{f.name}</span>
                <span className="sr-only">{t("catalog.count").replace("{count}", String(f.count))}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** The product to buy right here: a white plate, the photo on the left, the choice and the buttons on the right. */
function Buy({ product: p, category, delivery }: { product: HomeProduct; category: HomeCategory | null; delivery: string | null }) {
  const { t } = useTranslations();
  const price = usePriceText(p);
  const { max, soldOut } = stockOf(p.quantity, p.preorder);
  const adds = !p.hasOptions && p.price > 0;
  return (
    <section aria-labelledby="home-buy" className="sado-sec sado-plate sado-buy">
      <Link href={productHref(p.id)} tabIndex={-1} aria-hidden className="sado-buy-photo">
        <SadoPhoto src={p.image ?? null} fit="contain" className="h-full w-full" />
      </Link>
      <div className="min-w-0">
        {category && (
          <Link href={categoryHref(category.id)} className={`sado-quiet ${focus}`}>
            {category.name}
          </Link>
        )}
        <h2 id="home-buy" className="sado-h2 break-words">
          {p.name}
        </h2>
        <p className="sado-buy-price">
          {price.now} {price.was && <s>{price.was}</s>}
        </p>
        {(p.optionValues?.length ?? 0) > 0 && (
          <ul className="sado-values">
            {p.optionValues!.slice(0, 8).map((v) => (
              <li key={v} className="truncate">
                {v}
              </li>
            ))}
          </ul>
        )}
        <div className="sado-buy-row">
          {adds && (
            <div className="sado-buy-add">
              <AddControl id={p.id} name={p.name} price={p.price} max={max} soldOut={soldOut} unit={isWeighed(p.quantityType) ? t("common.unitKg") : null} size="lg" tone="primary" />
            </div>
          )}
          <Link href={productHref(p.id)} aria-label={`${t("home.viewProduct")}: ${p.name}`} className={`sado-btn ${focus}`}>
            {t("home.viewProduct")}
          </Link>
        </div>
        {delivery && (
          <p className="sado-ship">
            <TruckIcon className="h-5 w-5 shrink-0" />
            {delivery}
          </p>
        )}
      </div>
    </section>
  );
}

/** Every department's goods behind its name: the names are the titles, one row under them. */
function Departments({ sections, sharedLead }: { sections: HomeSection[]; sharedLead: string | null }) {
  const { t } = useTranslations();
  const [open, setOpen] = useState(0);
  const now = sections[Math.min(open, sections.length - 1)];
  return (
    <section aria-label={t("home.sections")} className="sado-sec">
      <div className="sado-head">
        <div role="group" aria-label={t("home.sections")} className="sado-tabs no-scrollbar">
          {sections.map((s, i) => (
            <button key={s.id} type="button" aria-pressed={s.id === now.id} onClick={() => setOpen(i)} className={focus}>
              {s.name}
            </button>
          ))}
        </div>
        <ViewAll href={categoryHref(now.id)} aria={`${t("home.seeAll")}: ${now.name}`} />
      </div>
      <Shelf key={now.id} products={now.products} sharedLead={sharedLead} label={now.name} />
    </section>
  );
}

/** Two photos leaning on each other beside the shop's own words. */
function About({ info, photos }: { info: HomeProps["info"]; photos: string[] }) {
  const { t } = useTranslations();
  const face = useShopFace(info);
  if (!face.name || photos.length < 2) return null;
  return (
    <section className="sado-sec sado-about">
      <div className="sado-lean" aria-hidden>
        {photos.slice(0, 2).map((src) => (
          <span key={src} data-rise="lean">
            <CategoryPhoto src={src} className="h-full w-full" />
          </span>
        ))}
      </div>
      <div className="min-w-0">
        <p className="sado-sub">{t("home.about")}</p>
        <Title className="sado-h1 break-words">{face.name}</Title>
        {face.tagline && <p className="sado-about-text break-words">{face.tagline}</p>}
      </div>
    </section>
  );
}

/** How an order reaches the shopper, line by line behind arrows; then where to reach the shop. */
function Help({ info, orderLead }: { info: HomeProps["info"]; orderLead: string | null }) {
  const { t } = useTranslations();
  const face = useShopFace(info, orderLead);
  const chat = face.contacts.find((c) => c.key === "telegram") ?? null;
  if (face.facts.length === 0 && face.contacts.length === 0) return null;
  return (
    <>
      {face.facts.length > 0 && (
        <section aria-labelledby="home-about" className="sado-sec sado-plate sado-help">
          <div className="min-w-0">
            <h2 id="home-about" className="sado-h2 break-words">
              {t("home.fulfilmentAria")}
            </h2>
            {chat && (
              <a href={chat.href} target="_blank" rel="noopener noreferrer" className={`sado-btn sado-help-btn ${focus}`}>
                {t("product.askSeller")}
              </a>
            )}
          </div>
          <div className="sado-answers">
            {face.facts.map((f, i) =>
              f.detail ? (
                <details key={f.key} open={i === 0}>
                  <summary className={focus}>
                    {f.label}
                    <i aria-hidden>
                      <ChevronDownIcon className="h-3.5 w-3.5" strokeWidth={2.4} />
                    </i>
                  </summary>
                  <p className="break-words">{f.detail}</p>
                </details>
              ) : (
                <p key={f.key} className="sado-answer-plain">
                  {f.label}
                </p>
              ),
            )}
          </div>
        </section>
      )}
      <SadoContacts info={info} />
    </>
  );
}

function Home({ info, categories, products, sections, total, sharedLead, counts, banners = [] }: HomeProps) {
  const { t } = useTranslations();
  const look = useSohaLook();
  const root = useReveal();
  const { delivery } = useShopFace(info);
  if (!look) return null;

  const shelved = sections.length > 0;
  const categoryOf = (p: HomeProduct) => categories.find((c) => c.id === p.categoryId) ?? null;

  // Each block lifts goods no block above it has shown: the first screen takes
  // the first two (AfterBar picks them from the same list), then the feature,
  // the mosaic, the olive band and the plate. A shop whose range fits the grid
  // lifts one more and shows the rest once.
  const pool = staged(info, showable(unique([...products, ...sections.flatMap((s) => s.products)]))).slice(2);
  const rowIds = new Set(products.map((p) => p.id));
  const fresh = [...pool.filter((p) => !rowIds.has(p.id)), ...pool.filter((p) => rowIds.has(p.id))];
  const feature = fresh[0] ?? null;
  const mosaic = shelved && fresh.length >= 6 ? fresh.slice(1, info?.coverVideo ? 4 : 5) : [];
  const rest = fresh.slice(1 + mosaic.length);
  const lifted = shelved ? (rest[0] ?? null) : null;
  const buy = shelved ? (rest[1] ?? null) : null;
  // The sample shop comes as one list: its row shows what no block above or below does.
  const row = info?.samples?.empty ? rest.slice(2, 12) : products;

  // A tall picture shows another of the department's goods than its square does.
  const posters = categories.slice(0, 3).map((c, i) => {
    const own = sections.find((s) => s.id === c.id)?.products.find((p) => p.image && p.image !== c.image);
    return { id: c.id, name: c.name, image: placeOf(info, `poster-${i + 1}`, own?.image ?? c.image) };
  });
  const figures = categories
    .filter((c) => (counts[c.id] ?? 0) > 0)
    .slice(0, 2)
    .map((c) => ({ id: c.id, name: c.name, count: counts[c.id] }));
  const words = categories.slice(0, 8).map((c) => c.name);
  const aboutPhotos = [...new Set(sections.flatMap((s) => s.products.slice(-1)).map((p) => p.image).filter((x): x is string => Boolean(x)))];

  return (
    <div ref={root} className="sado-home">
      {categories.length > 0 && <Tiles categories={categories} />}

      {words.length > 1 && (
        <div aria-hidden className="sado-words sado-bleed">
          <Running chars={words.join("   ").length + 4} perChar={64} speed={155} className="sado-words-run">
            <span className="sado-words-text">{words.join(" — ")} —&nbsp;</span>
          </Running>
        </div>
      )}

      {shelved && posters.length === 3 && <Posters items={posters} />}

      {products.length > 0 ? (
        <section aria-labelledby="home-products" className="sado-sec">
          <div className="sado-head">
            <Title id="home-products">{shelved ? t("home.newArrivals") : t("home.popular")}</Title>
            {total > products.length && <ViewAll href="/catalog" aria={t("home.allProducts")} />}
          </div>
          {shelved ? (
            <Shelf products={row} sharedLead={sharedLead} label={t("home.newArrivals")} />
          ) : (
            <ul className={`sado-grid ${sohaCols(look)}`}>
              {products.map((p, i) => (
                <li key={p.id} data-rise="card" className="min-w-0" style={{ "--i": i % 4 } as CSSProperties}>
                  <HomeCard product={p} sharedLead={sharedLead} />
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        <StatePanel className="mt-12" icon={<BoxIcon className="h-7 w-7" />} title={t("home.emptyTitle")} body={t("home.emptyBody")} />
      )}

      {feature && <Feature product={feature} word={short(categoryOf(feature)?.name ?? info?.name ?? feature.name)} />}
      <JavonBanners banners={banners} />
      {mosaic.length > 0 && <Mosaic products={mosaic} info={info} />}
      {(lifted || figures.length > 1) && <Band product={lifted} figures={figures.length > 1 ? figures : []} />}
      {shelved && <About info={info} photos={aboutPhotos} />}
      {buy && <Buy product={buy} category={categoryOf(buy)} delivery={delivery} />}
      {shelved && <Departments sections={sections} sharedLead={sharedLead} />}
      <Help info={info} orderLead={sharedLead} />
    </div>
  );
}

export const sado: SohaParts = { Intro, AfterBar, Home, Card };

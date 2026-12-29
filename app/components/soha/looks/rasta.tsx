"use client";

/* eslint-disable @next/next/no-img-element -- shop photos come from whatever host the shop's storage uses */

import Link from "@/app/components/ShopLink";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { usePrice } from "@/hooks/usePrice";
import { useTranslations } from "@/hooks/useTranslations";
import { formatAmount } from "@/lib/format";
import { usePhotoPlace, usePhotoTone } from "@/lib/photo-ground";
import { discountLabel, discountPercent } from "@/lib/product-badges";
import { AddControl, CartCount } from "../../AddControl";
import { HomeCard, type HomeCategory, type HomeProduct, type HomeSection } from "../../HomeContent";
import { STORE_HERO_ID } from "../../MobileHeader";
import { CardPhoto, type CardModel } from "../../ProductCard";
import { SearchInput } from "../../SearchInput";
import { StatePanel } from "../../StatePanel";
import { BoxIcon, PlusIcon } from "../../icons/ShopIcons";
import { CoverImg, DEALS_HREF, SohaAbout, categoryHref, dealsOf, focus, useShopFace, type HomeProps, type IntroProps, type SohaParts } from "../parts";
import { JavonBanners } from "./javon-banners";

// Rasta ("a row of stalls"): clothes, shoes and bags, a fashion shop's full
// range. The direction is Ganni's own shop (the owner's pick of 2026-12-29),
// drawn anew. A cream page under a white bar with the search in it; the cover
// from edge to edge with the shop's name in huge letters on it; then rows of
// four products with pairs of half-screen pictures between them, the rest of
// the categories, and the marked-down goods beside a red block with the
// percent. A black square "+" on every photo, and the product's second photo
// under the pointer. Inter Tight throughout. The bar, the menu and the footer
// are Javon's frame, drawn as a shop's bar (lib/soha-looks `shopBar`).
//
// The pictures are the shop's own: its cover, its categories, its products. A
// shop with no cover opens on three of its products side by side.
// Paint: app/soha/rasta.css.

/** Cards in a row on a wide screen; the stylesheet hides the rest of a phone's longer, swiped row. */
const ROW = 4;

/** Above the page on a phone: the search as a field. The bar has it on a wide screen. */
function Intro() {
  return (
    <div className="rasta-find">
      <SearchInput />
    </div>
  );
}

function Go({ children }: { children: ReactNode }) {
  return (
    <span className="rasta-go">
      {children}
      <svg viewBox="0 0 22 10" fill="none" stroke="currentColor" strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M0 5h21M17 1l4 4-4 4" />
      </svg>
    </span>
  );
}

/** About how wide these letters are set as tight as the big name, in ems: a little over, never under. */
function emsOf(text: string): number {
  let ems = 0;
  for (const c of text) {
    if (/[\s.,'’ʻʼ·|!:ilIj]/.test(c)) ems += 0.24;
    else if (/[MWmwШЩЖЮФЫшщжюфмы]/.test(c)) ems += 0.84;
    else if (c !== c.toLowerCase()) ems += 0.66;
    else ems += 0.54;
  }
  return ems;
}

/** The width the big name must fit in, in ems: its narrowest setting on two lines at most. */
function nameWidth(name: string): number {
  const words = name.trim().split(/\s+/);
  const whole = emsOf(name);
  // Every way to break it once, and not at all where one word is all there is.
  const breaks = words.slice(1).map((_, i) => Math.max(emsOf(words.slice(0, i + 1).join(" ")), emsOf(words.slice(i + 1).join(" "))));
  return Math.max(1, Math.min(whole, ...breaks));
}

const NAME_AT = { phone: "base", wide: "corner" } as const;
const NAME_AT_TRIO = { phone: "base", wide: "first" } as const;
const LINE_AT = { phone: "foot", wide: "foot" } as const;

/** How much of a flat-ground photo its place may cut: more, and it would take the product too. */
const CUT = 0.2;

/**
 * A photo that fills its place. One on a flat ground that would lose more than
 * its ground there (a square packshot in an upright place) stands whole on the
 * theme's tile instead.
 */
function Filled({ src, lazy = true }: { src: string; lazy?: boolean }) {
  const ref = useRef<HTMLImageElement>(null);
  const flat = usePhotoPlace(src) === false;
  const [whole, setWhole] = useState(false);
  useEffect(() => {
    const img = ref.current;
    if (!flat || !img) return;
    const look = () => {
      const place = img.clientWidth / img.clientHeight;
      const photo = img.naturalWidth / img.naturalHeight;
      if (place > 0 && photo > 0) setWhole(1 - Math.min(place / photo, photo / place) > CUT);
    };
    look();
    img.addEventListener("load", look);
    window.addEventListener("resize", look);
    return () => {
      img.removeEventListener("load", look);
      window.removeEventListener("resize", look);
    };
  }, [flat, src]);
  return <img ref={ref} src={src} alt="" loading={lazy ? "lazy" : "eager"} decoding="async" draggable={false} data-packshot={whole || undefined} />;
}

/**
 * The first screen: the cover, or three products side by side, with the
 * shop's name on it. The bar's h1 names the shop, so the large one is not read
 * out. A cover with words of its own is shown under this block, whole: the
 * name then stands alone, and so it does for a shop with too few photos.
 */
function AfterBar({ info, products = [] }: IntroProps) {
  const { t } = useTranslations();
  const face = useShopFace(info);
  const { url, phone } = face.cover;
  const three = url || info.coverWhole ? [] : products.flatMap((p) => (p.image ? [p.image] : [])).slice(0, 3);
  const trio = three.length === 3;
  const name = usePhotoTone(url ? { phone: phone ?? url, wide: url } : { phone: trio ? three[0] : null, wide: trio ? three[0] : null }, trio ? NAME_AT_TRIO : NAME_AT);
  const line = usePhotoTone(url ? { phone: phone ?? url, wide: url } : { phone: null, wide: trio ? three[1] : null }, LINE_AT);
  return (
    <Link
      id={STORE_HERO_ID}
      href="/catalog"
      className={`hero rasta-hero rasta-bleed ${focus}`}
      data-kind={url ? "cover" : trio ? "trio" : "plain"}
      data-tone={url || trio ? (name ?? undefined) : "ink"}
      data-line={line ?? undefined}
    >
      <span className="rasta-stage">
        {url && <CoverImg cover={face.cover} alt="" fetchPriority="high" />}
        {trio && three.map((src, i) => <Filled key={src} src={src} lazy={i > 0} />)}
        <span aria-hidden className="rasta-name" style={{ "--ems": nameWidth(face.name).toFixed(2) } as CSSProperties}>
          {face.name}
        </span>
      </span>
      <span className="rasta-line">
        {face.tagline && <strong>{face.tagline}</strong>}
        <Go>{t("home.heroCta")}</Go>
      </span>
    </Link>
  );
}

type Big = { id: string; href: string; image: string; title: string; go: string };

/** Two half-screen pictures, the words low on them; under both where one is too pale to carry words. */
function Pair({ items, label }: { items: Big[]; label: string }) {
  const [a, b] = items;
  const left = usePhotoTone({ phone: a.image, wide: a.image }, SHADE);
  const right = usePhotoTone({ phone: b.image, wide: b.image }, SHADE);
  const words = left === null || right === null ? undefined : left === "white" && right === "white" ? "on" : "under";
  return (
    <section aria-label={label} className="rasta-pair" data-words={words}>
      {items.map((x) => (
        <Link key={x.id} href={x.href} className={`rasta-big ${focus}`}>
          <span className="rasta-big-photo">
            <Filled src={x.image} />
          </span>
          <span className="rasta-big-words">
            <strong className="line-clamp-2 break-words">{x.title}</strong>
            <Go>{x.go}</Go>
          </span>
        </Link>
      ))}
    </section>
  );
}
const SHADE = { phone: "shade", wide: "shade" } as const;

/** The one label a card may carry: plain words on the photo, the markdown on red. */
function tagged(card: CardModel): CardModel {
  if (!card.pill) return card;
  return { ...card, pill: { ...card.pill, className: `rasta-tag${card.pill.kind === "sale" ? " rasta-tag--sale" : ""}` } };
}

/**
 * The card: the photo with a black square "+" in its corner, the name, the
 * price and what it comes in. The "+" adds a product with no choices; one with
 * sizes opens its page, where they are chosen. The second photo is fetched
 * only once a mouse is over the card.
 */
function Card({ card: model }: { card: CardModel }) {
  const card = tagged(model);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  const second = card.soldOut ? null : card.image2;
  return (
    <article className="rasta-card" data-sold={card.soldOut || undefined} onPointerEnter={(e) => e.pointerType === "mouse" && setNear(true)}>
      <Link href={`/products/${card.id}`} aria-label={card.spoken} className={`rasta-card-body group ${focus}`}>
        <div className="rasta-shot">
          <CardPhoto card={card} tile="rasta-photo" />
          {near && second && (
            <span className="rasta-second" data-ready={ready || undefined}>
              <img src={second} alt="" decoding="async" draggable={false} onLoad={() => setReady(true)} />
            </span>
          )}
        </div>
        <h3 className="line-clamp-2 break-words">{card.name}</h3>
        <p className="rasta-price">
          <span className="whitespace-nowrap">
            {card.amount} {card.suffix}
          </span>
          {card.was && <s className="whitespace-nowrap">{formatAmount(card.was)}</s>}
        </p>
        {card.optionValues.length > 1 && <p className="rasta-note truncate">{card.optionValues.join(", ")}</p>}
        {card.orderLabel && <p className="rasta-note truncate">{card.orderLabel}</p>}
      </Link>
      {/* Laid over the photo; only the control itself takes taps. */}
      <div className="rasta-add aspect-card">
        {card.hasOptions ? (
          <>
            <CartCount id={card.id} unit={card.unit} />
            {!card.soldOut && (
              // The photo under it is the same link and is the one read out.
              <Link href={`/products/${card.id}`} tabIndex={-1} aria-hidden className="add-corner">
                <PlusIcon className="h-5 w-5" strokeWidth={1.5} />
              </Link>
            )}
          </>
        ) : (
          <AddControl id={card.id} name={card.name} price={card.price} max={card.max} soldOut={card.soldOut} unit={card.unit} shape="corner" />
        )}
      </div>
    </article>
  );
}

function Head({ id, title, all }: { id: string; title: string; all?: { href: string; aria: string } | null }) {
  const { t } = useTranslations();
  return (
    <div className="rasta-head">
      <h2 id={id} className="min-w-0 break-words">
        {title}
      </h2>
      {all && (
        <Link href={all.href} aria-label={all.aria} className={focus}>
          {t("home.seeAll")}
        </Link>
      )}
    </div>
  );
}

/** One row of cards: four across on a wide screen, swiped on a phone. */
function Row({ products, sharedLead }: { products: HomeProduct[]; sharedLead: string | null }) {
  return (
    <ul className="rasta-row no-scrollbar" data-n={Math.min(products.length, ROW)}>
      {products.map((p) => (
        <li key={p.id} className="min-w-0">
          <HomeCard product={p} sharedLead={sharedLead} />
        </li>
      ))}
    </ul>
  );
}

/** A small shop's whole range in rows of four that leave no hole: the last ones hold three and two. */
function rowsOf<T>(list: T[]): T[][] {
  const rows: T[][] = [];
  let at = 0;
  while (at < list.length) {
    const left = list.length - at;
    const n = left === 5 ? 3 : Math.min(left, ROW);
    rows.push(list.slice(at, at + n));
    at += n;
  }
  return rows;
}

/** The marked-down goods: a red block with the largest percent, the way to all of them, two beside it; the phone's row holds more. */
function Deals({ deals, total, sharedLead }: { deals: HomeProduct[]; total: number; sharedLead: string | null }) {
  const { t } = useTranslations();
  const percents = deals.map((p) => discountPercent(p.price, p.oldPrice) ?? 0);
  const most = Math.max(...percents);
  // "up to −40%" where they differ; the words around the number are small.
  const [before, after] = percents.every((p) => p === most) ? ["", ""] : t("home.dealsUpTo").split("{p}");
  return (
    <section aria-labelledby="home-deals" className="rasta-sale">
      <Link href={DEALS_HREF} className={`rasta-sale-block ${focus}`}>
        <h2 id="home-deals">{t("home.deals")}</h2>
        <span className="rasta-sale-most">
          {before.trim() && <small>{before.trim()}</small>}
          <b>{discountLabel(most)}</b>
          {after?.trim() && <small>{after.trim()}</small>}
        </span>
        <Go>{t("catalog.count").replace("{count}", formatAmount(total))}</Go>
      </Link>
      <Row products={deals} sharedLead={sharedLead} />
    </section>
  );
}

/** Photos already on the page, so that a picture taken from a product is not shown twice. */
function picker(used: Iterable<string | undefined>) {
  const seen = new Set(used);
  return (own: string | null, products: HomeProduct[]): string | null => {
    const src = [own, ...products.map((p) => p.image)].find((s) => s && !seen.has(s)) ?? own;
    if (src) seen.add(src);
    return src;
  };
}

function Home({ info, categories, products, sections, total, sharedLead, counts, deals: marked = null, banners = [] }: HomeProps) {
  const { t } = useTranslations();
  const { format, partsFrom } = usePrice();
  const shelved = sections.length > 0;
  const goodsOf = (id: string): HomeProduct[] => [...(sections.find((s) => s.id === id)?.products ?? []), ...products.filter((p) => p.categoryId === id)];

  const pictured = categories.filter((c) => c.image);
  const lead = pictured.length >= 2 ? pictured.slice(0, 2) : [];
  const isLead = (id: string) => lead.some((c) => c.id === id);
  // The two leading categories have the large pictures; the shelves are the others'.
  const rest = sections.filter((s) => !isLead(s.id));
  const shelves = rest.length > 0 ? rest : sections;
  const others = pictured.filter((c) => !isLead(c.id));
  const tiles = others.length >= 3 ? others.slice(0, ROW) : [];
  const deals = shelved && marked ? dealsOf(marked.products, []) : [];

  const pictureFor = picker([...products.slice(0, ROW), ...shelves.flatMap((s) => s.products.slice(0, ROW))].map((p) => p.image));
  const asBig = (c: HomeCategory): Big => ({ id: c.id, href: categoryHref(c.id), image: pictureFor(c.image, goodsOf(c.id)) ?? "", title: c.name, go: t("home.viewProduct") });
  const first = lead.map(asBig);

  // Two single products the page has not shown yet, the shop's most ordered first.
  const shown = new Set([...products.slice(0, ROW), ...shelves.flatMap((s) => s.products.slice(0, ROW)), ...deals.slice(0, 2)].map((p) => p.id));
  const big = new Set(first.map((x) => x.image));
  const single = [...new Map([...sections.flatMap((s) => s.products), ...products].map((p) => [p.id, p])).values()]
    .filter((p) => p.image && p.price > 0 && !shown.has(p.id) && !big.has(p.image))
    .sort((a, b) => Number(b.popular ?? false) - Number(a.popular ?? false))
    .slice(0, 2)
    .map((p): Big => {
      const from = partsFrom(p.price);
      return { id: p.id, href: `/products/${p.id}`, image: p.image!, title: p.name, go: p.priceFrom ? `${from.amount} ${from.suffix}`.trim() : format(p.price, p.quantityType) };
    });
  const tilePictures = tiles.map((c) => ({ ...c, image: pictureFor(c.image, goodsOf(c.id)) }));

  const pair = first.length === 2 && <Pair items={first} label={t("home.categories")} />;
  const singles = shelved && single.length === 2 && <Pair items={single} label={t("home.popular")} />;
  const shelf = (s: HomeSection) => (
    <section key={s.id} aria-labelledby={`home-shelf-${s.id}`}>
      <Head id={`home-shelf-${s.id}`} title={s.name} all={{ href: categoryHref(s.id), aria: `${t("home.seeAll")}: ${s.name}` }} />
      <Row products={s.products} sharedLead={sharedLead} />
    </section>
  );

  return (
    <>
      <section aria-labelledby="home-products">
        <Head
          id="home-products"
          title={shelved ? t("home.newArrivals") : t("home.popular")}
          all={total > products.length ? { href: "/catalog", aria: t("home.allProducts") } : null}
        />
        {products.length === 0 ? (
          <StatePanel icon={<BoxIcon className="h-7 w-7" />} title={t("home.emptyTitle")} body={t("home.emptyBody")} />
        ) : shelved ? (
          <Row products={products.slice(0, 8)} sharedLead={sharedLead} />
        ) : (
          <div className="rasta-all">
            {rowsOf(products).map((row) => (
              <Row key={row[0].id} products={row} sharedLead={sharedLead} />
            ))}
          </div>
        )}
      </section>

      {pair}
      {shelved && shelves.slice(0, 1).map(shelf)}
      {singles}
      {shelved && shelves.slice(1).map(shelf)}

      {tilePictures.length > 0 && (
        <section aria-labelledby="home-categories">
          <Head id="home-categories" title={t("home.categories")} all={{ href: "/catalog", aria: t("home.allProducts") }} />
          <ul className="rasta-tiles" data-n={tilePictures.length}>
            {tilePictures.map((c) => (
              <li key={c.id} className="min-w-0">
                <Link href={categoryHref(c.id)} className={`rasta-tile ${focus}`}>
                  <span className="rasta-big-photo">{c.image && <Filled src={c.image} />}</span>
                  <strong className="line-clamp-2 break-words">{c.name}</strong>
                  {counts[c.id] ? <small>{t("catalog.count").replace("{count}", formatAmount(counts[c.id]))}</small> : null}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {deals.length >= 2 && <Deals deals={deals} total={marked!.total} sharedLead={sharedLead} />}

      <JavonBanners banners={banners} />
      <SohaAbout info={info} orderLead={sharedLead} />
    </>
  );
}

export const rasta: SohaParts = { Intro, AfterBar, Home, Card };

"use client";

/* eslint-disable @next/next/no-img-element -- scenes and shop photos, from whatever host the shop's storage uses */

import Link from "@/app/components/ShopLink";
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { usePrice } from "@/hooks/usePrice";
import { useTranslations } from "@/hooks/useTranslations";
import { formatAmount } from "@/lib/format";
import { usePhotoPlace, usePhotoTone } from "@/lib/photo-ground";
import { useLook, useThemeMedia } from "@/lib/preview-media";
import type { MediaSlot, ThemeShot } from "@/lib/theme-media";
import { AddControl, CartCount } from "../../AddControl";
import { HomeCard, type HomeCategory, type HomeProduct, type HomeSection } from "../../HomeContent";
import { STORE_HERO_ID } from "../../MobileHeader";
import { CardPhoto, type CardModel } from "../../ProductCard";
import { StatePanel } from "../../StatePanel";
import { BoxIcon } from "../../icons/ShopIcons";
import { CoverImg, SohaAbout, categoryHref, focus, useShopFace, type HomeProps, type IntroProps, type SohaParts } from "../parts";
import { JavonBanners } from "./javon-banners";
import { useShotPair } from "./javon-pair";

// Xonadon ("the household"): home appliances and electronics, shown at home.
// The direction is Balmuda's own shop (the owner's pick of 2026-12-28), drawn
// anew. One scene from edge to edge opens the page, a product standing in a
// kitchen or a room with its name and price; under it six products with no box
// around them on white; then one scene per product; then a shelf per category,
// each card with a "Savatga" pill. Libre Bodoni for the titles and the
// goods' names, Montserrat for the rest. The bar, the menu and the footer are Javon's frame.
//
// The scenes are the theme's places (lib/theme-media): the shop's own photo,
// or the AI sets one of its products in a home. An empty place leaves no gap,
// and the top falls back to the shop's cover, then to a product's packshot.
// Paint: app/soha/xonadon.css.

/** Products under "Mahsulotlar" when category shelves follow them. */
const FIRST = 6;
/** Cards on a category's shelf. */
const SHELF = 5;

/** Each category's name by its id: what a product is, said under its name. */
const Kinds = createContext<Map<string, string>>(new Map());

/** Nothing above the bar: the first scene opens the page under it. */
function Intro() {
  return null;
}

function usePriceText() {
  const { format, partsFrom } = usePrice();
  const { t } = useTranslations();
  return (p: HomeProduct) => {
    if (p.price <= 0) return t("product.priceOnRequest");
    if (!p.priceFrom) return format(p.price, p.quantityType);
    const from = partsFrom(p.price);
    return `${from.amount} ${from.suffix}`.trim();
  };
}

/** Where the words stand on each picture, on a phone and on a wide screen. */
const WORDS_AT = {
  hero: { phone: "top", wide: "left" },
  wide: { phone: "bottom", wide: "left" },
  first: { phone: "bottom", wide: "bottom" },
  second: { phone: "bottom", wide: "bottom" },
} as const;

/** How large a name may stand: a long one steps down instead of filling the picture. */
const sizeOf = (text: string) => (text.length <= 24 ? "l" : text.length <= 48 ? "m" : "s");

/** The words on a scene: a name, a line or two under it, and the pill. The whole picture is the link. */
function Words({ title, lines, go }: { title: string; lines: (string | null | undefined)[]; go: string }) {
  const shown = lines.filter(Boolean);
  return (
    <span className="xon-words">
      <strong className="xon-scene-name line-clamp-3 break-words" data-size={sizeOf(title)}>
        {title}
      </strong>
      {shown.length > 0 && (
        <span className="xon-scene-lines">
          {shown.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </span>
      )}
      <span className="xon-pill">{go}</span>
    </span>
  );
}

/**
 * The first screen: the shop's scene, else its cover, else a product's
 * packshot on the quiet band. A picture that names no product carries the
 * shop's own line, or its name.
 */
function AfterBar({ info, products = [] }: IntroProps) {
  const { t } = useTranslations();
  const price = usePriceText();
  const face = useShopFace(info);
  const media = useThemeMedia(info);
  const shot = media.hero ?? null;
  const pictured = useShotPair(shot, products);
  const line = face.tagline ?? face.name;
  const tone = usePhotoTone(
    shot ? { phone: shot.src, wide: shot.src } : { phone: face.cover.phone ?? face.cover.url, wide: face.cover.url },
    WORDS_AT.hero,
  );
  const hero = `hero xon-hero xon-bleed ${focus}`;

  if (shot || face.cover.url) {
    const photo = shot ? <img src={shot.src} alt="" decoding="async" fetchPriority="high" draggable={false} /> : <CoverImg cover={face.cover} alt="" fetchPriority="high" />;
    // A product the page is still asking for: its place is kept, no other words stand in it meanwhile.
    const waiting = shot !== null && shot.productId !== null && !pictured;
    return (
      <Link
        id={STORE_HERO_ID}
        href={pictured ? `/products/${pictured.id}` : "/catalog"}
        className={hero}
        data-scene
        // A picture made for this place is dark there; a cover may be anything, so its words wait to be placed.
        data-tone={tone ?? (shot ? "white" : undefined)}
        data-slot="hero"
        data-own={shot?.own || undefined}
        data-named={(!pictured && !waiting && face.tagline === null) || undefined}
      >
        {photo}
        {pictured ? (
          <Words title={pictured.name} lines={[price(pictured)]} go={t("home.viewProduct")} />
        ) : (
          !waiting && <Words title={line} lines={[face.delivery]} go={t("nav.catalog")} />
        )}
      </Link>
    );
  }

  const first = products.find((p) => p.image);
  if (!first) {
    return (
      <Link id={STORE_HERO_ID} href="/catalog" className={hero} data-slot="hero" data-named={face.tagline === null || undefined}>
        <Words title={line} lines={[face.delivery]} go={t("nav.catalog")} />
      </Link>
    );
  }
  return (
    <Link id={STORE_HERO_ID} href={`/products/${first.id}`} className={hero} data-slot="hero" data-packshot>
      <img src={first.image} alt="" decoding="async" fetchPriority="high" draggable={false} />
      <Words title={first.name} lines={[price(first)]} go={t("home.viewProduct")} />
    </Link>
  );
}

/** One of the shop's products at home, its name, kind and price on the picture. The shop's own picture may name none. */
function Scene({ slot, shot, held }: { slot: MediaSlot; shot: ThemeShot; held: HomeProduct[] }) {
  const { t } = useTranslations();
  const price = usePriceText();
  const kinds = useContext(Kinds);
  const product = useShotPair(shot, held);
  const tone = usePhotoTone({ phone: shot.src, wide: shot.src }, WORDS_AT[slot]);
  const picture = <img src={shot.src} alt="" loading="lazy" decoding="async" draggable={false} />;
  const place = { "data-slot": slot, "data-own": shot.own || undefined };
  if (!product) {
    return (
      <div className="xon-scene" data-bare {...place}>
        {picture}
      </div>
    );
  }
  return (
    <Link href={`/products/${product.id}`} className={`xon-scene ${focus}`} data-tone={tone ?? "white"} {...place}>
      {picture}
      <Words title={product.name} lines={[product.categoryId ? kinds.get(product.categoryId) : null, price(product)]} go={t("home.viewProduct")} />
    </Link>
  );
}

function Price({ card }: { card: CardModel }) {
  return (
    <p className="xon-price">
      <span className="whitespace-nowrap">
        {card.amount} {card.suffix}
      </span>
      {card.was && <s className="whitespace-nowrap">{formatAmount(card.was)}</s>}
    </p>
  );
}

/** The one label a card may carry, a small pill on the photo's corner. */
function labelled(card: CardModel): CardModel {
  if (!card.pill) return card;
  return { ...card, pill: { ...card.pill, className: `xon-tag${card.pill.kind === "sale" ? " xon-tag--sale" : ""}` } };
}

/** Under "Mahsulotlar": the photo with no box around it, the name, what it is, the price. No button: the product's page is the next step. */
function PlainCard({ card }: { card: CardModel }) {
  const kinds = useContext(Kinds);
  const kind = card.variant?.startsWith(PLAIN) ? kinds.get(card.variant.slice(PLAIN.length)) : null;
  return (
    <article className="xon-plain" data-sold={card.soldOut || undefined}>
      <Link href={`/products/${card.id}`} aria-label={card.spoken} className={`group ${focus}`}>
        <CardPhoto card={card} tile="xon-plain-photo" />
        <h3 className="line-clamp-2 break-words">{card.name}</h3>
        {kind && <small className="truncate">{kind}</small>}
        <Price card={card} />
        {card.orderLabel && <small className="truncate">{card.orderLabel}</small>}
      </Link>
    </article>
  );
}
const PLAIN = "plain:";
/** On a shelf, a card whose tile may be wider than the photo. */
const WIDE = "wide";

/** The tile of a wide card: a photo of a place fills it, a packshot stands whole on the band's grey. */
function WidePhoto({ card }: { card: CardModel }) {
  const place = usePhotoPlace(card.image);
  return (
    <div className="contents" data-fit={place === null ? "wait" : place ? "fill" : "stand"}>
      <CardPhoto card={card} tile="xon-photo" />
    </div>
  );
}

/** Everywhere else: the photo on a tile, the name, the price and the pill that adds it. One with choices opens its page. */
function Card({ card: model }: { card: CardModel }) {
  const { t } = useTranslations();
  const card = labelled(model);
  if (card.variant?.startsWith(PLAIN)) return <PlainCard card={card} />;
  return (
    <article className="xon-card" data-sold={card.soldOut || undefined}>
      <Link href={`/products/${card.id}`} aria-label={card.spoken} className={`group xon-card-body ${focus}`}>
        {card.variant === WIDE ? <WidePhoto card={card} /> : <CardPhoto card={card} tile="xon-photo" />}
        <h3 className="line-clamp-2 break-words">{card.name}</h3>
        <Price card={card} />
        {card.orderLabel && <small className="truncate">{card.orderLabel}</small>}
      </Link>
      <div className="xon-add">
        {card.hasOptions ? (
          <>
            {/* The tile above is the same link and is the one read out. */}
            <Link href={`/products/${card.id}`} tabIndex={-1} aria-hidden className="xon-pill">
              {t("home.viewProduct")}
            </Link>
            <CartCount id={card.id} unit={card.unit} />
          </>
        ) : (
          !card.soldOut && <AddControl id={card.id} name={card.name} price={card.price} max={card.max} soldOut={card.soldOut} unit={card.unit} words={t("product.toCart")} />
        )}
      </div>
    </article>
  );
}

/** A category's shelf: its name with the way to all of it, and up to five cards, the first ones wide. */
function Shelf({ section: s, count, sharedLead }: { section: HomeSection; count: number | undefined; sharedLead: string | null }) {
  const { t } = useTranslations();
  const cards = s.products.slice(0, SHELF);
  return (
    <section aria-labelledby={`home-shelf-${s.id}`} className="xon-shelf">
      <div className="xon-shelf-head">
        <h2 id={`home-shelf-${s.id}`} className="xon-h2 break-words">
          {s.name}
        </h2>
        <Link href={categoryHref(s.id)} aria-label={`${t("home.seeAll")}: ${s.name}`} className={`xon-all ${focus}`}>
          {t("home.seeAll")}
          {count ? <span>, {count}</span> : null}
        </Link>
      </div>
      <ul className="xon-cards" data-n={cards.length}>
        {cards.map((p, i) => (
          <li key={p.id} className="min-w-0">
            <HomeCard product={p} sharedLead={sharedLead} variant={i < 2 ? WIDE : undefined} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function KindNames({ categories, children }: { categories: HomeCategory[]; children: ReactNode }) {
  const names = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);
  return <Kinds.Provider value={names}>{children}</Kinds.Provider>;
}

function Home({ info, categories, products, sections, total, sharedLead, counts, banners = [] }: HomeProps) {
  const { t } = useTranslations();
  const media = useThemeMedia(info);
  useLook();
  const held = [...products, ...sections.flatMap((s) => s.products)];
  // A shop with no shelves has its whole range here.
  const shown = sections.length > 0 ? products.slice(0, FIRST) : products;
  const pair = (["first", "second"] as const).flatMap((slot) => (media[slot] ? [{ slot, shot: media[slot] }] : []));

  return (
    <KindNames categories={categories}>
      <section aria-labelledby="home-products" className="xon-products">
        <h2 id="home-products" className="xon-h2">
          {t("home.popular")}
        </h2>
        {shown.length > 0 ? (
          <ul className="xon-plains">
            {shown.map((p) => (
              <li key={p.id} className="min-w-0">
                <HomeCard product={p} sharedLead={sharedLead} variant={`${PLAIN}${p.categoryId ?? ""}`} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-9">
            <StatePanel icon={<BoxIcon className="h-7 w-7" />} title={t("home.emptyTitle")} body={t("home.emptyBody")} />
          </div>
        )}
        {total > shown.length && (
          <Link href="/catalog" className={`xon-pill ${focus}`}>
            {t("home.allCount").replace("{count}", formatAmount(total))}
          </Link>
        )}
      </section>

      {(media.wide || pair.length > 0) && (
        <div className="xon-scenes xon-bleed">
          {media.wide && <Scene slot="wide" shot={media.wide} held={held} />}
          {pair.length > 0 && (
            <div className="xon-duo" data-one={pair.length === 1 || undefined}>
              {pair.map(({ slot, shot }) => (
                <Scene key={slot} slot={slot} shot={shot} held={held} />
              ))}
            </div>
          )}
        </div>
      )}

      {sections.map((s) => (
        <Shelf key={s.id} section={s} count={counts[s.id]} sharedLead={sharedLead} />
      ))}

      <JavonBanners banners={banners} />
      <SohaAbout info={info} orderLead={sharedLead} />
    </KindNames>
  );
}

export const xonadon: SohaParts = { Intro, AfterBar, Home, Card };

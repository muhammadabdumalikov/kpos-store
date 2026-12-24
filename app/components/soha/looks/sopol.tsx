"use client";

import Link from "@/app/components/ShopLink";
import { useState, type ReactNode } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import { formatAmount } from "@/lib/format";
import { AddControl, CartCount } from "../../AddControl";
import { HomeCard, type HomeCategory, type HomeProduct } from "../../HomeContent";
import { STORE_HERO_ID } from "../../MobileHeader";
import { CardPhoto, type CardModel } from "../../ProductCard";
import { StatePanel } from "../../StatePanel";
import { ArrowRightIcon, BoxIcon } from "../../icons/ShopIcons";
import { CategoryPhoto, CoverImg, SohaAbout, categoryHref, focus, gridLimits, useShopFace, type HomeProps, type IntroProps, type SohaParts } from "../parts";
import { JavonBanners } from "./javon-banners";

// Sopol ("fired clay"): leather, clothes, care; goods sold by their material.
// The direction is a skincare house's site (Orlance, the owner's pick of
// 2026-12-24), drawn anew. Near-white paper, near-black ink, one deep cocoa. The
// shop's cover fills the first screen with its line on it in thin serif
// capitals; the products stand on stone tiles joined edge to edge, each over a
// dark strip that is its button; the categories share one large picture that
// round ones switch. Prata in capitals for what is read first, Geist for the
// rest. The bar, the menu and the footer are Javon's frame in this paint.
// Paint: app/soha/sopol.css.

/** Nothing above the bar: the cover opens the page under it. */
function Intro() {
  return null;
}

/** An action: small capitals and an arrow in a ring. */
function Go({ href, aria, children }: { href: string; aria?: string; children: ReactNode }) {
  return (
    <Link href={href} aria-label={aria} className={`sopol-go ${focus}`}>
      {children}
      <Ring />
    </Link>
  );
}

function Ring() {
  return (
    <span aria-hidden className="sopol-ring">
      <ArrowRightIcon className="h-3.5 w-3.5" strokeWidth={1.4} />
    </span>
  );
}

/**
 * The first screen. On a phone the cover fills it, the shop's line low on it
 * and the delivery terms at its foot; a wide screen halves it, the photo on the
 * left and the words on cocoa. No cover: cocoa alone, less tall. No
 * line: the shop's name takes its place.
 */
function AfterBar({ info }: IntroProps) {
  const { t } = useTranslations();
  const face = useShopFace(info);
  const line = face.tagline ?? face.name;
  const size = line.length <= 34 ? "l" : line.length <= 70 ? "m" : "s";
  return (
    <section id={STORE_HERO_ID} className="hero sopol-hero sopol-bleed" data-covered={face.cover.url !== null || undefined} data-named={face.tagline === null || undefined}>
      {face.cover.url && (
        <div className="sopol-hero-photo">
          <CoverImg cover={face.cover} alt="" fetchPriority="high" />
        </div>
      )}
      <div className="sopol-hero-words">
        <p className="sopol-hero-line" data-size={size}>
          {line}
        </p>
        <Go href="/catalog">{t("nav.catalog")}</Go>
        {face.delivery && <p className="sopol-hero-foot">{face.delivery}</p>}
      </div>
    </section>
  );
}

/** The one label, plain small capitals at the head of the tile: no patch behind it. */
function tagged(card: CardModel): CardModel {
  if (!card.pill) return card;
  return { ...card, pill: { ...card.pill, className: `sopol-tag${card.pill.kind === "sale" ? " sopol-tag--sale" : ""}` } };
}

/**
 * The card: one stone tile with the packshot, the name in serif capitals and
 * the price, and the dark strip under it. The strip is the button: it adds a
 * product with no choices and turns into the stepper; one with sizes opens its
 * page, where they are chosen.
 */
function Card({ card: model }: { card: CardModel }) {
  const { t } = useTranslations();
  const card = tagged(model);
  const direct = !card.hasOptions && !card.soldOut && card.price > 0;
  return (
    <article className="sopol-card" data-sold={card.soldOut || undefined}>
      <Link href={`/products/${card.id}`} aria-label={card.spoken} className={`sopol-card-body group ${focus}`}>
        <CardPhoto card={card} tile="sopol-photo" />
        <h3 className="sopol-name line-clamp-2 break-words">{card.name}</h3>
        <p className="sopol-price">
          <span className="whitespace-nowrap">
            {card.amount} {card.suffix}
          </span>
          {card.was && <s className="whitespace-nowrap">{formatAmount(card.was)}</s>}
        </p>
        {card.orderLabel && <p className="sopol-order truncate">{card.orderLabel}</p>}
      </Link>
      <div className="sopol-strip">
        {direct ? (
          <AddControl id={card.id} name={card.name} price={card.price} max={card.max} soldOut={card.soldOut} unit={card.unit} />
        ) : (
          // The tile above is the same link and is the one read out.
          <Link href={`/products/${card.id}`} tabIndex={-1} aria-hidden className="sopol-go">
            {t("home.viewProduct")}
            <Ring />
          </Link>
        )}
        {card.hasOptions && (
          <span className="sopol-count">
            <CartCount id={card.id} unit={card.unit} />
          </span>
        )}
      </div>
    </article>
  );
}

/** A section's head, centred: the title in serif capitals, the way to all of it under it. */
function Head({ id, title, all }: { id: string; title: string; all?: { href: string; aria: string } | null }) {
  const { t } = useTranslations();
  return (
    <div className="sopol-head">
      <h2 id={id} className="sopol-h2">
        {title}
      </h2>
      {all && (
        <Go href={all.href} aria={all.aria}>
          {t("home.seeAll")}
        </Go>
      )}
    </div>
  );
}

/** The categories as one large picture; the round ones under the name switch it. */
function Categories({ categories, start }: { categories: HomeCategory[]; start: number }) {
  const { t } = useTranslations();
  const [at, setAt] = useState(start);
  const shown = categories[at] ?? categories[0];
  return (
    <section aria-labelledby="home-categories" className="sopol-cats sopol-bleed">
      <Link href={categoryHref(shown.id)} tabIndex={-1} aria-hidden className="sopol-cats-photo">
        <CategoryPhoto key={shown.id} src={shown.image} className="sopol-cats-img" />
      </Link>
      <div className="sopol-cats-words">
        <h2 id="home-categories" className="sopol-label">
          {t("home.categories")}
        </h2>
        <p className="sopol-h2" aria-live="polite">
          {shown.name}
        </p>
        <Go href={categoryHref(shown.id)} aria={`${t("home.viewProduct")}: ${shown.name}`}>
          {t("home.viewProduct")}
        </Go>
        {categories.length > 1 && (
          <ul className="sopol-dots no-scrollbar">
            {categories.map((c, i) => (
              <li key={c.id}>
                <button type="button" aria-pressed={i === at} onClick={() => setAt(i)} className={`sopol-dot ${focus}`}>
                  <span className="sopol-dot-photo">
                    <CategoryPhoto src={c.image} className="h-full w-full" />
                  </span>
                  <span className="sopol-dot-name truncate">{c.name}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

/** Products on tiles joined edge to edge, across the whole window. */
function Tiles({ products, sharedLead, hide }: { products: HomeProduct[]; sharedLead: string | null; hide: (i: number) => string }) {
  return (
    <ul className="sopol-tiles sopol-bleed">
      {products.map((p, i) => (
        <li key={p.id} className={`min-w-0 ${hide(i)}`}>
          <HomeCard product={p} sharedLead={sharedLead} />
        </li>
      ))}
    </ul>
  );
}

function Home({ info, categories, products, sections, total, sharedLead, banners = [] }: HomeProps) {
  const { t } = useTranslations();
  const shelved = sections.length > 0;
  const hide = gridLimits(products.length, shelved, 2, 4, 2);

  return (
    <>
      <section aria-labelledby="home-products">
        <Head
          id="home-products"
          title={shelved ? t("home.newArrivals") : t("home.popular")}
          all={total > products.length ? { href: "/catalog", aria: t("home.allProducts") } : null}
        />
        {products.length > 0 ? (
          <Tiles products={products} sharedLead={sharedLead} hide={hide} />
        ) : (
          <StatePanel icon={<BoxIcon className="h-7 w-7" />} title={t("home.emptyTitle")} body={t("home.emptyBody")} />
        )}
      </section>

      {/* The first shelf follows and is the first category: the picture opens on the next one. */}
      {categories.length > 0 && <Categories categories={categories} start={shelved && categories.length > 1 ? 1 : 0} />}

      {products.length > 0 &&
        sections.map((s) => (
          <section key={s.id} aria-labelledby={`home-shelf-${s.id}`}>
            <Head id={`home-shelf-${s.id}`} title={s.name} all={{ href: categoryHref(s.id), aria: `${t("home.seeAll")}: ${s.name}` }} />
            <Tiles products={s.products.slice(0, 4)} sharedLead={sharedLead} hide={() => ""} />
          </section>
        ))}

      <JavonBanners banners={banners} />
      <SohaAbout info={info} orderLead={sharedLead} />
    </>
  );
}

export const sopol: SohaParts = { Intro, AfterBar, Home, Card };

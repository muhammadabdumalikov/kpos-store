"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */

import dynamic from "next/dynamic";
import Link from "@/app/components/ShopLink";
import type { ReactNode } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import { useShownPrice } from "@/hooks/useLibosCurrency";
import { formatPhone } from "@/lib/format";
import { useProductCartQty } from "@/lib/cart-store";
import { normalizeFulfillment } from "@/lib/fulfillment";
import { signupOf } from "@/lib/libos-signup";
import { outfitOf } from "@/lib/outfit";
import type { StoreBanner } from "@/lib/store-api";
import { AddControl, CartCount } from "../../AddControl";
import { HomeCard, type HomeCategory } from "../../HomeContent";
import { STORE_HERO_ID } from "../../MobileHeader";
import { CardPhoto, type CardModel } from "../../ProductCard";
import { StatePanel } from "../../StatePanel";
import { BagIcon, BoxIcon } from "../../icons/ShopIcons";
import { useSecondPhoto } from "../motion";
import { ShopVideo } from "../ShopVideo";
import { CoverPhoto, categoryHref, dealsOf, focus, useShopFace, type HomeProps, type IntroProps, type SohaParts } from "../parts";
import { Fan, Read, Running, Single } from "./libos-motion";
import { announceAdded } from "./libos-notice";
import { LibosCountdown } from "./libos-countdown";
import { placeOf } from "@/lib/sample-place";
import { LibosOutfit } from "./libos-outfit";
import { featureOf, Spots } from "./libos-spots";
import { sectionOf } from "@/lib/theme-sections";
import type { LibosNumbers as Numbers } from "@/lib/theme-samples/libos-numbers";
import type { ReviewsSection, StoresSection } from "./libos-stores";

// Libos ("clothes"): a fashion house on white, black and one tall serif. The
// owner's wish of 2026-12-29 is that it matches its sample, the Shopify theme
// Blum, in layout, colour, type and movement; the code, the drawings and the
// words are our own, and every fact on the page is the shop's. Figures, stores,
// reviews, the dotted picture and the sign-up are sections the owner fills in
// (lib/theme-sections); until then they stand in the owner's preview only, as
// samples that say so. Frame:
// libos-chrome.tsx; the fitting room: libos-outfit.tsx; what moves:
// libos-motion.tsx; paint: app/soha/libos.css.

// Each only for a shop that filled it in, or the owner's preview.
const LibosNumbers = dynamic(() => import("./libos-numbers"));
const Stores = dynamic(() => import("./libos-stores").then((m) => m.Stores));
const Reviews = dynamic(() => import("./libos-stores").then((m) => m.Reviews));
const LibosSignup = dynamic(() => import("./libos-signup"));

function Button({ href, kind, children, aria }: { href: string; kind: "black" | "white" | "line"; children: ReactNode; aria?: string }) {
  return (
    <Link href={href} aria-label={aria} className={`libos-btn ${focus}`} data-kind={kind}>
      <span>{children}</span>
    </Link>
  );
}

/** The bar opens the page by itself; nothing stands above it. */
function Intro() {
  return null;
}

/** The first screen: the shop's cover from edge to edge, its name, line and two ways in. Without a cover, the same on
 *  black; under a cover with words of its own (`coverWhole`, shown whole above this), on white. */
function AfterBar({ info }: IntroProps) {
  const { t } = useTranslations();
  const { name, tagline, cover, delivery } = useShopFace(info);
  const apart = Boolean(info?.coverWhole);
  return (
    <>
      <section id={STORE_HERO_ID} className="hero libos-hero libos-full" data-bare={(!cover.url && !info?.coverVideo) || undefined} data-apart={apart || undefined}>
        {cover.url && <CoverPhoto cover={cover} className="libos-hero-photo" />}
        <ShopVideo src={info?.coverVideo} toggleClassName="bottom-4 right-4 z-[2]" />
        <div className="libos-hero-in">
          <p className="libos-hero-name">{name}</p>
          {tagline && <p>{tagline}</p>}
          <div>
            <a href="#home-products" className={`libos-btn ${focus}`} data-kind="black">
              <span>{t("home.newArrivals")}</span>
            </a>
            <Button href="/catalog" kind={apart ? "line" : "white"}>
              {t("home.allProducts")}
            </Button>
          </div>
        </div>
      </section>
      <Running look="petals" words={[delivery, tagline && tagline.length <= 60 ? tagline : name].filter((w): w is string => Boolean(w))} />
    </>
  );
}

function tagged(card: CardModel): CardModel {
  if (!card.pill) return card;
  return { ...card, pill: { ...card.pill, className: `libos-label libos-label--${card.pill.kind}` } };
}

/** The card: a tall photo that turns to the second one under the pointer, a round bag on it, the name and the price. */
function Card({ card: model }: { card: CardModel }) {
  const { t } = useTranslations();
  const { old } = useShownPrice();
  const card = tagged(model);
  const second = useSecondPhoto(card.id);
  const held = useProductCartQty(card.id) > 0;
  return (
    <article className="libos-card group" onPointerEnter={second.onPointerEnter}>
      <Link href={`/products/${card.id}`} aria-label={card.spoken} className={`flex min-w-0 flex-col ${focus}`}>
        <div className="libos-photo" data-two={second.photo ? "" : undefined}>
          <CardPhoto card={card} tile="bg-panel" />
          {second.photo && !card.soldOut && <img src={second.photo} alt="" className="libos-photo-two" />}
        </div>
        <h3 className="libos-name line-clamp-2 break-words">{card.name}</h3>
        <p className="libos-price" data-sale={card.was !== null || undefined} data-sold={card.soldOut || undefined}>
          <span>
            {card.amount} {card.suffix}
          </span>
          {card.was && <s>{old(card.was)}</s>}
        </p>
        {card.orderLabel && <p className="truncate text-[13px] leading-[18px] text-muted">{card.orderLabel}</p>}
      </Link>
      {/* Laid over the photo; only the control takes taps. */}
      <div className="libos-quick aspect-card" data-held={held || undefined}>
        <div>
          {card.hasOptions ? (
            <>
              <CartCount id={card.id} unit={card.unit} />
              {!card.soldOut && (
                <Link href={`/products/${card.id}`} aria-label={`${t("productOptions.choose")}: ${card.name}`} className={`add-corner ${focus}`}>
                  <BagIcon className="h-5 w-5" strokeWidth={1.6} />
                </Link>
              )}
            </>
          ) : (
            <AddControl
              id={card.id}
              name={card.name}
              price={card.price}
              max={card.max}
              soldOut={card.soldOut}
              unit={card.unit}
              shape="corner"
              glyph="bag"
              beforeAdd={() => {
                announceAdded([{ id: card.id, name: card.name, image: card.image, price: card.price, choice: null }]);
                return true;
              }}
            />
          )}
        </div>
      </div>
    </article>
  );
}

/** Tall pictures from edge to edge, two or three in a row, the category's name at the foot of each. */
function Panels({ list, large }: { list: (HomeCategory & { image: string })[]; large?: boolean }) {
  const { t } = useTranslations();
  if (list.length === 0) return null;
  return (
    <ul className="libos-panels libos-full" data-n={list.length} data-large={large || undefined}>
      {list.map((c) => (
        <li key={c.id}>
          <Link href={categoryHref(c.id)} className={focus}>
            <img src={c.image} alt="" loading="lazy" decoding="async" />
            <span>
              <strong className="line-clamp-2">{c.name}</strong>
              {large && <u>{t("home.viewProduct")}</u>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The shop's own banner across the page, its words at the left. */
const hrefOf = ({ link: { type, value } }: StoreBanner) =>
  !value ? null : type === "url" ? value : type === "product" ? `/products/${encodeURIComponent(value)}` : type === "category" ? categoryHref(value) : null;

/** The second banner, when it leads to something with a picture: words in the middle, its picture and that one overlapping. */
function Lookbook({ banner, image }: { banner: StoreBanner; image: string }) {
  const href = hrefOf(banner);
  const label = banner.buttonLabel?.trim();
  return (
    <section aria-labelledby="home-look" className="libos-look">
      <h2 id="home-look" className="libos-h2">
        {banner.title}
      </h2>
      {banner.subtitle && <p>{banner.subtitle}</p>}
      {label && href && (
        <Button href={href} kind="line">
          {label}
        </Button>
      )}
      <div>
        <img src={banner.image} alt="" loading="lazy" decoding="async" />
        <img src={image} alt="" loading="lazy" decoding="async" />
      </div>
    </section>
  );
}

function Banner({ banner }: { banner: StoreBanner }) {
  const { type } = banner.link;
  const href = hrefOf(banner);
  const label = banner.buttonLabel?.trim();
  const worded = Boolean(banner.title || banner.subtitle || (label && href));
  // The sample banner of an empty shop's preview (lib/theme-samples), never a shop's own.
  const sample = banner.id.startsWith("sample-");
  const body = (
    <>
      {banner.imagePhone ? (
        <picture>
          <source media="(max-width: 768px)" srcSet={banner.imagePhone} />
          <img src={banner.image} alt={banner.title ?? ""} loading="lazy" decoding="async" />
        </picture>
      ) : (
        <img src={banner.image} alt={banner.title ?? ""} loading="lazy" decoding="async" />
      )}
      {worded && (
        <div>
          {banner.title && <h2 className="libos-h2">{banner.title}</h2>}
          {banner.subtitle && <p>{banner.subtitle}</p>}
          <LibosCountdown until={banner.endsOn} demo={sample} />
          {label && href && (
            <span className="libos-btn" data-kind="black">
              <span>{label}</span>
            </span>
          )}
        </div>
      )}
    </>
  );
  const className = `libos-banner libos-full group ${focus}`;
  const marks = { "data-worded": worded || undefined, "data-sample": sample || undefined };
  if (!href) return <div className={className} {...marks}>{body}</div>;
  return type === "url" ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className} {...marks}>
      {body}
    </a>
  ) : (
    <Link href={href} className={className} {...marks}>
      {body}
    </Link>
  );
}

/** How orders are handed over and how to reach the shop, in columns. */
function Visit({ info }: { info: HomeProps["info"] }) {
  const { t } = useTranslations();
  const { facts, contacts } = useShopFace(info);
  const call = contacts.find((c) => c.key === "phone");
  const phone = info?.contacts?.phone?.trim();
  if (facts.length === 0 && !call) return null;
  return (
    <section aria-labelledby="home-about" className="libos-visit">
      <h2 id="home-about" className="libos-h2">
        {t("home.about")}
      </h2>
      <ul>
        {facts.map((l) => (
          <li key={l.key}>
            <h3>{l.label}</h3>
            {l.detail && <p>{l.detail}</p>}
          </li>
        ))}
        {call && phone && (
          <li>
            <h3>{t("home.call")}</h3>
            <p className="tabular-nums">{formatPhone(phone)}</p>
            <a href={call.href} className={`libos-link ${focus}`}>
              {t("home.call")}
            </a>
          </li>
        )}
      </ul>
    </section>
  );
}

function Home({ info, categories, products, sections, total, sharedLead, banners = [] }: HomeProps) {
  const { t } = useTranslations();
  const { tagline, name, delivery } = useShopFace(info);
  const all = [...products, ...sections.flatMap((s) => s.products)];
  const outfit = outfitOf(all, categories);
  const shelved = sections.length > 0;

  // A category without a picture stands under its first product's.
  const pictured = categories.flatMap((c) => {
    const image = c.image ?? all.find((p) => p.categoryId === c.id && p.image)?.image;
    return image ? [{ ...c, image }] : [];
  });
  const first = pictured.slice(0, pictured.length === 3 ? 3 : 2);
  const second = pictured.slice(first.length, first.length + 3);
  const shown = new Set([...first, ...second].map((c) => c.id));
  const rest = categories.filter((c) => !shown.has(c.id));

  // One row on a wide screen when the shop has more than one shelf; else the whole small shop.
  const grid = shelved ? products.slice(0, 4) : products;
  // The picture with one product at a time beside it: the first shelf whose category has a picture.
  const feature = sections.find((s) => s.products.length > 1 && pictured.some((c) => c.id === s.id)) ?? null;
  const featurePhoto = feature && placeOf(info, "feature", pictured.find((c) => c.id === feature.id)!.image);
  const dotted = featureOf(info);
  const numbers = sectionOf<Numbers>(info, "numbers");
  const stores = sectionOf<StoresSection>(info, "stores");
  const reviews = sectionOf<ReviewsSection>(info, "reviews");
  const deals = shelved ? dealsOf(products, sections).filter((p) => p.image) : [];

  const look = banners[1]?.title ? banners[1] : null;
  const lookOwn = look && (look.link.type === "product" ? all.find((p) => p.id === look.link.value)?.image : look.link.type === "category" ? pictured.find((c) => c.id === look.link.value)?.image : null);
  const lookImage = lookOwn && placeOf(info, "look", lookOwn);

  const f = info ? normalizeFulfillment(info) : null;
  const pickup = f?.pickupEnabled ? [f.pickupBranchName, f.pickupAddress].filter(Boolean).join(", ") : "";
  const facts = [delivery, pickup && f?.deliveryEnabled ? t("home.pickupAt").replace("{where}", pickup) : null].filter(Boolean).join(". ");

  return (
    <>
      <Panels list={first} large />

      <section aria-labelledby="home-products" className="libos-goods libos-full">
        <h2 id="home-products" className="libos-h2">
          {shelved ? t("home.newArrivals") : t("home.popular")}
        </h2>
        {grid.length > 0 ? (
          <>
            <ul className="libos-grid">
              {grid.map((p) => (
                <li key={p.id}>
                  <HomeCard product={p} sharedLead={sharedLead} />
                </li>
              ))}
            </ul>
            {total > grid.length && (
              <p className="libos-more">
                <Button href="/catalog" kind="black" aria={t("home.allProducts")}>
                  {t("home.allProducts")}
                </Button>
              </p>
            )}
          </>
        ) : (
          <StatePanel icon={<BoxIcon className="h-7 w-7" />} title={t("home.emptyTitle")} body={t("home.emptyBody")} />
        )}
      </section>

      {outfit && <LibosOutfit info={info} outfit={outfit} categories={categories} />}

      {numbers && <LibosNumbers section={numbers} />}

      {second.length > 0 && <Running look="plain" words={[t("home.categories")]} />}
      <Panels list={second} />
      {rest.length > 0 && (
        <nav aria-label={t("home.categoriesAria")} className="libos-rest">
          {rest.map((c) => (
            <Button key={c.id} href={categoryHref(c.id)} kind="line">
              {c.name}
            </Button>
          ))}
        </nav>
      )}

      {facts && products.length > 0 && <Read text={facts} />}

      {dotted && <Spots section={dotted} known={all} title={feature?.name ?? t("home.popular")} sharedLead={sharedLead} />}
      {!dotted && feature && featurePhoto && (
        <section aria-labelledby="home-feature" className="libos-feature">
          <Link href={categoryHref(feature.id)} className={`libos-feature-photo ${focus}`} aria-labelledby="home-feature">
            <img src={featurePhoto} alt="" loading="lazy" decoding="async" />
          </Link>
          <div>
            <h2 id="home-feature" className="libos-h3">
              {feature.name}
            </h2>
            <Single list={feature.products} sharedLead={sharedLead} />
          </div>
        </section>
      )}

      {banners.map((b) => !(lookImage && b === look) && <Banner key={b.id} banner={b} />)}

      {deals.length > 2 && (
        <section aria-labelledby="home-deals" className="libos-goods libos-full">
          <h2 id="home-deals" className="libos-h2">
            {t("home.deals")}
          </h2>
          <Fan list={deals} label={t("home.deals")} />
        </section>
      )}

      {look && lookImage && <Lookbook banner={look} image={lookImage} />}

      {stores && <Stores section={stores} />}
      {reviews && <Reviews section={reviews} />}

      <Visit info={info} />
      {signupOf(info) && <LibosSignup info={info} />}
      {name && <Running look="plain" words={[tagline && tagline.length <= 60 ? tagline : name]} />}
    </>
  );
}

export const libos: SohaParts = { Intro, AfterBar, Home, Card };

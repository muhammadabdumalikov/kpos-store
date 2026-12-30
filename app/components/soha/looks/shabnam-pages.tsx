"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */

import Link from "@/app/components/ShopLink";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePrice } from "@/hooks/usePrice";
import { useTranslations } from "@/hooks/useTranslations";
import type { StoreInfo } from "@/lib/store-api";
import { sectionOf } from "@/lib/theme-sections";
import { useStoreInfo } from "@/lib/use-store-info";
import { HomeCard } from "../../HomeContent";
import { CheckLineIcon, ChevronLeftIcon, ChevronRightIcon, GridIcon } from "../../icons/ShopIcons";
import { CategoryPhoto, categoryHref, focus, useShopFace } from "../parts";
import type { SohaPages } from "./chrome";
import { useCategories } from "./javon-chrome";
import { Fold, Step, Title, useAdd, type Line } from "./shabnam-bits";
import { Coupon, FreeDelivery, Reserve, ShareCart, couponSample, freeFromOf, openCart, quietAdd, useCartSection, useMore, useToForm } from "./shabnam-cart";
import { Band, shabnamCatalog, useSlides } from "./shabnam-catalog";
import { AboutBand, FactRows, hasStory, PageFolds, Routine, Stories, Together } from "./shabnam-product-page";
import { ReadySet, type SetSection } from "./shabnam-sets";

// Shabnam's product page and cart, after the same pages of the Eurus demo
// (the catalogue: shabnam-catalog.tsx): a sage band with the way back; a tall first photo with the rest in two columns under it, an outlined add
// button over a black one, folding sections; a cart in columns beside a sage
// panel. Its ratings and gift cards are left out: a KPOS
// shop has no data for them. Its cart timer and discount code stand in the
// owner's preview only, as samples (shabnam-cart.tsx).
// Paint: app/soha/shabnam.css, from "The inner pages" on.

type Slot<K extends keyof SohaPages> = NonNullable<SohaPages[K]> extends React.ComponentType<infer P> ? P : never;

/* ── Product ─────────────────────────────────────────────────────────────── */

function Crumbs({ category, name }: Slot<"Crumbs">) {
  return <Band trail={[...(category ? [{ href: categoryHref(category.id), name: category.name }] : []), { name }]} />;
}

// The first photo's own shape, held between a tall tile and a lying one; a
// photo beyond them stands whole on the tint.
const TALL = 3 / 4;
const WIDE = 4 / 3;

/** The first photo large, the others in two columns under it; a phone turns them one by one with two round arrows. */
function Gallery({ images, name, soldOut }: Slot<"Gallery">) {
  const { t } = useTranslations();
  const [failed, setFailed] = useState<string[]>([]);
  const [ratio, setRatio] = useState(TALL);
  const { ref, at, onScroll, go } = useSlides<HTMLUListElement>();
  const shown = images.filter((src) => !failed.includes(src));
  const measure = (el: HTMLImageElement | null) => {
    if (el?.complete && el.naturalWidth > 0) setRatio(Math.min(WIDE, Math.max(TALL, el.naturalWidth / el.naturalHeight)));
  };
  if (shown.length === 0) {
    return (
      <div className="shabnam-gal">
        <p className="shabnam-gal-none">
          <GridIcon className="h-7 w-7" strokeWidth={1.3} />
          {images.length > 0 ? t("product.photoFailed") : t("product.noPhoto")}
        </p>
      </div>
    );
  }
  return (
    <div className="shabnam-gal" data-sold={soldOut || undefined} role="group" aria-label={t("product.gallery")}>
      <ul ref={ref} onScroll={onScroll} className="no-scrollbar" style={{ "--ratio": ratio } as React.CSSProperties}>
        {shown.map((src, i) => (
          <li key={src}>
            <img
              ref={i === 0 ? measure : undefined}
              src={src}
              alt={i === 0 ? name : `${name}, ${t("product.photoN").replace("{n}", String(i + 1))}`}
              decoding="async"
              {...(i === 0 ? { fetchPriority: "high" as const } : { loading: "lazy" as const })}
              onLoad={i === 0 ? (e) => measure(e.currentTarget) : undefined}
              onError={() => setFailed((list) => [...list, src])}
            />
          </li>
        ))}
      </ul>
      {soldOut && <span className="shabnam-tag">{t("product.soldOut")}</span>}
      {shown.length > 1 && (
        <p className="shabnam-gal-go">
          <button type="button" aria-label={t("home.outfitPrev")} disabled={at <= 0} onClick={() => go(at - 1)} className={focus}>
            <ChevronLeftIcon className="h-4 w-4" strokeWidth={1.6} />
          </button>
          <span aria-hidden>
            {Math.min(at + 1, shown.length)}/{shown.length}
          </span>
          <button type="button" aria-label={t("home.outfitNext")} disabled={at >= shown.length - 1} onClick={() => go(at + 1)} className={focus}>
            <ChevronRightIcon className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </p>
      )}
    </div>
  );
}

/** A white card at the foot of a wide screen once the page's own button is out of view. */
function FloatingAdd(line: Line & { photo: string | null }) {
  const { t } = useTranslations();
  const { format } = usePrice();
  const { left, add } = useAdd(line);
  const [wanted, setWanted] = useState(1);
  const count = Math.min(wanted, Math.max(1, left));
  return (
    <div className="shabnam-float" role="region" aria-label={line.name}>
      {line.photo && <img src={line.photo} alt="" />}
      <p>
        <b className="truncate">{line.name}</b>
        <span>{format(line.price)}</span>
      </p>
      <Step count={count} left={left} onChange={setWanted} />
      <button
        type="button"
        disabled={left < 1}
        onClick={() => {
          if (add(count)) setWanted(1);
        }}
        className={`shabnam-btn shabnam-btn--ink ${focus}`}
      >
        {left < 1 ? t("product.maxReached") : t("product.addToCart")}
      </button>
    </div>
  );
}

/** Under the add button: a black one that takes the product to the cart. Over it: that the shop has it. */
function ProductBuy({ soldOut, ...line }: Slot<"ProductBuy">) {
  const { t } = useTranslations();
  const { format } = usePrice();
  const { qty, add } = useAdd(line);
  const ref = useRef<HTMLAnchorElement>(null);
  const [away, setAway] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const seen = new IntersectionObserver(([entry]) => {
      setAway(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      setPhoto(document.querySelector<HTMLImageElement>(".shabnam-gal img")?.currentSrc || null);
    });
    seen.observe(el);
    return () => seen.disconnect();
  }, [soldOut]);
  if (soldOut) return null;
  return (
    <>
      {/* The shared add button cannot be given words; its price is written after them (shabnam.css). */}
      {line.price > 0 && <style>{`.buy-box{--shabnam-sum:${JSON.stringify(` - ${format(line.price)}`).replaceAll("<", "")}}`}</style>}
      {Number.isFinite(line.max) && line.max > 0 && (
        <p className="shabnam-stock">
          <i aria-hidden />
          {t("product.inStock")}
        </p>
      )}
      <Link
        ref={ref}
        href="/cart"
        onClick={(e) => {
          if (qty > 0) return openCart(e);
          quietAdd();
          if (!add(1)) e.preventDefault();
        }}
        className={`shabnam-btn shabnam-btn--ink shabnam-buy-now ${focus}`}
      >
        {qty > 0 ? t("cartBar.open") : t("cart.checkout")}
      </Link>
      {away && <FloatingAdd {...line} photo={photo} />}
    </>
  );
}

const noChange = () => () => {};

/** This page's address to send on: links that open the reader's own Telegram, Facebook or X. Nothing of theirs is loaded here. */
function Share() {
  const { t } = useTranslations();
  const page = useSyncExternalStore(noChange, () => window.location.origin + window.location.pathname, () => "");
  if (!page) return null;
  const url = encodeURIComponent(page);
  return (
    <p className="shabnam-share">
      <span>{t("common.share")}:</span>
      {[
        ["Telegram", `https://t.me/share/url?url=${url}`],
        ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${url}`],
        ["X", `https://x.com/intent/post?url=${url}`],
      ].map(([name, href]) => (
        <a key={name} href={href} target="_blank" rel="noopener noreferrer" className={focus}>
          {name}
        </a>
      ))}
    </p>
  );
}

/** How this shop takes money, in words: the marks of payment systems are theirs. */
function PayWith({ info }: { info: StoreInfo | null }) {
  const { t } = useTranslations();
  const p = info?.payment;
  const ways = [p?.rahmat && t("payment.onlineCaption"), p?.cardTransfer && t("payment.cardOnlyTitle"), p?.onReceipt && t("payment.payLater")].filter((w): w is string => Boolean(w));
  if (ways.length === 0) return null;
  return (
    <div className="shabnam-pay">
      <p>{t("shabnam.payWith")}</p>
      <ul>
        {ways.map((w) => (
          <li key={w}>{w}</li>
        ))}
      </ul>
    </div>
  );
}

function Details({ description, info, product }: Slot<"Details">) {
  const { t } = useTranslations();
  const { facts, contacts } = useShopFace(info);
  const phone = contacts.find((c) => c.key === "phone");
  return (
    <>
      {facts.length > 0 && (
        <ul aria-label={t("home.fulfilmentAria")} className="shabnam-terms">
          {facts.map((f) => (
            <li key={f.key}>
              <CheckLineIcon className="h-4 w-4" strokeWidth={1.8} />
              <span>
                {f.label}
                {f.detail && <small>{f.detail}</small>}
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="shabnam-folds empty:hidden">
        {description && !hasStory(product.page) && (
          <Fold title={t("productOptions.description")} open>
            <p className="whitespace-pre-line break-words">{description}</p>
          </Fold>
        )}
        <PageFolds product={product} info={info} />
        {contacts.length > 0 && (
          <Fold title={t("home.contactsAria")}>
            <p className="shabnam-fold-links">
              {contacts.map((c) => (
                <a key={c.key} href={c.href} {...(c === phone ? {} : { target: "_blank", rel: "noopener noreferrer" })} className={focus}>
                  {c.key === "phone" ? (info?.contacts?.phone ?? t("home.call")) : c.key === "instagram" ? "Instagram" : "Telegram"}
                </a>
              ))}
            </p>
          </Fold>
        )}
      </div>
      <Together product={product} />
      <PayWith info={info} />
      <Share />
    </>
  );
}

/** The category names with their pictures running across a green band. For the eye only: the menu holds the links. */
function CategoryReel() {
  const list = useCategories().filter((c) => c.image);
  if (list.length < 2) return null;
  const once = Array.from({ length: Math.ceil(8 / list.length) }, () => list).flat();
  return (
    <div aria-hidden className="shabnam-reel shabnam-bleed">
      {[0, 1].map((half) => (
        <div key={half} className="shabnam-run-half">
          {once.map((c, i) => (
            <span key={i}>
              <CategoryPhoto src={c.image} className="shabnam-reel-photo" />
              {c.name}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

/** Under the product: its own words, each block only where the shop wrote it. The bundle ("Birga olinadi") belongs between the facts and the pictures. */
function ProductAfter({ product, info }: Slot<"ProductAfter">) {
  return (
    <>
      <AboutBand product={product} />
      <CategoryReel />
      <FactRows product={product} />
      {/* The shop's ready set, on the pages of its own goods. */}
      {sectionOf<SetSection>(info, "set")?.items?.some((x) => x.product === product.id) && <ReadySet info={info} products={[]} />}
      <Stories product={product} />
      <Routine info={info} />
    </>
  );
}

/* ── Cart ────────────────────────────────────────────────────────────────── */

function CartTop({ subtotal }: Slot<"CartTop">) {
  const { t } = useTranslations();
  const { section, demo } = useCartSection();
  // Not the page's `freeFrom`: that one is there even when the shop has delivery switched off.
  const from = freeFromOf(useStoreInfo(undefined));
  useToForm();
  return (
    <div data-part="cart-top" className="shabnam-cart-top">
      <h1>{t("cart.title")}</h1>
      <Link href="/catalog" className={focus}>
        {t("cart.continueShopping")}
      </Link>
      <Reserve section={section} demo={demo} />
      <FreeDelivery subtotal={subtotal} from={from} className="lg:hidden" />
      {/* The names of the columns, over the list on a wide screen. */}
      <p aria-hidden className="shabnam-cart-head">
        <span>{t("home.popular")}</span>
        <span>{t("shabnam.price")}</span>
        <span>{t("cart.quantity")}</span>
        <span>{t("cart.totalPrice")}</span>
      </p>
    </div>
  );
}

function CartSummaryTop({ subtotal }: Slot<"CartSummaryTop">) {
  const { section, demo } = useCartSection();
  const info = useStoreInfo(undefined);
  const from = freeFromOf(info);
  const coupon = couponSample(section, demo, info);
  return (
    <>
      <FreeDelivery subtotal={subtotal} from={from} className="max-lg:hidden" />
      {(coupon || !section.hideShare) && (
        <div className="shabnam-cart-more">
          {coupon && <Coupon id="shabnam-cart-coupon" />}
          {!section.hideShare && <ShareCart id="shabnam-cart-share" />}
        </div>
      )}
    </>
  );
}

const SUGGESTED = 8;

/** More products of the shop that are not in the cart, in a row that turns. */
function CartAfter({ ids }: Slot<"CartAfter">) {
  const { t } = useTranslations();
  const { section } = useCartSection();
  const shown = useMore(section, ids, SUGGESTED);
  const { ref, at, onScroll, go } = useSlides<HTMLUListElement>();
  if (shown.length === 0) return null;
  const last = shown.length - 4;
  return (
    <section aria-labelledby="shabnam-suggested" className="shabnam-after shabnam-suggested" data-turns={last > 0 || undefined}>
      <h2 id="shabnam-suggested" className="shabnam-h2">
        <Title text={section.moreTitle?.trim() || t("shabnam.cartMore")} />
      </h2>
      <ul ref={ref} onScroll={onScroll} className="shabnam-rail no-scrollbar">
        {shown.map((p) => (
          <li key={p.id}>
            <HomeCard product={p} sharedLead={null} variant="center" />
          </li>
        ))}
      </ul>
      {last > 0 && (
        <p className="shabnam-turns">
          <button type="button" aria-label={t("home.outfitPrev")} aria-disabled={at <= 0 || undefined} onClick={() => go(Math.max(0, at - 1))} className={focus}>
            <ChevronLeftIcon className="h-4 w-4" strokeWidth={1.6} />
          </button>
          <button type="button" aria-label={t("home.outfitNext")} aria-disabled={at >= last || undefined} onClick={() => go(Math.min(last, at + 1))} className={focus}>
            <ChevronRightIcon className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </p>
      )}
    </section>
  );
}

function CartEmpty() {
  const { t } = useTranslations();
  const list = useCategories()
    .filter((c) => c.image)
    .slice(0, 3);
  return (
    <section className="shabnam-empty">
      <h2>{t("cart.empty")}</h2>
      <p>{t("cart.emptyHint")}</p>
      {list.length > 0 && (
        <ul>
          {list.map((c) => (
            <li key={c.id}>
              <Link href={categoryHref(c.id)} className={focus}>
                <span className="shabnam-others-photo">
                  <CategoryPhoto src={c.image} className="shabnam-picture-img" />
                </span>
                <span className="line-clamp-2 break-words">{c.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link href="/catalog" className={`shabnam-btn shabnam-btn--ink ${focus}`}>
        {t("cart.continueShopping")}
      </Link>
    </section>
  );
}

export const shabnamPages: SohaPages = {
  Crumbs,
  Gallery,
  ProductBuy,
  Details,
  ProductAfter,
  buyBox: true,
  buyInPage: true,
  ...shabnamCatalog,
  RelatedTitle: Title,
  CartTop,
  CartSummaryTop,
  CartAfter,
  CartEmpty,
  cartLive: true,
};

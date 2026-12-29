"use client";
/* eslint-disable @next/next/no-img-element -- shop photos come from whatever host the shop's storage uses */

import Link from "@/app/components/ShopLink";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import { usePrice } from "@/hooks/usePrice";
import { useTranslations } from "@/hooks/useTranslations";
import { formatAmount } from "@/lib/format";
import { usePhotoTone } from "@/lib/photo-ground";
import { stockOf } from "@/lib/stock";
import { CartCount } from "../../AddControl";
import { HomeCard, type HomeCategory, type HomeProduct } from "../../HomeContent";
import { STORE_HERO_ID } from "../../MobileHeader";
import type { CardModel } from "../../ProductCard";
import { StatePanel } from "../../StatePanel";
import { BoxIcon, ChevronRightIcon } from "../../icons/ShopIcons";
import { Filled, useWhole } from "../Filled";
import { CoverImg, DEALS_HREF, SohaAbout, categoryHref, dealsOf, focus, useShopFace, type HomeProps, type IntroProps, type SohaParts } from "../parts";
import { JavonBanners } from "./javon-banners";
import { openQuick } from "./qator-ask";
import { perRow, wallRows } from "./qator-rows";

// Qator ("a row"): a clothes brand's whole collection. The direction is
// 2MOOD's own shop (the owner's pick of 2026-12-29), its colours, sizes and
// motion measured there and drawn anew. White, thin round letters, no
// decoration: a beige wall opens the page with six products in one row, the
// one under the pointer grown; categories three across; two large photos and
// then four in a row; the cover with one line on it; rows of five. A card
// shows the photo its part of which the pointer is on, and a bare "+" that
// opens the product beside the page.
//
// The bar and the menu: qator-chrome.tsx. The "+" panel: qator-quick.tsx. The
// product page: qator-product.tsx. Paint and motion: app/soha/qator.css.

/** The name is in the bar, which lies on the wall: nothing stands above it. */
function Intro() {
  return null;
}

const WALL = 6;

/** The products of the opening wall: the newest with a photo that can be bought. */
function openingOf(products: HomeProduct[]): HomeProduct[] {
  const seen = new Set<string>();
  const out: HomeProduct[] = [];
  for (const p of products) {
    if (!p.image || seen.has(p.image) || stockOf(p.quantity, p.preorder).soldOut) continue;
    seen.add(p.image);
    out.push(p);
    if (out.length === WALL) break;
  }
  // One or two are not a row.
  return out.length < 3 ? [] : out;
}

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function AfterBar({ info, products = [] }: IntroProps) {
  const { t } = useTranslations();
  const face = useShopFace(info);
  const row = openingOf(products);
  return (
    <section id={STORE_HERO_ID} aria-label={t(row.length > 0 ? "home.newArrivals" : "nav.catalog")} className="hero qator-open qator-bleed" data-kind={row.length > 0 ? "row" : "plain"}>
      {row.length > 0 ? (
        <>
          <Strip products={row} />
          <Pile products={row} />
        </>
      ) : (
        <Link href="/catalog" className={`qator-plain ${focus}`}>
          <strong className="font-head">{face.tagline ?? face.name}</strong>
          <span className="qator-line">{t("home.heroCta")}</span>
        </Link>
      )}
    </section>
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

/** A wide screen's opening: the row, one of it grown, its name under it. The second at first, as if the pointer had just passed. */
function Strip({ products }: { products: HomeProduct[] }) {
  const money = useMoney();
  const [at, setAt] = useState(1);
  return (
    <ul className="qator-row" style={{ "--n": products.length } as CSSProperties}>
      {products.map((p, i) => (
        <li key={p.id} data-on={i === at || undefined}>
          <Link href={`/products/${p.id}`} aria-label={`${p.name}, ${money(p)}`} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} className={focus}>
            <small aria-hidden>{String(i + 1).padStart(2, "0")}.</small>
            <span className="qator-row-photo">
              <Filled src={p.image!} lazy={false} />
            </span>
            <span aria-hidden className="qator-row-words">
              <b className="truncate">{p.name}</b>
              {money(p)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** A phone's opening: one large photo, the others in a column; a tap changes places. */
function Pile({ products }: { products: HomeProduct[] }) {
  const { t } = useTranslations();
  const money = useMoney();
  // The second first, as on a wide screen; four in the column.
  const [order, setOrder] = useState(() => [1, 0, 2, 3, 4].filter((i) => i < products.length));
  const [big, ...small] = order.map((i) => products[i]).filter(Boolean);
  if (!big) return null;
  const swap = (k: number) => {
    const go = () =>
      flushSync(() =>
        setOrder((prev) => {
          const next = [...prev];
          [next[0], next[k]] = [next[k], next[0]];
          return next;
        })
      );
    if (document.startViewTransition && !calm()) document.startViewTransition(go);
    else go();
  };
  return (
    <div className="qator-pile">
      <div className="qator-pile-big">
        <h2>{t("home.newArrivals")}</h2>
        <Link href={`/products/${big.id}`} aria-label={`${big.name}, ${money(big)}`} className={focus}>
          <span className="qator-pile-photo">
            <Filled key={big.id} src={big.image!} lazy={false} style={{ viewTransitionName: `qator-${big.id}` }} />
          </span>
          <span className="qator-pile-words">
            <b className="line-clamp-2 break-words">{big.name}</b>
            {money(big)}
          </span>
        </Link>
        <Link href="/catalog" className={`qator-line qator-pile-all ${focus}`}>
          {t("home.seeAll")}
        </Link>
      </div>
      <div className="qator-pile-small">
        {small.map((p, i) => (
          <button key={p.id} type="button" onClick={() => swap(i + 1)} aria-label={p.name} className={focus}>
            <Filled src={p.image!} lazy={false} style={{ viewTransitionName: `qator-${p.id}` }} />
          </button>
        ))}
      </div>
    </div>
  );
}

const SHADE = { phone: "shade", wide: "shade" } as const;

/** `next`: its photo is fetched before the arrow brings it in. */
function Category({ category: c, image, next }: { category: HomeCategory; image: string; next: boolean }) {
  const tone = usePhotoTone({ phone: image, wide: image }, SHADE);
  return (
    <Link href={categoryHref(c.id)} data-tone={tone ?? undefined} className={focus}>
      <Filled src={image} lazy={!next} />
      <span className="line-clamp-2 break-words">{c.name}</span>
    </Link>
  );
}

const ACROSS = 3;

/** The categories, three across from edge to edge; the arrows move them one at a time, a finger freely. */
function Categories({ list }: { list: (HomeCategory & { image: string })[] }) {
  const { t } = useTranslations();
  const [at, setAt] = useState(0);
  const last = Math.max(0, list.length - ACROSS);
  const arrow = (by: 1 | -1, label: string) => (
    <button type="button" onClick={() => setAt((v) => Math.max(0, Math.min(last, v + by)))} disabled={by < 0 ? at === 0 : at === last} aria-label={label} data-to={by < 0 ? "prev" : "next"} className={`qator-arrow ${focus}`}>
      <ChevronRightIcon className="h-6 w-6" strokeWidth={1.1} />
    </button>
  );
  return (
    <section aria-label={t("home.categories")} className="qator-kat qator-bleed">
      <ul className="no-scrollbar" data-n={Math.min(list.length, ACROSS)} style={{ "--at": at } as CSSProperties}>
        {list.map((c, i) => (
          // Past the edge on a wide screen: the arrows bring it in, the Tab key must not.
          <li key={c.id} data-off={i < at || i >= at + ACROSS || undefined}>
            <Category category={c} image={c.image} next={i > 0 && i <= at + ACROSS} />
          </li>
        ))}
      </ul>
      {arrow(-1, t("nav.prev"))}
      {arrow(1, t("nav.next"))}
    </section>
  );
}

/** Fades a photo in once it has loaded, unless it was there before the page came alive. */
function useFadeIn() {
  const ref = useRef<HTMLImageElement>(null);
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
  return ref;
}

function Shot({ src, first, onError }: { src: string; first: boolean; onError?: () => void }) {
  const ref = useFadeIn();
  const whole = useWhole(ref, src);
  return <img ref={ref} data-packshot={whole || undefined} src={src} alt="" loading={first ? "lazy" : "eager"} decoding="async" draggable={false} onError={onError} />;
}

/**
 * The card: the photo, the name and the price in small letters. A mouse over
 * the photo shows the one its place across the photo stands for; a finger
 * swipes them. They are fetched only then. In a swiped row (`variant` "row")
 * a finger moves the row, not the photos.
 */
function Card({ card }: { card: CardModel }) {
  const { t } = useTranslations();
  const [near, setNear] = useState(false);
  const [at, setAt] = useState(0);
  const { photos, pill } = card;
  const many = photos.length > 1 && !card.soldOut;
  const shown = many ? photos : photos.slice(0, 1);
  const label = pill?.kind === "new" || pill?.kind === "popular" ? pill.text : null;
  const note = pill?.kind === "soldOut" || pill?.kind === "low" ? pill.text : card.orderLabel;
  return (
    <article className="qator-card" data-sold={card.soldOut || undefined} data-variant={card.variant}>
      <Link href={`/products/${card.id}`} aria-label={card.spoken} className={focus}>
        <span
          className="qator-shot aspect-card"
          onPointerEnter={many ? () => setNear(true) : undefined}
          onPointerDown={many ? () => setNear(true) : undefined}
          onPointerMove={
            many
              ? (e) => {
                  if (e.pointerType !== "mouse") return;
                  const box = e.currentTarget.getBoundingClientRect();
                  setAt(Math.max(0, Math.min(shown.length - 1, Math.floor(((e.clientX - box.left) / box.width) * shown.length))));
                }
              : undefined
          }
          onPointerLeave={many ? () => setAt(0) : undefined}
        >
          <span className="qator-slides no-scrollbar">
            {shown.map((src, i) => (
              <span key={src} data-on={i === at || undefined}>
                {(i === 0 || near) && <Shot src={src} first={i === 0} onError={i === 0 ? card.onImageError : undefined} />}
              </span>
            ))}
            {shown.length === 0 && (
              <span className="qator-none">
                <BoxIcon className="h-9 w-9" strokeWidth={1.1} />
                <span className="sr-only">{t("product.noPhoto")}</span>
              </span>
            )}
          </span>
          {many && (
            <span aria-hidden className="qator-dots">
              {shown.map((src, i) => (
                <i key={src} data-on={i === at || undefined} />
              ))}
            </span>
          )}
        </span>
        <span className="qator-info">
          <h3 className="line-clamp-2 break-words">{card.name}</h3>
          <span>
            <span className="whitespace-nowrap">
              {card.amount} {card.suffix}
            </span>
            {card.was && <s className="whitespace-nowrap">{formatAmount(card.was)}</s>}
          </span>
          {label && <em>{label}</em>}
          {note && <small>{note}</small>}
        </span>
      </Link>
      {/* Laid over the photo; only the button takes the pointer. */}
      <div className="qator-over aspect-card">
        <CartCount id={card.id} unit={card.unit} />
        {!card.soldOut && (
          <button type="button" onClick={() => openQuick(card)} aria-label={`${card.name}: ${t("product.quickView")}`} aria-haspopup="dialog" className={`qator-plus ${focus}`}>
            <i aria-hidden />
          </button>
        )}
      </div>
    </article>
  );
}

function Head({ id, title, all }: { id: string; title: string; all?: { href: string; aria: string } | null }) {
  const { t } = useTranslations();
  return (
    <div className="qator-head">
      <h2 id={id} className="font-head min-w-0 break-words">
        {title}
      </h2>
      {all && (
        <Link href={all.href} aria-label={all.aria} className={focus}>
          <span className="qator-line">{t("home.seeAll")}</span>
          <svg viewBox="0 0 7 12" width="7" height="12" fill="none" stroke="currentColor" strokeWidth={1.1} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="m1 1 5 5-5 5" />
          </svg>
        </Link>
      )}
    </div>
  );
}

/** Two large photos and then four in a row; on a phone the large ones take its width, the rest stand in pairs. */
function Wall({ products, sharedLead }: { products: HomeProduct[]; sharedLead: string | null }) {
  const rows = wallRows(products.length);
  const across = perRow(rows);
  const large = products.length > 4 ? 2 : 0;
  // What a phone's pairs leave over takes the width as well.
  const odd = (products.length - large) % 2 === 1;
  return (
    <ul className="qator-wall" data-n={products.length}>
      {products.map((p, i) => (
        <li key={p.id} style={{ "--span": 12 / across[i] } as CSSProperties} data-wide={i < large || (odd && i === products.length - 1) || undefined}>
          <HomeCard product={p} sharedLead={sharedLead} />
        </li>
      ))}
    </ul>
  );
}

/** One row of up to five smaller cards, swiped on a phone. */
function Five({ products, sharedLead }: { products: HomeProduct[]; sharedLead: string | null }) {
  return (
    <ul className="qator-five no-scrollbar" data-n={Math.min(products.length, 5)}>
      {products.map((p) => (
        <li key={p.id}>
          <HomeCard product={p} sharedLead={sharedLead} variant="row" />
        </li>
      ))}
    </ul>
  );
}

/** The large places are for photos: a product without one goes last. */
const photosFirst = (list: HomeProduct[]) => [...list.filter((p) => p.image), ...list.filter((p) => !p.image)];

const COVER = { phone: "line", wide: "line" } as const;

/** The shop's cover, one line low in the middle of it; under it when the photo is pale and full of things there. */
function Cover({ info }: { info: IntroProps["info"] }) {
  const { t } = useTranslations();
  const face = useShopFace(info);
  const { url, phone } = face.cover;
  const tone = usePhotoTone({ phone: phone ?? url, wide: url }, COVER);
  if (!url) return null;
  return (
    <Link href="/catalog" data-tone={tone ?? undefined} className={`qator-cover qator-bleed ${focus}`}>
      <CoverImg cover={face.cover} alt="" loading="lazy" />
      <span>
        <strong className="font-head">{face.tagline ?? face.name}</strong>
        <span className="qator-line">{t("home.viewProduct")}</span>
      </span>
    </Link>
  );
}

function Home({ info, categories, products, sections, total, sharedLead, deals: marked = null, banners = [] }: HomeProps) {
  const { t } = useTranslations();
  const shelved = sections.length > 0;
  // The wall above holds the newest ones; the first rows go on from there, when enough are left.
  const opening = new Set(openingOf([...products, ...sections.flatMap((s) => s.products)]).map((p) => p.id));
  const next = products.filter((p) => !opening.has(p.id));
  const first = !shelved ? photosFirst(products) : photosFirst(next.length >= 4 ? next : products).slice(0, WALL);
  // On a shelf what the page has shown already goes last.
  const shown = new Set([...opening, ...first.map((p) => p.id)]);
  const fresh = (list: HomeProduct[]) => photosFirst([...list.filter((p) => !shown.has(p.id)), ...list.filter((p) => shown.has(p.id))]);
  const deals = shelved && marked ? dealsOf(marked.products, []) : [];

  // A category's picture taken from a product is not one the page shows elsewhere.
  const seen = new Set<string>(first.flatMap((p) => (p.image ? [p.image] : [])));
  const pictured = categories.flatMap((c) => {
    const goods = [...(sections.find((s) => s.id === c.id)?.products ?? []), ...products.filter((p) => p.categoryId === c.id)];
    const image = [c.image, ...goods.map((p) => p.image)].find((src) => src && !seen.has(src)) ?? c.image;
    if (!image) return [];
    seen.add(image);
    return [{ ...c, image }];
  });

  const shelf = (s: HomeProps["sections"][number], large: boolean) => (
    <section key={s.id} aria-labelledby={`home-shelf-${s.id}`} className="qator-part">
      <Head id={`home-shelf-${s.id}`} title={s.name} all={{ href: categoryHref(s.id), aria: `${t("home.seeAll")}: ${s.name}` }} />
      {large && s.products.length >= WALL ? <Wall products={fresh(s.products).slice(0, WALL)} sharedLead={sharedLead} /> : <Five products={fresh(s.products)} sharedLead={sharedLead} />}
    </section>
  );

  return (
    <>
      {pictured.length > 1 && <Categories list={pictured} />}

      <section aria-labelledby="home-products" className="qator-part">
        <Head id="home-products" title={t(shelved ? "home.catalog" : "home.popular")} all={total > products.length || shelved ? { href: "/catalog", aria: t("home.allProducts") } : null} />
        {products.length === 0 ? <StatePanel icon={<BoxIcon className="h-7 w-7" />} title={t("home.emptyTitle")} body={t("home.emptyBody")} /> : <Wall products={first} sharedLead={sharedLead} />}
      </section>

      {info && <Cover info={info} />}
      {sections.slice(0, 1).map((s) => shelf(s, true))}

      {deals.length >= 2 && (
        <section aria-labelledby="home-deals" className="qator-part">
          <Head id="home-deals" title={t("home.deals")} all={{ href: DEALS_HREF, aria: `${t("home.seeAll")}: ${t("home.deals")}` }} />
          <Five products={deals} sharedLead={sharedLead} />
        </section>
      )}
      {sections.slice(1).map((s) => shelf(s, false))}

      <JavonBanners banners={banners} />
      <SohaAbout info={info} orderLead={sharedLead} />
    </>
  );
}

export const qator: SohaParts = { Intro, AfterBar, Home, Card };

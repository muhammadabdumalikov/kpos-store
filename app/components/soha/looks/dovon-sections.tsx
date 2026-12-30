"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */

import Link from "@/app/components/ShopLink";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePrice } from "@/hooks/usePrice";
import { useTranslations } from "@/hooks/useTranslations";
import { getCart, setLineQty, useCart } from "@/lib/cart-store";
import { formatAmount } from "@/lib/format";
import { toOldPrice } from "@/lib/product-badges";
import { optionGroups } from "@/lib/product-options";
import { priceVaries, valuesOnSale } from "@/lib/product-variants";
import { stockOf } from "@/lib/stock";
import { getStoreProducts, type StoreInfo, type StoreProduct } from "@/lib/store-api";
import { getStoreSlugClient } from "@/lib/store-slug";
import { sectionOf, type SectionLink } from "@/lib/theme-sections";
import { trackAddToCart } from "@/lib/tracking";
import type { HomeProduct, HomeSection } from "../../HomeContent";
import { BoxIcon, ChevronRightIcon, CloseIcon, InstagramIcon, PlusIcon, TelegramIcon } from "../../icons/ShopIcons";
import { productDetail } from "../motion";
import { categoryHref, focus } from "../parts";
import { pill, Track } from "./dovon-blocks";
import { useLeft } from "./shabnam-until";

// The blocks of Dovon's home page that stand on what the owner fills in
// (lib/theme-sections), after Shopify's Taiga demo: a product's features as
// dots that open a window, customers' words, a set with dots on its picture,
// the end of a sale, a department's description, people who tried the goods.
// Without the owner's own content a live shop has none of them and its page is
// as it was. The owner's preview shows samples that say so: they hold a place
// and claim nothing (no praise, no stars, no running clock).
// Paint: app/soha/dovon-sections.css.

type Info = Pick<StoreInfo, "sections" | "samples"> | null | undefined;
const NONE: HomeProduct[] = [];

export type FeatureSection = {
  kicker?: string; title?: string; text?: string; picture?: string;
  points?: { x: number; y: number; label: string; picture?: string; text?: string }[];
  button?: string; link?: SectionLink; button2?: string; link2?: SectionLink;
};
export type ReviewsSection = {
  items?: { name: string; place?: string; stars?: number; heading?: string; text: string; picture?: string; product?: string; product2?: string; product3?: string }[];
};
export type SetSection = { title?: string; text?: string; picture?: string; items?: { product?: string; count?: number; x?: number; y?: number }[] };
export type OfferSection = { title?: string; until?: string };
export type ChapterSection = { category?: string; kicker?: string; title?: string; text?: string; picture?: string; video?: string };
export type ExpertsSection = {
  title?: string; text?: string;
  items?: { name: string; note?: string; picture?: string; instagram?: SectionLink; youtube?: SectionLink; tiktok?: SectionLink; telegram?: SectionLink }[];
};

const WORDS = {
  uz: {
    note: "Namuna: xaridorga koʻrinmaydi",
    reviewsNote: "Namuna: haqiqiy izoh emas, xaridorga koʻrinmaydi",
    offerNote: "Namuna: chegirma haqiqiy emas, tugash sanasi qoʻyilmagan. Xaridorga koʻrinmaydi",
    reviews: "Mijozlar izohlari", stars: "5 dan {n} baho", about: "Izoh shu mahsulot haqida", also: "Shu izohda yana", more: "Yana {n} ta mahsulot", details: "Batafsil", pick: "Variantli mahsulot hisobga kirmadi, uni oʻz sahifasidan tanlang",
  },
  ru: {
    note: "Образец: покупатели его не видят",
    reviewsNote: "Образец: это не настоящий отзыв, покупатели его не видят",
    offerNote: "Образец: скидка не настоящая, дата окончания не задана. Покупатели этого не видят",
    reviews: "Отзывы покупателей", stars: "Оценка {n} из 5", about: "Отзыв об этом товаре", also: "Также в этом отзыве", more: "Ещё товаров: {n}", details: "Подробнее", pick: "Товар с вариантами в сумму не входит, выберите его на его странице",
  },
  en: {
    note: "Sample: shoppers do not see it",
    reviewsNote: "Sample: not a real review, shoppers do not see it",
    offerNote: "Sample: not a real sale, no end date is set. Shoppers do not see it",
    reviews: "Customer reviews", stars: "{n} out of 5", about: "Reviewed product", also: "Also in this review", more: "{n} more products", details: "Read more", pick: "The product with options is not in the sum, choose it on its page",
  },
};
const useWords = () => WORDS[useTranslations().locale];
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const inside = (n: unknown): n is number => typeof n === "number" && n >= 0 && n <= 100;

/**
 * The owner's section. Its sample stands only in the preview of a shop with
 * nothing on sale: these blocks take the place of ones made of the shop's own
 * goods, and a stranger's must not.
 */
export function ownOrEmpty<T extends object>(info: Info, key: string): (T & { sample?: boolean }) | null {
  const s = sectionOf<T>(info, key);
  return s?.sample && !info?.samples?.empty ? null : s;
}

/** Where a setting's link leads; null for what is neither a page of the shop nor a web page. */
function hrefOf(link: SectionLink | undefined): string | null {
  const value = link?.value?.trim();
  if (!link || !value) return null;
  if (link.type === "product") return `/products/${encodeURIComponent(value)}`;
  if (link.type === "category") return categoryHref(value);
  return /^(https?:\/\/|\/(?!\/))/i.test(value) ? value : null;
}

function Go({ href, className, children, label }: { href: string; className: string; children: ReactNode; label?: string }) {
  return href.startsWith("/") ? (
    <Link href={href} className={className} aria-label={label}>{children}</Link>
  ) : (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className} aria-label={label}>{children}</a>
  );
}

function Note({ on, children }: { on?: boolean; children: ReactNode }) {
  return on ? <p className="dovon-sample">{children}</p> : null;
}

/** An empty line starts a new paragraph. */
function Paragraphs({ text }: { text: string }) {
  return text.split(/\n\s*\n/).map((p, i) => <p key={i} className="whitespace-pre-line break-words">{p}</p>);
}

function toHome(p: StoreProduct): HomeProduct {
  const price = Math.round(parseFloat(String(p.priceOut)) || 0);
  return {
    id: p.id, name: p.name, price, image: p.image ?? undefined, quantity: p.quantity, quantityType: p.quantityType,
    preorder: p.preorder === true, leadTime: p.leadTime?.trim() || null, hasOptions: optionGroups(p.options).length > 0,
    priceFrom: priceVaries(p.variants), oldPrice: toOldPrice(p.oldPrice, price), isNew: p.isNew === true, popular: p.popular === true,
    categoryId: p.categoryId, optionValues: valuesOnSale(p, optionGroups(p.options)[0]),
  };
}

/** The products a section names: those already on the page, the rest asked for. One that is gone stays out. */
function useGoods(ids: (string | undefined)[], known: HomeProduct[]): Map<string, HomeProduct> {
  const [asked, setAsked] = useState<Record<string, HomeProduct>>({});
  const here = new Map(known.map((p) => [p.id, p]));
  const missing = [...new Set(ids)].filter((id): id is string => Boolean(id) && !here.has(id!)).join(" ");
  useEffect(() => {
    if (!missing) return;
    let live = true;
    void Promise.all(missing.split(" ").map(productDetail)).then((list) => {
      if (live) setAsked(Object.fromEntries(list.flatMap((p) => (p ? [[p.id, toHome(p)]] : []))));
    });
    return () => {
      live = false;
    };
  }, [missing]);
  return new Map([...Object.entries(asked), ...here]);
}

// ── A product's features ────────────────────────────────────────────────────

type Point = NonNullable<FeatureSection["points"]>[number];

/** The window: a picture and words for each dot, one beside the other; arrows, a swipe or the arrow keys turn them. */
function PointsWindow({ points, at, onAt, onClose }: { points: Point[]; at: number | null; onAt: (i: number) => void; onClose: () => void }) {
  const { t } = useTranslations();
  const box = useRef<HTMLDialogElement>(null);
  const row = useRef<HTMLUListElement>(null);
  const open = at !== null;
  const place = useRef(0);
  const still = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Whether the row is moved by the shopper's hand; its own turns know where they go.
  const hand = useRef(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (!open) {
      if (el.open) el.close();
      return;
    }
    if (!el.open) {
      el.showModal();
      place.current = -1;
    }
    const list = row.current;
    if (!list || place.current === at) return;
    hand.current = false;
    clearTimeout(still.current);
    list.scrollTo({ left: at * list.clientWidth, behavior: place.current === -1 || calm() ? "instant" : "smooth" });
    place.current = at;
  }, [open, at]);
  const go = (way: 1 | -1) => at !== null && onAt((at + way + points.length) % points.length);
  return (
    <dialog
      ref={box}
      className="dovon-points"
      aria-label={at !== null ? points[at]?.label : undefined}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => {
        if (points.length < 2) return;
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        go(e.key === "ArrowRight" ? 1 : -1);
      }}
    >
      <div className="dovon-points-panel">
        <button type="button" onClick={onClose} aria-label={t("common.close")} className={`dovon-points-close ${focus}`}>
          <CloseIcon className="h-6 w-6" strokeWidth={2} />
        </button>
        <ul
          ref={row}
          className="no-scrollbar"
          onTouchStart={() => {
            hand.current = true;
          }}
          onWheel={() => {
            hand.current = true;
          }}
          onScroll={(e) => {
            // A swipe: where it comes to rest counts, not what it passes.
            if (!hand.current) return;
            const el = e.currentTarget;
            clearTimeout(still.current);
            still.current = setTimeout(() => {
              const rest = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
              if (!hand.current || !box.current?.open || rest === place.current) return;
              place.current = rest;
              onAt(rest);
            }, 150);
          }}
        >
          {points.map((p, i) => (
            <li key={i} inert={i !== at} data-plain={!p.picture || undefined}>
              {p.picture && <img src={p.picture} alt="" loading="lazy" decoding="async" />}
              <div tabIndex={0} role="group" aria-label={p.label} className="dovon-points-words">
                <h3 className="dovon-title">{p.label}</h3>
                {p.text && <Paragraphs text={p.text} />}
              </div>
            </li>
          ))}
        </ul>
      </div>
      {points.length > 1 && (
        <>
          <button type="button" onClick={() => go(-1)} aria-label={t("home.outfitPrev")} className={`dovon-points-arrow ${focus}`} data-side="back">
            <ChevronRightIcon className="h-6 w-6 rotate-180" strokeWidth={2} />
          </button>
          <button type="button" onClick={() => go(1)} aria-label={t("home.outfitNext")} className={`dovon-points-arrow ${focus}`}>
            <ChevronRightIcon className="h-6 w-6" strokeWidth={2} />
          </button>
        </>
      )}
    </dialog>
  );
}

const featureOf = (info: Info) => {
  const s = ownOrEmpty<FeatureSection>(info, "feature");
  return s?.picture && s.title ? s : null;
};
/** Whether the shop has its own; then it stands in place of the product the page would pick. */
export const hasFeature = (info: Info) => featureOf(info) !== null;

export function FeaturePoints({ info }: { info: Info }) {
  const words = useWords();
  const [at, setAt] = useState<number | null>(null);
  const s = featureOf(info);
  if (!s) return null;
  const points = (s.points ?? []).filter((p) => p.label && inside(p.x) && inside(p.y)).slice(0, 6);
  // A dot with nothing behind it is only a label.
  const told = points.filter((p) => p.text || p.picture);
  const ways = [[s.button, hrefOf(s.link)], [s.button2, hrefOf(s.link2)]].filter((w): w is [string, string] => Boolean(w[0] && w[1]));
  return (
    <section aria-labelledby="home-feature" data-rise="" className="dovon-feature dovon-feature--own">
      <div className="dovon-feature-words">
        {s.kicker && <p className="dovon-kicker">{s.kicker}</p>}
        <h2 id="home-feature" className="dovon-title break-words">{s.title}</h2>
        {s.text && <div className="dovon-say"><Paragraphs text={s.text} /></div>}
        {ways.length > 0 && (
          <div className="dovon-feature-ways">
            {ways.map(([label, href], i) => (
              <Go key={i} href={href} className={`${pill} ${i === 0 && ways.length > 1 ? "dovon-btn--line" : ""}`}>
                <span className="truncate">{label}</span>
              </Go>
            ))}
          </div>
        )}
        <Note on={s.sample}>{words.note}</Note>
      </div>
      <div className="dovon-feature-photo">
        <div className="dovon-dotted">
          <img src={s.picture} alt="" loading="lazy" decoding="async" />
          {points.map((p, i) => {
            const side = p.x < 22 || (p.x >= 50 && p.x <= 78) ? "right" : "left";
            const n = told.indexOf(p);
            const inner = (
              <>
                <span className="dovon-dot"><PlusIcon className="h-6 w-6" strokeWidth={1.5} /></span>
                <span className="dovon-point-label">{p.label}</span>
              </>
            );
            const at = { left: `${p.x}%`, top: `${p.y}%` };
            return n < 0 ? (
              <span key={i} className="dovon-point" data-side={side} style={at}>{inner}</span>
            ) : (
              <button key={i} type="button" aria-haspopup="dialog" aria-label={`${words.details}: ${p.label}`} onClick={() => setAt(n)} className={`dovon-point ${focus}`} data-side={side} style={at}>
                {inner}
              </button>
            );
          })}
        </div>
      </div>
      {told.length > 0 && <PointsWindow points={told} at={at} onAt={setAt} onClose={() => setAt(null)} />}
    </section>
  );
}

// ── Customers' words ────────────────────────────────────────────────────────

const STAR = "M10 1.600l2.580 5.420 5.920.8-4.330 4.130 1.070 5.900L10 14.960l-5.240 2.890 1.070-5.900L1.500 7.820l5.920-.8z";
function Stars({ n, label }: { n: number; label?: string }) {
  return (
    <span className="dovon-stars" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} viewBox="0 0 20 20" data-on={i <= n || undefined} aria-hidden><path d={STAR} /></svg>
      ))}
    </span>
  );
}

function Face({ picture, name }: { picture?: string; name: string }) {
  return picture ? <img src={picture} alt="" loading="lazy" decoding="async" className="dovon-face" /> : <span aria-hidden className="dovon-face">{name.trim().charAt(0).toUpperCase()}</span>;
}

/** The goods a review is about: the first one, and the others under a number. */
function Reviewed({ goods }: { goods: HomeProduct[] }) {
  const words = useWords();
  const [open, setOpen] = useState(false);
  const rest = goods.length - 1;
  if (goods.length === 0) return null;
  return (
    <div className="dovon-reviewed" data-more={(rest > 0 && !open) || undefined}>
      {(open ? goods : goods.slice(0, 1)).map((p, i) => (
        <Link key={p.id} href={`/products/${p.id}`} className={`dovon-reviewed-one ${focus}`}>
          {p.image ? <img src={p.image} alt="" loading="lazy" decoding="async" /> : <span className="dovon-noimg"><BoxIcon className="h-5 w-5" /></span>}
          <span>
            <small>{i === 0 ? words.about : words.also}</small>
            <b className="line-clamp-1">{p.name}</b>
          </span>
        </Link>
      ))}
      {rest > 0 && !open && (
        <button type="button" onClick={() => setOpen(true)} aria-label={words.more.replace("{n}", String(rest))} className={focus}>
          <span>+{rest}</span>
        </button>
      )}
    </div>
  );
}

export function Reviews({ info, known = NONE, about }: { info: Info; known?: HomeProduct[]; about?: string[] }) {
  const words = useWords();
  const s = sectionOf<ReviewsSection>(info, "reviews");
  const items = (s?.items ?? [])
    .filter((r) => r.name && r.text)
    // Under a product only what was written about it; the sample is about none, it shows the place.
    .filter((r) => !about || s?.sample || [r.product, r.product2, r.product3].some((id) => id && about.includes(id)))
    .slice(0, 12);
  const goods = useGoods(items.flatMap((r) => [r.product, r.product2, r.product3]), known);
  if (!s || items.length === 0) return null;
  return (
    <section aria-label={words.reviews} data-rise="" className="dovon-voices" data-few={items.length < 2 || undefined}>
      <Track>
        {items.map((r, i) => {
          const stars = typeof r.stars === "number" ? Math.min(5, Math.max(1, Math.round(r.stars))) : 0;
          return (
            <li key={i}>
              <figure className="dovon-voice">
                {(stars > 0 || s.sample) && <Stars n={stars} label={stars ? words.stars.replace("{n}", String(stars)) : undefined} />}
                {r.heading && <h3 className="dovon-voice-title break-words">{r.heading}</h3>}
                <blockquote><Paragraphs text={r.text} /></blockquote>
                <figcaption>
                  <div className="dovon-who">
                    <Face picture={r.picture} name={r.name} />
                    <p>
                      <b>{r.name}</b>
                      {r.place && <span> – {r.place}</span>}
                    </p>
                  </div>
                  <Reviewed goods={[...new Set([r.product, r.product2, r.product3])].flatMap((id) => (id && goods.get(id)) || [])} />
                </figcaption>
              </figure>
            </li>
          );
        })}
      </Track>
      <Note on={s.sample}>{words.reviewsNote}</Note>
    </section>
  );
}

// ── A set ───────────────────────────────────────────────────────────────────

const setOf = (info: Info) => {
  const s = ownOrEmpty<SetSection>(info, "set");
  return s?.picture && s.title && s.items?.some((i) => i.product) ? s : null;
};
/** Whether the shop put a set together; then it stands in place of the first department's. */
export const hasSet = (info: Info) => setOf(info) !== null;

/**
 * The owner's set: a picture with a numbered dot on each product, and the
 * products with how many of each. The sum is the sum of the cards' prices, as
 * the order counts it, and a saving is only the goods' own markdown.
 */
export function ReadySet({ info, known }: { info: Info; known: HomeProduct[] }) {
  const { t } = useTranslations();
  const { parts, partsFrom } = usePrice();
  const words = useWords();
  const cart = useCart();
  const [lit, setLit] = useState<string | null>(null);
  const s = setOf(info);
  const items = (s?.items ?? []).slice(0, 6);
  const goods = useGoods(items.map((i) => i.product), known);
  const seen = new Set<string>();
  const rows = items.flatMap((i) => {
    const p = i.product ? goods.get(i.product) : undefined;
    if (!p || seen.has(p.id)) return [];
    seen.add(p.id);
    return [{ ...i, p, count: Math.min(9, Math.max(1, Math.round(i.count ?? 1))) }];
  });
  if (!s || rows.length === 0) return null;
  // What can go straight to the cart: no choice to make, a price, and enough of it.
  const ready = rows.filter(({ p, count }) => !p.hasOptions && p.price > 0 && !stockOf(p.quantity, p.preorder).soldOut && stockOf(p.quantity, p.preorder).max >= count);
  const pieces = ready.reduce((n, r) => n + r.count, 0);
  const sum = ready.reduce((n, r) => n + r.p.price * r.count, 0);
  const before = ready.reduce((n, r) => n + (r.p.oldPrice && r.p.oldPrice > r.p.price ? r.p.oldPrice : r.p.price) * r.count, 0);
  const total = parts(sum);
  const held = ready.every(({ p, count }) => cart.some((l) => l.id === p.id && l.qty >= count));
  const addAll = () => {
    for (const { p, count } of ready) {
      const had = getCart().find((l) => l.id === p.id)?.qty ?? 0;
      if (had >= count) continue;
      setLineQty(p.id, count, p.price);
      trackAddToCart({ id: p.id, name: p.name, price: p.price }, count - had);
    }
  };
  return (
    <section aria-labelledby="home-set" data-rise="" className="dovon-look dovon-set">
      <div className="dovon-dotted dovon-set-photo">
        <img src={s.picture} alt="" loading="lazy" decoding="async" />
        {rows.map(({ p, x, y }, i) =>
          inside(x) && inside(y) ? (
            <Link
              key={p.id}
              href={`/products/${p.id}`}
              aria-label={`${i + 1}. ${p.name}`}
              className={`dovon-point ${focus}`}
              style={{ left: `${x}%`, top: `${y}%` }}
              onPointerEnter={() => setLit(p.id)}
              onPointerLeave={() => setLit(null)}
              onFocus={() => setLit(p.id)}
              onBlur={() => setLit(null)}
            >
              <span className="dovon-dot">{i + 1}</span>
            </Link>
          ) : null,
        )}
      </div>
      <div className="dovon-look-side">
        <h2 id="home-set" className="dovon-title break-words">{s.title}</h2>
        {s.text && <div className="dovon-say"><Paragraphs text={s.text} /></div>}
        <div className="dovon-look-panel">
          {before > sum && <p className="dovon-look-save">−{formatAmount(before - sum)} {total.suffix}</p>}
          <ol className="dovon-look-rows">
            {rows.map(({ p, count }) => {
              const price = p.priceFrom ? partsFrom(p.price) : parts(p.price, p.quantityType);
              return (
                <li key={p.id} data-lit={lit === p.id || undefined}>
                  <Link href={`/products/${p.id}`} className={`dovon-set-row ${focus}`}>
                    {p.image ? <img src={p.image} alt="" loading="lazy" decoding="async" /> : <span className="dovon-noimg"><BoxIcon className="h-6 w-6" /></span>}
                    <span>
                      <b className="line-clamp-2">{p.name}</b>
                      <span className="dovon-set-price">
                        {count > 1 && <strong>{count} ×</strong>} {price.amount} {price.suffix}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
          {ready.length > 0 && (
            <>
              <p className="dovon-look-sum">
                <span>{t("cartBar.items").replace("{count}", String(pieces))}</span>
                <span>
                  {before > sum && <s>{formatAmount(before)}</s>}{" "}
                  <span data-sale={before > sum || undefined} className="whitespace-nowrap">{total.amount} {total.suffix}</span>
                </span>
              </p>
              {held ? (
                <Link href="/cart" className={`${pill} w-full`}>{t("cartBar.open")}</Link>
              ) : (
                <button type="button" onClick={addAll} className={`${pill} w-full`}>{t("product.addToCart")}</button>
              )}
            </>
          )}
          {rows.some((r) => r.p.hasOptions) && <p className="dovon-set-pick">{words.pick}</p>}
          <Note on={s.sample}>{words.note}</Note>
        </div>
      </div>
    </section>
  );
}

// ── The end of a sale ───────────────────────────────────────────────────────

/**
 * What stands over the markdowns: the owner's line and the time left to the
 * day they set, else the deepest markdown as a figure. No date, or one gone
 * by: no clock. A sample's clock stands at nought, it counts to nothing.
 */
export function OfferHead({ info, figure, sample }: { info: Info; figure: string | null; sample: boolean }) {
  const { t } = useTranslations();
  const words = useWords();
  const s = ownOrEmpty<OfferSection>(info, "offer");
  const left = useLeft(s?.until, false);
  const units = left ? (left.units[0][1] > 0 || !left.ready ? left.units : left.units.slice(1)) : s?.sample ? (["countHours", "countMinutes", "countSeconds"] as const).map((k): [string, number] => [t(`home.${k}`), 0]) : null;
  return (
    <>
      <div className="dovon-offer-head" data-clock={units ? "" : undefined}>
        <h2 id="home-deals" className="dovon-title dovon-title--l break-words">
          {s?.title || t("home.deals")}
          {units && figure && <span className="dovon-offer-less">{figure}</span>}
        </h2>
        {units ? (
          <div className="dovon-clock" data-ready={!left || left.ready || undefined}>
            <div aria-hidden style={{ gridTemplateColumns: `repeat(${units.length}, minmax(0, 1fr))` }} data-four={units.length > 3 || undefined}>
              {units.map(([label, n]) => (
                <span key={label}>
                  <b>{String(n).padStart(2, "0")}</b>
                  <small>{label}</small>
                </span>
              ))}
            </div>
            {/* The day, said once, in place of numbers that change every second. */}
            {left?.day && <p className="sr-only">{t("home.countUntil").replace("{date}", left.day)}</p>}
          </div>
        ) : (
          figure && <p className="dovon-offer-figure">{figure}</p>
        )}
      </div>
      <Note on={sample}>{words.offerNote}</Note>
    </>
  );
}

// ── A department's words ────────────────────────────────────────────────────

/** The department the owner wrote about, with its goods: from the page, or asked for when it has no shelf there. */
export function useChapter(info: Info, categories: { id: string; name: string }[], sections: HomeSection[]): { words: ChapterSection & { sample?: boolean }; section: HomeSection } | null {
  const s = ownOrEmpty<ChapterSection>(info, "chapter");
  const id = s?.category;
  const here = sections.find((x) => x.id === id);
  const name = categories.find((c) => c.id === id)?.name;
  const [asked, setAsked] = useState<HomeSection | null>(null);
  const ask = id && name && !here ? id : null;
  useEffect(() => {
    if (!ask) return;
    let live = true;
    getStoreProducts({ category: ask, limit: 8, slug: getStoreSlugClient() })
      .then((r) => live && setAsked({ id: ask, name: "", products: r.products.map(toHome).filter((p) => !stockOf(p.quantity, p.preorder).soldOut) }))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [ask]);
  if (!s || !name) return null;
  const section = here ?? (asked && asked.id === id && asked.products.length > 0 ? { ...asked, name } : null);
  return section && { words: s, section };
}

export function ChapterHead({ id, name, href, words: s }: { id: string; name: string; href: string; words: ChapterSection & { sample?: boolean } }) {
  const { t } = useTranslations();
  const words = useWords();
  return (
    <div className="dovon-chapter-head">
      {s.kicker && <p className="dovon-kicker">{s.kicker}</p>}
      <h2 id={id} className="dovon-title dovon-title--l break-words">{s.title || name}</h2>
      <div className="dovon-say">
        {s.text && <Paragraphs text={s.text} />}
        <Link href={href} aria-label={`${t("home.seeAll")}: ${name}`} className={`dovon-link ${focus}`}>{t("home.seeAll")}</Link>
      </div>
      <Note on={s.sample}>{words.note}</Note>
    </div>
  );
}

// ── People who tried the goods ──────────────────────────────────────────────

const YoutubeIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} aria-hidden className="h-5 w-5"><rect x="2.500" y="5.500" width="19" height="13" rx="4" /><path d="M10.300 9.300v5.400l4.500-2.700z" strokeLinejoin="round" /></svg>
);
const TiktokIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="h-5 w-5"><path d="M13.500 3.500v12a3.700 3.700 0 1 1-3.700-3.700M13.500 4c.3 2.700 2.200 4.500 5 4.700" /></svg>
);
const PLACES = [
  ["instagram", "Instagram", <InstagramIcon key="i" className="h-5 w-5" />],
  ["youtube", "YouTube", <YoutubeIcon key="y" />],
  ["tiktok", "TikTok", <TiktokIcon key="t" />],
  ["telegram", "Telegram", <TelegramIcon key="g" className="h-5 w-5" />],
] as const;

export function Experts({ info }: { info: Info }) {
  const words = useWords();
  const s = sectionOf<ExpertsSection>(info, "experts");
  const items = (s?.items ?? []).filter((x) => x.name).slice(0, 8);
  if (!s?.title || items.length === 0) return null;
  return (
    <section aria-labelledby="home-experts" data-rise="" className="dovon-experts">
      <h2 id="home-experts" className="dovon-title dovon-title--l break-words">{s.title}</h2>
      {s.text && <div className="dovon-say"><Paragraphs text={s.text} /></div>}
      <ul>
        {items.map((x, i) => (
          <li key={i}>
            <Face picture={x.picture} name={x.name} />
            <h3>{x.name}</h3>
            {x.note && <p>{x.note}</p>}
            <div>
              {PLACES.map(([key, label, icon]) => {
                const link = x[key], href = link?.type === "url" ? hrefOf(link) : null;
                // A sample has nobody to lead to: its icons only show where they stand.
                if (s.sample) return link ? <span key={key} aria-hidden>{icon}</span> : null;
                return href ? <Go key={key} href={href} label={`${x.name}: ${label}`} className={focus}>{icon}</Go> : null;
              })}
            </div>
          </li>
        ))}
      </ul>
      <Note on={s.sample}>{words.note}</Note>
    </section>
  );
}

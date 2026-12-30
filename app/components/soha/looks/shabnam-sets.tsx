"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */

import Link from "@/app/components/ShopLink";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { usePrice } from "@/hooks/usePrice";
import { useTranslations } from "@/hooks/useTranslations";
import { cartLineKey, getCart, lineKey, setLineQty, useCart } from "@/lib/cart-store";
import { toAmount } from "@/lib/format";
import { toOldPrice } from "@/lib/product-badges";
import { optionGroups, type OptionChoice, type OptionGroup } from "@/lib/product-options";
import { canPick, pickValue, pickedVariant, toVariants, type Picked, type ProductVariant } from "@/lib/product-variants";
import { stockOf } from "@/lib/stock";
import { getStoreProducts, type StoreInfo, type StoreProduct } from "@/lib/store-api";
import { getStoreSlugClient } from "@/lib/store-slug";
import { sectionOf } from "@/lib/theme-sections";
import { trackAddToCart } from "@/lib/tracking";
import type { HomeProduct, HomeSection } from "../../HomeContent";
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon, MinusIcon, PlusIcon } from "../../icons/ShopIcons";
import { productDetail } from "../motion";
import { categoryHref, focus } from "../parts";
import { Rise, Title } from "./shabnam-bits";
import { Clock, useLeft } from "./shabnam-until";

// Three blocks after the clip, after Eurus's: a set put together in steps, a
// sale with its last day, and a ready set. Each reads one object of settings
// (lib/theme-sections) and is not there without it.
//
// Money: an order is charged the cards' own prices (store.service.ts,
// assertOrderable), so every total here is their plain sum. A percentage for
// buying more is worked out nowhere in KPOS: it is drawn only in the sample of
// the owner's preview, marked as a demo, and never taken off a total. The old
// price and "you save" come from the cards' own markdowns, which are charged.

type Link_ = { type: "product" | "category" | "url"; value: string };

export type BundleSection = {
  title?: string;
  text?: string;
  /** `need`: how many of the step an order must hold, 1 unless set; 0 = may be skipped. Goods: the ones named, else the category's. */
  steps?: { name: string; need?: number; category?: string; product1?: string; product2?: string; product3?: string }[];
  /** Sample only: see "Money" above. */
  demoTiers?: { count: number; percent: number }[];
};
export type FlashSection = { title?: string; text?: string; until?: string; button?: string; link?: Link_ };
export type SetSection = {
  title?: string;
  picture?: string;
  until?: string;
  untilTitle?: string;
  untilText?: string;
  items?: { product: string; label?: string }[];
  /** Sample only. */
  demoPercent?: number;
};

const MOST_STEPS = 4;
const MOST_IN_STEP = 12;
const MOST_ITEMS = 6;

// ── Goods ──────────────────────────────────────────────────────────────────

type Good = {
  id: string;
  name: string;
  image: string | null;
  text: string;
  price: number;
  old: number | null;
  type: string | null;
  quantity: number;
  preorder: boolean;
  groups: OptionGroup[];
  variants: ProductVariant[] | null;
};

function toGood(p: StoreProduct): Good {
  const price = Math.round(toAmount(p.priceOut));
  return {
    id: p.id,
    name: p.name,
    image: p.image ?? p.images?.[0] ?? null,
    text: p.description?.trim() ?? "",
    price,
    old: toOldPrice(p.oldPrice, price),
    type: p.quantityType,
    quantity: p.quantity,
    preorder: p.preorder === true,
    groups: optionGroups(p.options),
    variants: toVariants(p.variants),
  };
}

const sold = (g: Good) => g.price > 0 && !stockOf(g.quantity, g.preorder).soldOut;
const named = async (ids: string[]) => (await Promise.all(ids.map(productDetail))).filter((p): p is StoreProduct => p !== null).map(toGood);

/** The goods of each list, once they are here; null until then. Failed or deleted ones are left out. */
function useGoods(lists: { ids: string[]; category?: string }[]): Good[][] | null {
  const key = JSON.stringify(lists);
  const [got, setGot] = useState<{ key: string; goods: Good[][] } | null>(null);
  useEffect(() => {
    let here = true;
    const jobs = (JSON.parse(key) as typeof lists).map(({ ids, category }) =>
      ids.length > 0
        ? named(ids)
        : category
          ? getStoreProducts({ category, limit: MOST_IN_STEP, slug: getStoreSlugClient() }).then(
              (r) => r.products.map(toGood),
              () => [],
            )
          : Promise.resolve([]),
    );
    void Promise.all(jobs).then((goods) => here && setGot({ key, goods }));
    return () => {
      here = false;
    };
  }, [key]);
  return got?.key === key ? got.goods : null;
}

/** The first value of each group that can be bought. */
function firstPicks(g: Good): Picked {
  let picked: Picked = {};
  for (const group of g.groups) {
    const value = g.variants ? group.values.find((v) => canPick(g.variants!, g.groups, picked, group.name, v, g.preorder)) : group.values[0];
    if (value) picked = { ...picked, [group.name]: value };
  }
  return picked;
}

function repick(g: Good, picked: Picked, group: string, value: string): Picked {
  if (!g.variants) return { ...picked, [group]: value };
  const next = pickValue(g.variants, g.groups, picked, group, value, g.preorder);
  // A later group the change emptied takes its first value that fits.
  for (const later of g.groups) {
    if (next[later.name]) continue;
    const fits = later.values.find((v) => canPick(g.variants!, g.groups, next, later.name, v, g.preorder));
    if (fits) next[later.name] = fits;
  }
  return next;
}

const canChoose = (g: Good, picked: Picked, group: string, value: string) => !g.variants || canPick(g.variants, g.groups, picked, group, value, g.preorder);

/** What goes in the cart for a product with these choices; null when that size is not sold. As on the product's own page. */
type Piece = { key: string; id: string; options?: OptionChoice[]; name: string; choice: string; image: string | null; price: number; old: number | null; type: string | null; max: number };

function pieceOf(g: Good, picked: Picked): Piece | null {
  const size = g.variants ? pickedVariant(g.variants, picked) : null;
  if (g.variants && !size) return null;
  const stock = stockOf(size ? size.quantity : g.quantity, g.preorder);
  const price = size ? size.price : g.price;
  if (stock.soldOut || price <= 0) return null;
  const options = !size && g.groups.length > 0 ? g.groups.map((x) => ({ name: x.name, value: picked[x.name] })) : undefined;
  const id = size?.id ?? g.id;
  const was = size ? size.oldPrice : g.old;
  return {
    key: lineKey(id, options),
    id,
    options,
    name: g.name,
    choice: g.groups.map((x) => picked[x.name]).join(" · "),
    image: size?.image ?? g.image,
    price,
    old: was && was > price ? was : null,
    type: g.type,
    max: stock.max,
  };
}

/** On top of what the cart holds, never more than is left. Returns how many went in. */
function putAll(list: { piece: Piece; count: number }[]): number {
  let put = 0;
  for (const { piece, count } of list) {
    const has = getCart().find((l) => cartLineKey(l) === piece.key)?.qty ?? 0;
    const more = Math.min(count, piece.max - has);
    if (more <= 0) continue;
    setLineQty(piece.id, has + more, piece.price, piece.options);
    trackAddToCart({ id: piece.id, name: piece.name, price: piece.price }, more);
    put += more;
  }
  return put;
}

function sumOf(list: { piece: Piece; count: number }[]) {
  let now = 0;
  let was = 0;
  for (const { piece, count } of list) {
    now += piece.price * count;
    was += (piece.old ?? piece.price) * count;
  }
  return { now, was };
}

/** The plain sum, and next to it what the cards' own markdowns took off. */
function Total({ list }: { list: { piece: Piece; count: number }[] }) {
  const { t } = useTranslations();
  const { format } = usePrice();
  const { now, was } = sumOf(list);
  return (
    <p className="shabnam-sum" aria-live="polite">
      <span>{t("shabnam.setTotal")}</span>
      <b>{format(now)}</b>
      {was > now && (
        <>
          <s>
            <span className="sr-only">{t("product.oldPrice")}: </span>
            {format(was)}
          </s>
          <i>{t("shabnam.setSave").replace("{sum}", format(was - now))}</i>
        </>
      )}
    </p>
  );
}

function Done({ count }: { count: number | null }) {
  const { t } = useTranslations();
  return (
    <p role="status" className="shabnam-set-done">
      {count !== null && (
        <>
          {count > 0 ? t("shabnam.setDone").replace("{n}", String(count)) : t("product.maxReached")}{" "}
          <Link href="/cart" className={focus}>
            {t("cartBar.open")}
          </Link>
        </>
      )}
    </p>
  );
}

// ── The set put together in steps ──────────────────────────────────────────

/** A pressed button that is about to be replaced hands the keyboard to what takes its place. */
function handFocus(from: HTMLElement, box: string, to: string) {
  const place = from.closest(box);
  requestAnimationFrame(() => place?.querySelector<HTMLElement>(to)?.focus({ preventScroll: true }));
}

function BundleTile({ good, left, count, onCount }: { good: Good; left: (piece: Piece) => number; count: (piece: Piece) => number; onCount: (piece: Piece, count: number) => void }) {
  const { t } = useTranslations();
  const { format } = usePrice();
  const [picked, setPicked] = useState(() => firstPicks(good));
  const piece = pieceOf(good, picked);
  const n = piece ? count(piece) : 0;
  const more = piece ? left(piece) : 0;
  const image = piece?.image ?? good.image;
  return (
    <li className="shabnam-mix-item">
      <Link href={`/products/${good.id}`} className={`shabnam-mix-photo ${focus}`} aria-label={good.name}>
        {image ? <img src={image} alt="" loading="lazy" decoding="async" /> : <span>{t("product.noPhoto")}</span>}
      </Link>
      <h3 className="line-clamp-2 break-words">{good.name}</h3>
      <p className="shabnam-price" data-sale={piece?.old ? true : undefined}>
        <span className="whitespace-nowrap">{format(piece?.price ?? good.price, good.type)}</span>
        {piece?.old && <s className="whitespace-nowrap">{format(piece.old)}</s>}
      </p>
      {good.groups.map((group) => (
        <div key={group.name} role="radiogroup" aria-label={`${group.name}: ${good.name}`} className="shabnam-mix-group">
          <span aria-hidden>{group.name}</span>
          <div>
            {group.values.map((v) => (
              <label key={v}>
                <input type="radio" name={`mix-${good.id}-${group.name}`} checked={picked[group.name] === v} disabled={!canChoose(good, picked, group.name, v)} onChange={() => setPicked(repick(good, picked, group.name, v))} />
                <span>{v}</span>
              </label>
            ))}
          </div>
        </div>
      ))}
      <div className="shabnam-mix-act">
        {n > 0 && piece ? (
          <div role="group" aria-label={`${t("cart.quantity")}: ${good.name}`}>
            <button type="button" aria-label={t("cart.decrease")} onClick={(e) => (n === 1 && handFocus(e.currentTarget, ".shabnam-mix-act", "button:enabled"), onCount(piece, n - 1))} className={focus}>
              <MinusIcon className="h-4 w-4" strokeWidth={1.4} />
            </button>
            <span aria-live="polite">{n}</span>
            <button type="button" aria-label={t("cart.increase")} disabled={more < 1} onClick={() => onCount(piece, n + 1)} className={focus}>
              <PlusIcon className="h-4 w-4" strokeWidth={1.4} />
            </button>
          </div>
        ) : (
          <button type="button" aria-label={`${t("shabnam.setAdd")}: ${good.name}`} disabled={more < 1} onClick={(e) => piece && (handFocus(e.currentTarget, ".shabnam-mix-act", "button:last-child:enabled, button:enabled:not(:has(~ button:enabled))"), onCount(piece, 1))} className={`shabnam-mix-add ${focus}`}>
            {piece && more < 1 ? t("product.maxReached") : t("shabnam.setAdd")}
          </button>
        )}
      </div>
    </li>
  );
}

type Chosen = { step: number; piece: Piece; count: number };

/** The demo's scale of percentages: how far along the count is. Not worked out in the cart, and says so. */
function DemoTiers({ tiers, count }: { tiers: { count: number; percent: number }[]; count: number }) {
  const { t } = useTranslations();
  const next = tiers.find((x) => count < x.count);
  const at = tiers.filter((x) => count >= x.count).length;
  const from = at > 0 ? tiers[at - 1].count : 0;
  // The marks stand in the middle of equal cells.
  const share = next ? (Math.max(0, at - 0.5) + ((count - from) / (next.count - from)) * (at > 0 ? 1 : 0.5)) / tiers.length : 1;
  return (
    <div className="shabnam-tiers">
      <p>{next ? t("shabnam.setMore").replace("{n}", String(next.count - count)).replace("{p}", String(next.percent)) : t("shabnam.setReached").replace("{p}", String(tiers[tiers.length - 1].percent))}</p>
      <div className="shabnam-tiers-line">
        <span style={{ width: `${share * 100}%` }} />
      </div>
      <ul>
        {tiers.map((x) => (
          <li key={x.count} data-on={count >= x.count || undefined}>
            −{x.percent}%
          </li>
        ))}
      </ul>
      <p className="shabnam-demo">{t("shabnam.setDemo")}</p>
    </div>
  );
}

function Builder({ section, steps, goods }: { section: BundleSection & { sample?: boolean }; steps: NonNullable<BundleSection["steps"]>; goods: Good[][] | null }) {
  const { t } = useTranslations();
  const { format } = usePrice();
  const cart = useCart();
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<Chosen[]>([]);
  const [done, setDone] = useState<number | null>(null);
  const need = (i: number) => Math.max(0, Math.floor(steps[i].need ?? 1));
  const countOf = (i: number) => chosen.reduce((n, c) => (c.step === i ? n + c.count : n), 0);
  const total = chosen.reduce((n, c) => n + c.count, 0);
  const missing = steps.findIndex((_, i) => countOf(i) < need(i));
  const tiers = section.sample ? (section.demoTiers ?? []) : [];
  const left = (piece: Piece) => piece.max - (cart.find((l) => cartLineKey(l) === piece.key)?.qty ?? 0) - chosen.reduce((n, c) => (c.piece.key === piece.key ? n + c.count : n), 0);
  const set = (step: number, piece: Piece, count: number) => {
    setDone(null);
    setChosen((list) => {
      const same = (c: Chosen) => c.step === step && c.piece.key === piece.key;
      if (count <= 0) return list.filter((c) => !same(c));
      return list.some(same) ? list.map((c) => (same(c) ? { ...c, count } : c)) : [...list, { step, piece, count }];
    });
  };
  const buy = () => {
    if (total === 0 || missing >= 0) {
      setAt(Math.max(0, missing));
      setOpen(true);
      return;
    }
    setDone(putAll(chosen));
    setChosen([]);
    setAt(0);
  };
  const ready = total > 0 && missing < 0;
  return (
    <div className="shabnam-mix">
      <div className="shabnam-mix-goods">
        <div className="shabnam-mix-steps">
          <div role="group" aria-label={t("shabnam.setSteps")} className="no-scrollbar">
            {steps.map((s, i) => (
              <button key={i} type="button" aria-pressed={i === at} onClick={() => setAt(i)} className={focus}>
                <span aria-hidden>{i + 1}</span>
                {s.name}
              </button>
            ))}
          </div>
          <button type="button" aria-label={t("shabnam.setPrev")} disabled={at === 0} onClick={() => setAt(at - 1)} className={`shabnam-mix-arrow ${focus}`}>
            <ChevronLeftIcon className="h-4 w-4" strokeWidth={1.6} />
          </button>
          <button type="button" aria-label={t("shabnam.setNext")} disabled={at === steps.length - 1} onClick={() => setAt(at + 1)} className={`shabnam-mix-arrow ${focus}`}>
            <ChevronRightIcon className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </div>
        <ul key={at} className="shabnam-mix-list no-scrollbar" aria-label={steps[at].name} aria-busy={goods === null || undefined}>
          {goods === null
            ? [0, 1, 2].map((i) => (
                <li key={i} aria-hidden className="shabnam-mix-item">
                  <div className="shabnam-mix-photo" />
                </li>
              ))
            : goods[at].map((g) => (
                <BundleTile key={g.id} good={g} left={left} count={(piece) => chosen.find((c) => c.step === at && c.piece.key === piece.key)?.count ?? 0} onCount={(piece, n) => set(at, piece, n)} />
              ))}
        </ul>
      </div>
      <div className="shabnam-mix-side">
        <div className="shabnam-mix-panel" data-open={open || undefined}>
          <h3>{t("shabnam.setContents")}</h3>
          <button type="button" aria-label={t("shabnam.setContents")} aria-expanded={open} aria-controls="shabnam-mix-rows" onClick={() => setOpen(!open)} className={`shabnam-mix-toggle ${focus}`}>
            {open ? <MinusIcon className="h-5 w-5" strokeWidth={1.4} /> : <PlusIcon className="h-5 w-5" strokeWidth={1.4} />}
          </button>
          {tiers.length > 0 && <DemoTiers tiers={tiers} count={total} />}
          <ol id="shabnam-mix-rows" className="shabnam-mix-rows">
            {steps.map((s, i) => (
              <li key={i} data-now={i === at || undefined}>
                <button type="button" onClick={() => setAt(i)} className={focus}>
                  <span>
                    {s.name}
                    <small>{need(i) > 0 ? t("shabnam.setNeed").replace("{n}", String(need(i))) : t("shabnam.setOptional")}</small>
                  </span>
                  <span data-short={countOf(i) < need(i) || undefined}>{t("shabnam.setChosen").replace("{n}", String(countOf(i)))}</span>
                </button>
                {countOf(i) > 0 && (
                  <ul>
                    {chosen
                      .filter((c) => c.step === i)
                      .map((c) => (
                        <li key={c.piece.key}>
                          {c.piece.image && <img src={c.piece.image} alt="" />}
                          <p>
                            {c.piece.name}
                            {c.piece.choice && <small>{c.piece.choice}</small>}
                            <span>
                              {c.count} × {format(c.piece.price, c.piece.type)}
                            </span>
                          </p>
                          <button type="button" aria-label={`${t("cart.remove")}: ${c.piece.name}`} onClick={(e) => (handFocus(e.currentTarget, "#shabnam-mix-rows > *", "button"), set(i, c.piece, 0))} className={focus}>
                            <CloseIcon className="h-4 w-4" strokeWidth={1.4} />
                          </button>
                        </li>
                      ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
          <Total list={chosen} />
          <button type="button" data-wait={!ready || undefined} onClick={buy} className={`shabnam-btn shabnam-set-buy ${focus}`}>
            {t("shabnam.setAddAll")}
            {total > 0 && ` (${total})`}
          </button>
          {total > 0 && missing >= 0 && <p className="shabnam-mix-missing">{t("shabnam.setMissing").replace("{name}", steps[missing].name)}</p>}
          <Done count={done} />
        </div>
      </div>
    </div>
  );
}

/** A set of one's own, a step at a time. `shelves`: in the preview of a shop with goods the sample's steps are its own categories. */
export function BundleBuilder({ info, shelves }: { info: StoreInfo | null; shelves: HomeSection[] }) {
  const { t } = useTranslations();
  const section = sectionOf<BundleSection>(info, "bundle");
  const borrowed = section?.sample === true && info?.samples?.empty === false;
  const steps = (borrowed ? shelves.slice(0, 3).map((s) => ({ name: s.name, category: s.id, need: 1 })) : (section?.steps ?? []).filter((s) => s.name && (s.category || s.product1 || s.product2 || s.product3))).slice(0, MOST_STEPS);
  const all = useGoods(steps.map((s: NonNullable<BundleSection["steps"]>[number]) => ({ ids: [s.product1, s.product2, s.product3].filter((id): id is string => Boolean(id)), category: s.category })));
  // Only what can be bought; a step left with nothing goes, and one step alone is no set.
  const goods = useMemo(() => all?.map((list) => list.filter(sold)) ?? null, [all]);
  const kept = steps.filter((_, i) => goods === null || goods[i].length > 0);
  if (!section || kept.length < 2) return null;
  return (
    <section aria-labelledby="shabnam-mix" className="shabnam-mix-section">
      <Rise>
        <h2 id="shabnam-mix" className="shabnam-h2 shabnam-set-title">
          <Title text={section.title || t("shabnam.setOwnTitle")} />
        </h2>
        {section.text && <p className="shabnam-set-text">{section.text}</p>}
      </Rise>
      <Builder key={goods === null ? "wait" : "ready"} section={section} steps={kept} goods={goods?.filter((list) => list.length > 0) ?? null} />
    </section>
  );
}

// ── The sale with its last day ─────────────────────────────────────────────

function hrefOf(link: Link_ | undefined): string {
  if (!link?.value) return "/catalog";
  if (link.type === "product") return `/products/${link.value}`;
  if (link.type === "category") return categoryHref(link.value);
  return /^(https?:\/\/|\/(?!\/))/.test(link.value) ? link.value : "/catalog";
}

/** Shown only up to its last day: a shop that set none, or whose day has passed, has no such block. */
export function FlashSale({ info, instead = null }: { info: StoreInfo | null; instead?: ReactNode }) {
  const { t } = useTranslations();
  const section = sectionOf<FlashSection>(info, "flash");
  const left = useLeft(section?.until, section?.sample === true);
  if (!section?.title || !left) return instead;
  // A sample link leads to a sample category, which a shop with goods has not got.
  const href = hrefOf(section.sample && !info?.samples?.empty ? undefined : section.link);
  return (
    <section aria-labelledby="shabnam-flash" className="shabnam-flash shabnam-bleed">
      <Rise>
        <h2 id="shabnam-flash">{section.title}</h2>
        {section.text && <p>{section.text}</p>}
        <Clock left={left} className="shabnam-flash-clock" />
        <Link href={href} className={`shabnam-btn shabnam-btn--full ${focus}`}>
          {section.button || t("home.seeAll")}
        </Link>
      </Rise>
    </section>
  );
}

// ── The ready set ──────────────────────────────────────────────────────────

/** `products`: in the preview of a shop with goods the sample's set is four of its own. */
export function ReadySet({ info, products }: { info: StoreInfo | null; products: HomeProduct[] }) {
  const { t } = useTranslations();
  const { format } = usePrice();
  const section = sectionOf<SetSection>(info, "set");
  const borrowed = section?.sample === true && info?.samples?.empty === false;
  const items: NonNullable<SetSection["items"]> = (borrowed ? products.slice(0, 4).map((p) => ({ product: p.id })) : (section?.items ?? []).filter((x) => x.product)).slice(0, MOST_ITEMS);
  const loaded = useGoods([{ ids: items.map((x) => x.product) }]);
  const left = useLeft(section?.until, section?.sample === true);
  const [picks, setPicks] = useState<Record<string, Picked>>({});
  const [done, setDone] = useState<number | null>(null);
  if (!section || items.length < 2) return null;
  const rows = items.map((x) => ({ ...x, good: loaded?.[0].find((g) => g.id === x.product) ?? null })).filter((x) => loaded === null || x.good !== null);
  if (loaded && rows.filter((r) => r.good && sold(r.good)).length < 2) return null;
  const picksOf = (g: Good) => picks[g.id] ?? firstPicks(g);
  const list = rows.flatMap((r) => {
    const piece = r.good && pieceOf(r.good, picksOf(r.good));
    return piece ? [{ piece, count: 1 }] : [];
  });
  const picture = section.picture ?? null;
  return (
    <section aria-labelledby="shabnam-set" className="shabnam-set" data-plain={!picture || undefined}>
      <h2 id="shabnam-set" className="shabnam-h2 shabnam-set-title">
        <Title text={section.title || t("shabnam.setReadyTitle")} />
      </h2>
      {picture && (
        <div className="shabnam-set-picture">
          <img src={picture} alt="" loading="lazy" decoding="async" />
          {left && (
            <div className="shabnam-set-until">
              {section.untilTitle && <h3>{section.untilTitle}</h3>}
              {section.untilText && <p>{section.untilText}</p>}
              <Clock left={left} className="shabnam-set-clock" />
            </div>
          )}
        </div>
      )}
      <div className="shabnam-set-body">
        <ol aria-busy={loaded === null || undefined}>
          {rows.map(({ product, label, good }, i) => {
            const picked = good ? picksOf(good) : {};
            const piece = good && pieceOf(good, picked);
            const image = piece?.image ?? good?.image;
            return (
              <li key={`${product}-${i}`} data-out={(good && !piece) || undefined}>
                <span aria-hidden className="shabnam-set-n">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="shabnam-set-photo">{image && <img src={image} alt="" loading="lazy" decoding="async" />}</div>
                {good && (
                  <>
                    <div className="shabnam-set-words">
                      {label && <p>{label}</p>}
                      <h3>
                        <Link href={`/products/${good.id}`} className={focus}>
                          {good.name}
                        </Link>
                      </h3>
                      {good.text && <p className="truncate">{good.text}</p>}
                    </div>
                    <p className="shabnam-price shabnam-set-price" data-sale={piece?.old ? true : undefined}>
                      {piece ? <span className="whitespace-nowrap">{format(piece.price, good.type)}</span> : <span>{t("product.soldOut")}</span>}
                      {piece?.old && <s className="whitespace-nowrap">{format(piece.old)}</s>}
                    </p>
                    {good.groups.length > 0 && (
                      <div className="shabnam-set-picks">
                        {good.groups.map((group) => (
                          <select key={group.name} aria-label={`${group.name}: ${good.name}`} value={picked[group.name] ?? ""} onChange={(e) => (setDone(null), setPicks({ ...picks, [good.id]: repick(good, picked, group.name, e.target.value) }))} className={focus}>
                            {group.values.map((v) => (
                              <option key={v} value={v} disabled={!canChoose(good, picked, group.name, v)}>
                                {canChoose(good, picked, group.name, v) ? v : `${v} (${t("product.soldOut")})`}
                              </option>
                            ))}
                          </select>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </li>
            );
          })}
        </ol>
        <div className="shabnam-set-foot">
          <Total list={list} />
          {section.sample && section.demoPercent && (
            <p className="shabnam-demo">
              <b>−{section.demoPercent}%</b> {t("shabnam.setDemo")}
            </p>
          )}
          <button type="button" disabled={list.length === 0} onClick={() => setDone(putAll(list))} className={`shabnam-btn shabnam-set-buy ${focus}`}>
            {t("shabnam.setAddAll")} ({list.length})
          </button>
          <Done count={done} />
        </div>
      </div>
    </section>
  );
}

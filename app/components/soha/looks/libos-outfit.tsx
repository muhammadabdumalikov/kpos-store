"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */

import Link from "@/app/components/ShopLink";
import { useEffect, useRef, useState } from "react";
import { useShownPrice } from "@/hooks/useLibosCurrency";
import { useTranslations } from "@/hooks/useTranslations";
import { setLineQty, useCartQty, useProductCartQty } from "@/lib/cart-store";
import { cutout, type Cutout } from "@/lib/cutout";
import { OUTFIT_PARTS, type Outfit, type OutfitPart } from "@/lib/outfit";
import { optionGroups, type OptionChoice, type OptionGroup } from "@/lib/product-options";
import { canPick, initialPicks, pickValue, pickedVariant, toVariants, type Picked, type ProductVariant } from "@/lib/product-variants";
import { loadImage } from "@/lib/readable-image";
import { stockOf } from "@/lib/stock";
import { placeOf as pictureOf } from "@/lib/sample-place";
import { fetchStoreProduct, type StoreInfo, type StoreProduct } from "@/lib/store-api";
import { getStoreSlugClient } from "@/lib/store-slug";
import { pagePreview } from "@/lib/theme-preview";
import { trackAddToCart } from "@/lib/tracking";
import type { HomeCategory, HomeProduct } from "../../HomeContent";
import { CheckLineIcon, ChevronRightIcon } from "../../icons/ShopIcons";
import { focus } from "../parts";
import { openCart } from "./libos-cart";
import { announceAdded } from "./libos-notice";

// Libos's fitting room, after Blum's "mix & match" (the owner's wish of
// 2026-12-29): a stage that holds while the page is scrolled and changes the
// upper garment on the way; the chosen garments, cut out of their photos
// (lib/cutout), over a drawn figure; beside it the pieces with their sizes;
// along the foot a dock with every garment, the sum, and one button that puts
// the look in the cart. A garment whose photo has no plain ground cannot be
// cut out: the look is then shown as whole photos.

// A product with its sizes and the stock of each, once per page view.
const details = new Map<string, Promise<StoreProduct | null>>();
function loadDetails(id: string): Promise<StoreProduct | null> {
  let job = details.get(id);
  if (!job) {
    const preview = pagePreview();
    const own = () => fetchStoreProduct(id, getStoreSlugClient());
    // The sample goods of the owner's preview; a shopper never downloads their list.
    job = preview ? import("@/lib/theme-samples").then((m) => m.goodOf(preview, id) ?? own()) : own();
    job.catch(() => details.delete(id));
    details.set(id, job);
  }
  return job;
}

/** A garment swiped past is not asked for: only one that stays this long. */
const SETTLED = 200;

/**
 * The garment a row stands on: its choices, the cart line they name, and what
 * keeps it from the cart. The sizes come with the product itself, asked for
 * once the block is `near`; picks are kept while the shopper swipes on.
 */
function usePiece(product: HomeProduct | null, near: boolean) {
  const [loaded, setLoaded] = useState<Record<string, StoreProduct | null>>({});
  const [picks, setPicks] = useState<Record<string, Picked>>({});
  const id = product?.id ?? "";
  const wanted = near && product?.hasOptions && !(id in loaded) ? id : null;

  useEffect(() => {
    if (!wanted) return;
    let live = true;
    const done = (found: StoreProduct | null) => live && setLoaded((all) => ({ ...all, [wanted]: found }));
    const timer = setTimeout(() => loadDetails(wanted).then(done, () => done(null)), SETTLED);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [wanted]);

  const full = loaded[id];
  const groups = optionGroups(full?.options);
  const variants = toVariants(full?.variants);
  const preorder = (full?.preorder ?? product?.preorder) === true;
  const picked: Picked = picks[id] ?? startPicks(variants, groups, id, preorder);
  const size = variants ? pickedVariant(variants, picked) : null;
  const lineId = size?.id ?? id;
  const options: OptionChoice[] | undefined =
    size || groups.length === 0 ? undefined : groups.map((g) => ({ name: g.name, value: picked[g.name] ?? "" }));
  const inCart = useCartQty(lineId, options) > 0;
  const held = useProductCartQty(lineId);
  const { max } = stockOf(size ? size.quantity : product?.quantity, preorder);

  return {
    product,
    groups,
    picked,
    /** Its sizes are still on their way. */
    loading: Boolean(product?.hasOptions) && full === undefined,
    /** It has choices, but they did not come: they are made on its own page. */
    elsewhere: Boolean(product?.hasOptions) && full !== undefined && groups.length === 0,
    /** The first group with nothing picked. */
    missing: groups.find((g) => !picked[g.name])?.name ?? null,
    line: { id: lineId, options },
    inCart,
    /** Every unit the shop has is in the cart under other choices. */
    full: !inCart && held >= max,
    price: size?.price ?? product?.price ?? 0,
    oldPrice: size ? size.oldPrice : (product?.oldPrice ?? null),
    /** Sizes differ in price and none is picked: the lowest is shown. */
    from: Boolean(product?.priceFrom) && !size,
    canPick: (group: string, value: string) => !variants || canPick(variants, groups, picked, group, value, preorder),
    pick: (group: string, value: string) =>
      setPicks((all) => ({
        ...all,
        [id]: variants ? pickValue(variants, groups, picked, group, value, preorder) : { ...picked, [group]: value },
      })),
  };
}
type Piece = ReturnType<typeof usePiece>;

/**
 * What a row starts with, as Blum has it: the first value of every group that
 * can be bought. A size that ran out is passed over; with none left, nothing.
 */
function startPicks(variants: ProductVariant[] | null, groups: OptionGroup[], id: string, preorder: boolean): Picked {
  const picked: Picked = variants ? initialPicks(variants, groups, id, preorder) : {};
  for (const g of groups) {
    if (picked[g.name]) continue;
    const first = variants ? g.values.find((value) => canPick(variants, groups, picked, g.name, value, preorder)) : g.values[0];
    if (first) picked[g.name] = first;
  }
  return picked;
}

/** A garment cut out, with the widths it is fitted to the figure by, as shares of its own. */
type Fitted = Cutout & { waist: number; hem: number };

/** How wide the piece through the middle is near the top and near the foot: a sleeve hanging apart does not count. */
async function fitted(cut: Cutout | null): Promise<Fitted | null> {
  if (!cut) return null;
  const img = await loadImage(cut.url);
  const canvas = document.createElement("canvas");
  const [w, h] = [80, 60];
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, w, h);
  const px = ctx.getImageData(0, 0, w, h).data;
  const run = (y: number) => {
    let [l, r] = [w / 2, w / 2];
    while (l > 0 && px[(y * w + l - 1) * 4 + 3] > 127) l--;
    while (r < w && px[(y * w + r) * 4 + 3] > 127) r++;
    return (r - l) / w;
  };
  // Trousers part in the middle below, so the foot is read for upper garments only.
  const hems = [42, 46, 50].map(run).filter((v) => v > 0.2);
  return { ...cut, waist: Math.max(0.3, run(4)), hem: hems.length ? Math.min(...hems) : 0.6 };
}

/** The photos as cut-outs: undefined while on the way, null when there is no cutting it. */
function useCutouts(wanted: string[]): Record<string, Fitted | null> {
  const [cut, setCut] = useState<Record<string, Fitted | null>>({});
  const key = wanted.join("|");
  useEffect(() => {
    let live = true;
    for (const src of key ? key.split("|") : []) void cutout(src, true).then(fitted).catch(() => null).then((c) => live && setCut((all) => (src in all ? all : { ...all, [src]: c })));
    return () => {
      live = false;
    };
  }, [key]);
  return cut;
}

// The figure's own pixels (libos.css .libos-figure): where a garment hangs on it.
const FIGURE = { w: 440, h: 660 };
function placeOf(part: OutfitPart, { ratio, waist, hem }: Fitted) {
  // `ratio` is height over width. An upper garment is as wide as its body asks and ends at the waist, or over the hips when long;
  // a lower one as wide as its waist; a long skirt reaches the shin, trousers the ankle.
  const long = ratio > 2.2 ? 397 : ratio > 1.4 ? 338 : 0;
  const w =
    part === "upper"
      ? Math.min(256, Math.max(116, 92 / hem, (ratio > 1.15 ? 214 : 164) / ratio), 390 / ratio)
      : part === "lower"
        ? Math.min(236, Math.max(95 / waist, long / ratio), 397 / ratio)
        : Math.min(130, 80 / ratio);
  const h = w * ratio;
  const top = part === "upper" ? 102 : part === "lower" ? 246 : FIGURE.h - 22 - h;
  return {
    width: `${(w / FIGURE.w) * 100}%`,
    height: `${(h / FIGURE.h) * 100}%`,
    left: `${((FIGURE.w - w) / 2 / FIGURE.w) * 100}%`,
    top: `${(top / FIGURE.h) * 100}%`,
  };
}

/**
 * Who wears the garments: a photo on nothing, 2 by 3, its shoulders and waist
 * where the drawn figure has them; without one, or where it does not open, the
 * plain drawn figure.
 */
function Wearer({ model }: { model: string | null }) {
  const [drawn, setDrawn] = useState(false);
  if (model && !drawn) {
    return (
      <img
        src={model}
        alt=""
        draggable={false}
        className="libos-dummy"
        onError={() => setDrawn(true)}
        // It may have failed before React attached its listeners.
        ref={(el) => {
          if (el?.complete && el.naturalWidth === 0) setDrawn(true);
        }}
      />
    );
  }
  return (
    <svg viewBox="0 0 440 660" aria-hidden className="libos-dummy">
      <defs>
        <linearGradient id="libos-dummy" x1="0" x2="1">
          <stop offset="0" stopColor="#d3d2d0" />
          <stop offset=".45" stopColor="#efeeec" />
          <stop offset="1" stopColor="#cfcecc" />
        </linearGradient>
      </defs>
      <g fill="url(#libos-dummy)">
        <path d="M220 14c17 0 28 13 28 32 0 21-13 39-28 39s-28-18-28-39c0-19 11-32 28-32z" />
        <path d="M209 76h22v20c4 9 22 13 38 18 10 3 15 11 17 23l12 80c2 15 6 30 8 47l4 44c1 10 3 20-3 26-4 3-8-4-9-13l-3-15c-4-24-11-46-16-70l-14-64c0 26-6 45-6 66 0 24 11 40 11 70 0 44-10 82-13 122-2 30 1 58-3 92l-7 62c0 9 8 22 6 32-2 7-17 7-20 0-3-9 0-21-1-32l-5-94c-2-44-3-88-7-132-4 44-5 88-7 132l-5 94c-1 11 2 23-1 32-3 7-18 7-20 0-2-10 6-23 6-32l-7-62c-4-34-1-62-3-92-3-40-13-78-13-122 0-30 11-46 11-70 0-21-6-40-6-66l-14 64c-5 24-12 46-16 70l-3 15c-1 9-5 16-9 13-6-6-4-16-3-26l4-44c2-17 6-32 8-47l12-80c2-12 7-20 17-23 16-5 34-9 38-18z" />
      </g>
    </svg>
  );
}

/** The look itself: each part's garments, the chosen one worn, its neighbours waiting unseen at the sides. */
function Figure({ model, outfit, shown, at, on, near }: { model: string | null; outfit: Outfit<HomeProduct>; shown: OutfitPart[]; at: Record<OutfitPart, number>; on: Record<OutfitPart, boolean>; near: boolean }) {
  const around = shown.flatMap((part) => outfit[part].map((p, i) => ({ part, p, i })).filter(({ part: k, i }) => Math.abs(i - at[k]) <= 1));
  const cuts = useCutouts(near ? around.map(({ p }) => p.image!) : []);
  const worn = shown.filter((part) => on[part]).map((part) => outfit[part][at[part]]);
  const plain = worn.some((p) => cuts[p.image!] === null);
  if (plain) {
    return (
      <div className="libos-plain" data-n={worn.length} aria-hidden>
        {worn.map((p) => (
          <img key={p.id} src={p.image} alt="" />
        ))}
      </div>
    );
  }
  return (
    <div className="libos-figure" aria-hidden>
      <Wearer model={model} />
      {around.map(({ part, p, i }) => {
        const cut = cuts[p.image!];
        if (!cut) return null;
        const d = i - at[part];
        return (
          <img
            key={p.id}
            src={cut.url}
            alt=""
            draggable={false}
            data-part={part}
            data-on={(d === 0 && on[part]) || undefined}
            style={{ ...placeOf(part, cut), ["--d" as string]: d }}
          />
        );
      })}
    </div>
  );
}

const two = (n: number) => String(n).padStart(2, "0");

/** The chosen garment in words: taken or left out, its photo, name, sizes and price. */
function PieceRow({
  piece,
  label,
  place,
  kind,
  on,
  asked,
  onToggle,
  onPick,
  rowRef,
}: {
  piece: Piece;
  label: string;
  place: string;
  /** Its category, where the shop has one. */
  kind: string | null;
  on: boolean;
  /** The group the shopper was asked for. */
  asked: string | null;
  onToggle: () => void;
  onPick: (group: string, value: string) => void;
  rowRef: (group: string, el: HTMLDivElement | null) => void;
}) {
  const { t } = useTranslations();
  const { parts, partsFrom, old } = useShownPrice();
  const p = piece.product;
  if (!p) return null;
  const { amount, suffix } = piece.from ? partsFrom(piece.price) : parts(piece.price);
  const was = piece.oldPrice && piece.oldPrice > piece.price ? piece.oldPrice : null;
  return (
    <li className="libos-piece" data-off={!on || undefined}>
      <p className="libos-kicker">
        <span>{label}</span>
        <span className="tabular-nums">{place}</span>
      </p>
      <div className="libos-piece-in">
        <button type="button" role="checkbox" aria-checked={on} aria-label={p.name} onClick={onToggle} className={`libos-check ${focus}`}>
          <span>{on && <CheckLineIcon className="h-3.5 w-3.5" strokeWidth={2.4} />}</span>
        </button>
        <Link href={`/products/${p.id}`} tabIndex={-1} aria-hidden className="libos-piece-photo">
          <img src={p.image} alt="" />
        </Link>
        <div className="min-w-0">
          <Link href={`/products/${p.id}`} className={`libos-piece-name ${focus}`}>
            <span className="line-clamp-2 break-words">{p.name}</span>
          </Link>
          {kind && <p className="libos-piece-kind truncate">{kind}</p>}
          {piece.loading && (p.optionValues?.length ?? 0) > 0 && (
            <div className="libos-sizes" aria-hidden>
              {p.optionValues!.map((v) => (
                <span key={v} className="libos-size">
                  <i>{v}</i>
                </span>
              ))}
            </div>
          )}
          {piece.groups.map((g) => (
            <div key={g.name} ref={(el) => rowRef(g.name, el)} role="group" aria-label={g.name} data-asked={asked === g.name || undefined} className="libos-sizes">
              {g.values.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={piece.picked[g.name] === value}
                  disabled={!piece.canPick(g.name, value)}
                  onClick={() => onPick(g.name, value)}
                  className={`libos-size ${focus}`}
                >
                  <i>{value}</i>
                </button>
              ))}
            </div>
          ))}
          {piece.elsewhere && (
            <Link href={`/products/${p.id}`} className={`libos-piece-more ${focus}`}>
              {t("productOptions.choose")}
              <ChevronRightIcon className="h-4 w-4" />
            </Link>
          )}
          {piece.full && <p className="libos-piece-kind">{t("product.maxReached")}</p>}
        </div>
        <p className="libos-piece-price" data-sale={was !== null || undefined}>
          <span>
            {amount} {suffix}
          </span>
          {was && (
            <s>
              <span className="sr-only">{t("product.oldPrice")}: </span>
              {old(was)}
            </s>
          )}
        </p>
      </div>
    </li>
  );
}

/** Every garment of one kind, small, in the dock. */
function Thumbs({ part, label, list, at, onAt }: { part: OutfitPart; label: string; list: HomeProduct[]; at: number; onAt: (i: number) => void }) {
  return (
    <div className="libos-thumbs" data-part={part}>
      <p className="libos-kicker">
        <span>{label}</span>
        <span className="tabular-nums">
          {two(at + 1)} / {two(list.length)}
        </span>
      </p>
      <div role="group" aria-label={label} className="no-scrollbar">
        {list.map((p, i) => (
          <button key={p.id} type="button" aria-label={p.name} aria-pressed={i === at} onClick={() => onAt(i)} className={focus}>
            <img src={p.image} alt="" loading="lazy" decoding="async" />
          </button>
        ))}
      </div>
    </div>
  );
}

const LABEL: Record<OutfitPart, string> = { upper: "home.outfitUpper", lower: "home.outfitLower", feet: "home.outfitFeet" };
/** Garments the scroll itself goes through while the stage holds. */
const HELD = 3;

export function LibosOutfit({ info, outfit, categories }: { info: StoreInfo | null; outfit: Outfit<HomeProduct>; categories: HomeCategory[] }) {
  const { t } = useTranslations();
  const { parts, partsFrom } = useShownPrice();
  const block = useRef<HTMLElement>(null);
  const rows = useRef<Record<string, HTMLDivElement | null>>({});
  const [near, setNear] = useState(false);
  const [at, setAt] = useState<Record<OutfitPart, number>>({ upper: 0, lower: 0, feet: 0 });
  // Shoes are offered, not assumed: the look starts as the two garments.
  const [on, setOn] = useState<Record<OutfitPart, boolean>>({ upper: true, lower: true, feet: false });
  const [asked, setAsked] = useState<{ part: OutfitPart; group: string } | null>(null);
  const steps = Math.min(HELD, outfit.upper.length);

  useEffect(() => {
    const el = block.current;
    if (!el) return;
    const watch = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: "300px" });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  // While the stage holds, the page's own movement goes through the first
  // upper garments. A garment tapped in the dock stays until the next step.
  useEffect(() => {
    const el = block.current;
    if (!el || steps < 2) return;
    let last = 0;
    const onScroll = () => {
      const run = el.offsetHeight - window.innerHeight;
      // No room to hold: a phone, or reduced motion (libos.css).
      if (run < 200 || getComputedStyle(el.firstElementChild!).position !== "sticky") return;
      const done = -el.getBoundingClientRect().top / run;
      const step = Math.min(steps - 1, Math.max(0, Math.floor(done * steps)));
      if (step === last) return;
      last = step;
      setAt((all) => ({ ...all, upper: step }));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [steps]);

  const pieces: Record<OutfitPart, Piece> = {
    upper: usePiece(outfit.upper[at.upper] ?? null, near),
    lower: usePiece(outfit.lower[at.lower] ?? null, near),
    feet: usePiece(outfit.feet[at.feet] ?? null, near),
  };
  const shown = OUTFIT_PARTS.filter((part) => outfit[part].length > 0);
  const taken = shown.filter((part) => on[part]);
  const ready = taken.filter((part) => !pieces[part].elsewhere && !pieces[part].full);
  const total = ready.reduce((sum, part) => sum + pieces[part].price, 0);
  const sum = ready.some((part) => pieces[part].from) ? partsFrom(total) : parts(total);
  const waiting = ready.some((part) => pieces[part].loading);
  const allIn = ready.length > 0 && ready.every((part) => pieces[part].inCart);

  const move = (part: OutfitPart, i: number) => {
    setAt((all) => ({ ...all, [part]: i }));
    // Shoes looked at are shoes tried on.
    if (part === "feet") setOn((all) => ({ ...all, feet: true }));
  };
  const ask = (part: OutfitPart, group: string) => {
    setAsked({ part, group });
    const row = rows.current[`${part}|${group}`];
    row?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    row?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus({ preventScroll: true });
  };
  const addAll = () => {
    if (waiting || ready.length === 0) return;
    const open = ready.find((part) => pieces[part].missing);
    if (open) return ask(open, pieces[open].missing!);
    const added = [];
    for (const part of ready) {
      const { product, line, price, inCart, picked, groups } = pieces[part];
      // Already chosen elsewhere on the page: the look does not double it.
      if (!product || inCart) continue;
      setLineQty(line.id, 1, price, line.options);
      trackAddToCart({ id: line.id, name: product.name, price }, 1);
      added.push({ id: line.id, name: product.name, image: product.image ?? null, price, choice: groups.map((g) => picked[g.name]).join(", ") || null });
    }
    announceAdded(added);
  };

  const words = t("home.outfit").split(" ");
  const lastWord = words.pop();

  return (
    <section ref={block} aria-labelledby="home-outfit" className="libos-fit libos-full" style={{ ["--steps" as string]: steps }}>
      <div className="libos-stage">
        <div className="libos-side">
          <p className="libos-eyebrow">{t("home.outfitEyebrow")}</p>
          <h2 id="home-outfit" className="libos-h2">
            {words.join(" ")} <em>{lastWord}</em>
          </h2>
          <ul>
            {shown.map((part) => {
              const p = pieces[part].product;
              return (
                <PieceRow
                  key={part}
                  piece={pieces[part]}
                  label={t(LABEL[part])}
                  place={`${two(at[part] + 1)} / ${two(outfit[part].length)}`}
                  kind={categories.find((c) => c.id === p?.categoryId)?.name ?? null}
                  on={on[part]}
                  asked={asked?.part === part ? asked.group : null}
                  onToggle={() => setOn((all) => ({ ...all, [part]: !all[part] }))}
                  onPick={(group, value) => {
                    pieces[part].pick(group, value);
                    if (asked?.part === part && asked.group === group) setAsked(null);
                  }}
                  rowRef={(group, el) => {
                    rows.current[`${part}|${group}`] = el;
                  }}
                />
              );
            })}
          </ul>
        </div>
        <div className="libos-mirror">
          <Figure model={pictureOf(info, "model")} outfit={outfit} shown={shown} at={at} on={on} near={near} />
        </div>
      </div>
      <div className="libos-dock">
        {shown.map((part) => (
          <Thumbs key={part} part={part} label={t(LABEL[part])} list={outfit[part]} at={at[part]} onAt={(i) => move(part, i)} />
        ))}
        <div className="libos-sum">
          <p>
            <span className="libos-kicker">{t("cart.totalPrice")}</span>
            <strong className="tabular-nums">
              {sum.amount} <small>{sum.suffix}</small>
            </strong>
          </p>
          {allIn ? (
            <Link href="/cart" onClick={openCart} className={`libos-buy ${focus}`}>
              {t("cartBar.open")}
            </Link>
          ) : (
            <button type="button" onClick={addAll} aria-disabled={waiting || ready.length === 0 || undefined} className={`libos-buy ${focus}`}>
              {asked ? t("productOptions.missing").replace("{name}", asked.group) : t("product.addToCart")}
            </button>
          )}
          <span aria-live="polite" className="sr-only">
            {asked && t("productOptions.missing").replace("{name}", asked.group)}
          </span>
        </div>
      </div>
    </section>
  );
}

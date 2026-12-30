"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */

import Link from "@/app/components/ShopLink";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import { toOldPrice } from "@/lib/product-badges";
import { optionGroups } from "@/lib/product-options";
import { priceVaries, valuesOnSale } from "@/lib/product-variants";
import type { StoreInfo, StoreProduct } from "@/lib/store-api";
import { sectionOf, type SectionLink } from "@/lib/theme-sections";
import { HomeCard, type HomeProduct } from "../../HomeContent";
import { CardPhoto, type CardModel } from "../../ProductCard";
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from "../../icons/ShopIcons";
import { productDetail } from "../motion";
import { categoryHref, focus } from "../parts";
import { Rise, Step, Title, useAdd } from "./shabnam-bits";

// Five blocks of Shabnam's home page after the Eurus demo: a before/after
// picture, one product presented with icons, a picture with dots and the
// products they stand on, a table of what suits whom, and clips with a product
// to buy under each. Everything in them is the shop's own (lib/theme-sections):
// a shop that filled none in shows none, and a sample in the owner's preview
// says that it is one. Paint: app/soha/shabnam-showcase.css.

type Known = { info: StoreInfo | null | undefined; known: HomeProduct[]; sharedLead: string | null };

export type CompareSection = { title?: string; before?: string; after?: string; beforeLabel?: string; afterLabel?: string; start?: number; note?: string };
export type PresentationSection = { picture?: string; eyebrow?: string; title?: string; text?: string; items?: { icon?: IconKey; title: string; text?: string }[]; button?: string; link?: SectionLink };
export type DotsSection = { title?: string; picture?: string; spots?: { x: number; y: number; product?: string }[] };
/** `a` to `d` of a row: whether it holds for `productA` to `productD`. Fields, not a list: a product that is gone must not hand its ticks to the next one. */
export type MatchSection = {
  eyebrow?: string;
  title?: string;
  productA?: string;
  productB?: string;
  productC?: string;
  productD?: string;
  rows?: { label: string; a?: boolean; b?: boolean; c?: boolean; d?: boolean }[];
  endTitle?: string;
  endLeft?: string;
  endRight?: string;
};
export type VideosSection = { title?: string; items?: { video?: string; picture?: string; product?: string }[] };

const STILL = "(prefers-reduced-motion: reduce)";

function toHome(p: StoreProduct): HomeProduct {
  const price = Math.round(parseFloat(String(p.priceOut)) || 0);
  return {
    id: p.id,
    name: p.name,
    price,
    image: p.image ?? undefined,
    quantity: p.quantity,
    quantityType: p.quantityType,
    preorder: p.preorder === true,
    leadTime: p.leadTime?.trim() || null,
    hasOptions: optionGroups(p.options).length > 0,
    priceFrom: priceVaries(p.variants),
    oldPrice: toOldPrice(p.oldPrice, price),
    isNew: p.isNew === true,
    popular: p.popular === true,
    categoryId: p.categoryId,
    optionValues: valuesOnSale(p, optionGroups(p.options)[0]),
  };
}

/** The products a section names: those already on the page, the rest asked for one by one. One that is gone stays out. */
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

/** Said under a sample, so that nobody takes its words, ticks or pictures for facts. */
function Demo({ on }: { on?: boolean }) {
  const { t } = useTranslations();
  return on ? <p className="shabnam-demo">{t("shabnam.demoNote")}</p> : null;
}

// ── Before and after ────────────────────────────────────────────────────────

export function Compare({ info }: Pick<Known, "info">) {
  const { t } = useTranslations();
  const s = sectionOf<CompareSection>(info, "compare");
  const start = Math.min(95, Math.max(5, s?.start ?? 40));
  const [at, setAt] = useState(start);
  const box = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  const ready = Boolean(s?.before && s.after);

  // Sways once when it comes to the middle of the screen, to show that it moves.
  useEffect(() => {
    const el = box.current;
    if (!ready || !el || typeof IntersectionObserver === "undefined" || window.matchMedia(STILL).matches) return;
    let frame = 0;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        const from = performance.now();
        const sway = (now: number) => {
          if (touched.current) return;
          const part = Math.min(1, (now - from) / 1600);
          setAt(start + Math.sin(part * Math.PI * 2) * 14 * (1 - part));
          if (part < 1) frame = requestAnimationFrame(sway);
        };
        frame = requestAnimationFrame(sway);
      },
      { threshold: 0.6 },
    );
    seen.observe(el);
    return () => {
      seen.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [ready, start]);

  if (!s?.before || !s.after) return null;
  const before = s.beforeLabel || t("shabnam.before");
  const after = s.afterLabel || t("shabnam.after");
  return (
    <section aria-label={s.title || t("shabnam.compare")} className="shabnam-compare">
      {s.title && (
        <h2 className="shabnam-h2 shabnam-head">
          <Title text={s.title} />
        </h2>
      )}
      <div ref={box} className="shabnam-compare-box" style={{ "--at": `${at}%` } as CSSProperties}>
        <div className="shabnam-compare-side">
          <img src={s.after} alt={after} loading="lazy" decoding="async" draggable={false} />
          <span data-side="after">{after}</span>
        </div>
        <div className="shabnam-compare-side shabnam-compare-top">
          <img src={s.before} alt={before} loading="lazy" decoding="async" draggable={false} />
          <span data-side="before">{before}</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={Math.round(at)}
          aria-label={`${t("shabnam.compare")}: ${before} / ${after}`}
          onPointerDown={() => (touched.current = true)}
          onChange={(e) => {
            touched.current = true;
            setAt(Number(e.target.value));
          }}
        />
        <i aria-hidden />
      </div>
      {s.note && <p className="shabnam-compare-note">{s.note}</p>}
      <Demo on={s.sample} />
    </section>
  );
}

// ── One product presented ───────────────────────────────────────────────────

const ICONS = {
  drop: <path d="M12 3.2c3.2 3.7 5.8 6.8 5.8 10.2a5.8 5.8 0 0 1-11.6 0C6.2 10 8.8 6.9 12 3.2zM9.3 14a2.8 2.8 0 0 0 2.5 2.7" />,
  leaf: <path d="M5 19C4 10 9.5 4.8 19.5 4.5 20 14.5 14.5 19.8 7 17.5M4.5 20.5C7 15.5 10.5 12 15 9.5" />,
  shield: <path d="M12 3.5l7 2.5v5.5c0 4.3-2.8 7.3-7 9-4.2-1.7-7-4.7-7-9V6zM9 12l2.2 2.2L15.2 10" />,
  sparkle: <path d="M11 4.5l1.7 5.3L18 11.5l-5.3 1.7L11 18.5l-1.7-5.3L4 11.5l5.3-1.7zM18.5 3.5v3.6M16.7 5.3h3.6M18.5 17v3M17 18.5h3" />,
  sun: <path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.5 1.5M16.9 16.9l1.5 1.5M18.4 5.6l-1.5 1.5M7.1 16.9l-1.5 1.5" />,
  clock: <path d="M12 3.8a8.2 8.2 0 1 0 0 16.4 8.2 8.2 0 0 0 0-16.4zM12 7.5V12l3 2" />,
  heart: <path d="M12 19.5C6.5 15.8 4 12.8 4 9.5A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 8 2.1c0 3.3-2.5 6.3-8 10z" />,
  flask: <path d="M9.5 3.5h5M10.5 3.5v6L5.3 18a1.7 1.7 0 0 0 1.5 2.5h10.4a1.7 1.7 0 0 0 1.5-2.5l-5.2-8.5v-6M7.8 14.5h8.4" />,
  face: <path d="M12 3.8a8.2 8.2 0 1 0 0 16.4 8.2 8.2 0 0 0 0-16.4zM9 10v.6M15 10v.6M8.8 14.3c1.7 1.9 4.7 1.9 6.4 0" />,
  box: <path d="M12 3.5l7.5 4v9l-7.5 4-7.5-4v-9zM4.5 7.5L12 11.5l7.5-4M12 11.5v9" />,
} satisfies Record<string, ReactNode>;
export type IconKey = keyof typeof ICONS;

function hrefOf(link: SectionLink | undefined): string | null {
  if (!link?.value) return null;
  if (link.type === "product") return `/products/${encodeURIComponent(link.value)}`;
  if (link.type === "category") return categoryHref(link.value);
  // A typed address: a page of the shop or a plain web address, nothing that runs.
  return /^(https?:\/\/|\/(?!\/))/i.test(link.value) ? link.value : null;
}

/** True when the shop (or the sample) presents a product here: the page then leaves out the one it picks by itself. */
export const hasPresentation = (info: StoreInfo | null | undefined) => {
  const s = sectionOf<PresentationSection>(info, "presentation");
  return Boolean(s?.picture && s.title);
};

export function Presentation({ info }: Pick<Known, "info">) {
  const s = sectionOf<PresentationSection>(info, "presentation");
  if (!s?.picture || !s.title) return null;
  const href = hrefOf(s.link);
  const items = (s.items ?? []).filter((i) => i.title).slice(0, 6);
  const words = `shabnam-btn shabnam-btn--ink ${focus}`;
  return (
    <section aria-labelledby="home-presentation" className="shabnam-present">
      <img src={s.picture} alt="" loading="lazy" decoding="async" />
      <Rise className="shabnam-present-words">
        {s.eyebrow && <p className="shabnam-present-eyebrow">{s.eyebrow}</p>}
        <h2 id="home-presentation" className="shabnam-h2">
          <Title text={s.title} />
        </h2>
        {s.text && <p className="shabnam-present-text">{s.text}</p>}
        {items.length > 0 && (
          <ul>
            {items.map((i, n) => (
              <li key={n}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.1} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  {ICONS[i.icon ?? "leaf"] ?? ICONS.leaf}
                </svg>
                <p>
                  <b>{i.title}</b>
                  {i.text && <span>{i.text}</span>}
                </p>
              </li>
            ))}
          </ul>
        )}
        {href &&
          s.button &&
          (/^https?:/i.test(href) ? (
            <a href={href} target="_blank" rel="noopener noreferrer" className={words}>
              {s.button}
            </a>
          ) : (
            <Link href={href} className={words}>
              {s.button}
            </Link>
          ))}
        <Demo on={s.sample} />
      </Rise>
    </section>
  );
}

// ── A picture with dots ─────────────────────────────────────────────────────

const inside = (n: number) => Number.isFinite(n) && n >= 0 && n <= 100;

export function Dots({ info, known, sharedLead }: Known) {
  const { t } = useTranslations();
  const s = sectionOf<DotsSection>(info, "dots");
  const spots = (s?.spots ?? []).filter((d) => inside(d.x) && inside(d.y)).slice(0, 8);
  const goods = useGoods(spots.map((d) => d.product), known);
  const shown = spots.flatMap((d) => {
    const product = d.product ? goods.get(d.product) : undefined;
    return product ? [{ ...d, product }] : [];
  });
  const [at, setAt] = useState(0);
  /** Width by height: the dots keep to the picture however it is cropped. */
  const [shape, setShape] = useState<number | null>(null);
  const track = useRef<HTMLUListElement>(null);
  const photo = useRef<HTMLImageElement>(null);
  const picture = shown.length > 0 ? s?.picture : undefined;
  // Heard by hand, not through onLoad: a picture that comes while the page is waking up is not missed.
  useEffect(() => {
    const img = photo.current;
    if (!picture || !img) return;
    const read = () => {
      if (img.naturalHeight > 0) setShape(img.naturalWidth / img.naturalHeight);
    };
    read();
    img.addEventListener("load", read);
    return () => img.removeEventListener("load", read);
  }, [picture]);
  const go = (i: number) => {
    const el = track.current;
    setAt(i);
    el?.scrollTo({ left: i * el.clientWidth, behavior: window.matchMedia(STILL).matches ? "auto" : "smooth" });
  };
  if (!s?.picture || shown.length === 0) return null;
  const now = Math.min(at, shown.length - 1);
  const title = s.title || t("shabnam.dotsTitle");
  return (
    <section aria-labelledby="home-spots" className="shabnam-spots">
      <h2 id="home-spots" className={s.title ? "shabnam-h2 shabnam-head" : "sr-only"}>
        <Title text={title} />
      </h2>
      <div className="shabnam-spots-row">
        <div className="shabnam-spots-photo">
          <div style={shape ? ({ "--shape": shape } as CSSProperties) : undefined}>
            <img ref={photo} src={s.picture} alt="" loading="lazy" decoding="async" />
            {shape !== null &&
              shown.map((d, i) => (
                <button
                  key={`${d.product.id}-${i}`}
                  type="button"
                  aria-label={d.product.name}
                  aria-current={i === now || undefined}
                  onClick={() => go(i)}
                  className={focus}
                  style={{ left: `${d.x}%`, top: `${d.y}%` }}
                />
              ))}
          </div>
        </div>
        <div className="shabnam-spots-goods">
          <ul
            ref={track}
            className="no-scrollbar"
            onScroll={(e) => {
              const { scrollLeft, clientWidth } = e.currentTarget;
              const place = scrollLeft / Math.max(1, clientWidth);
              // On its way to a dot's product it passes others; only a stop counts.
              if (Math.abs(place - Math.round(place)) < 0.02) setAt(Math.round(place));
            }}
          >
            {shown.map((d, i) => (
              <li key={`${d.product.id}-${i}`} inert={i !== now}>
                <HomeCard product={d.product} sharedLead={sharedLead} variant="center" />
              </li>
            ))}
          </ul>
          {shown.length > 1 && (
            <p className="shabnam-spots-go">
              <button type="button" aria-label={t("home.outfitPrev")} disabled={now === 0} onClick={() => go(now - 1)} className={focus}>
                <ChevronLeftIcon className="h-4 w-4" strokeWidth={1.6} />
              </button>
              <button type="button" aria-label={t("home.outfitNext")} disabled={now === shown.length - 1} onClick={() => go(now + 1)} className={focus}>
                <ChevronRightIcon className="h-4 w-4" strokeWidth={1.6} />
              </button>
            </p>
          )}
          <p role="status" className="sr-only">
            {shown[now].product.name}
          </p>
        </div>
      </div>
      <Demo on={s.sample} />
    </section>
  );
}

// ── What suits whom ─────────────────────────────────────────────────────────

const COLUMNS = [
  ["a", "productA"],
  ["b", "productB"],
  ["c", "productC"],
  ["d", "productD"],
] as const;

export function Match({ info, known }: Pick<Known, "info" | "known">) {
  const { t } = useTranslations();
  const s = sectionOf<MatchSection>(info, "match");
  const goods = useGoods(COLUMNS.map(([, field]) => s?.[field]), known);
  const columns = COLUMNS.flatMap(([key, field]) => {
    const product = goods.get(s?.[field] ?? "");
    return product ? [{ key, product }] : [];
  });
  const rows = (s?.rows ?? []).filter((r) => r.label).slice(0, 12);
  if (!s || columns.length < 2 || rows.length === 0) return null;
  return (
    <section aria-labelledby="home-match" className="shabnam-match shabnam-bleed">
      {s.eyebrow && <p className="shabnam-match-eyebrow">{s.eyebrow}</p>}
      <h2 id="home-match" className="shabnam-h2">
        <Title text={s.title || t("shabnam.matchTitle")} />
      </h2>
      <div className="shabnam-match-scroll no-scrollbar" tabIndex={0} role="group" aria-labelledby="home-match">
        <table style={{ "--columns": columns.length } as CSSProperties}>
          <thead>
            <tr>
              <td />
              {columns.map(({ key, product: p }) => (
                <th key={key} scope="col">
                  <Link href={`/products/${p.id}`} className={focus}>
                    {p.image && <img src={p.image} alt="" loading="lazy" decoding="async" />}
                    <span>{p.name}</span>
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <th scope="row">{r.label}</th>
                {columns.map(({ key }) => (
                  <td key={key}>
                    {r[key] ? (
                      <>
                        <svg viewBox="0 0 20 20" aria-hidden>
                          <circle cx="10" cy="10" r="9" fill="currentColor" />
                          <path d="M6 10.2l2.7 2.7L14 7.6" fill="none" stroke="var(--shabnam-match-ground)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <span className="sr-only">{t("shabnam.yes")}</span>
                      </>
                    ) : (
                      <span className="sr-only">{t("shabnam.no")}</span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td />
              {columns.map(({ key, product: p }) => (
                <td key={key}>
                  <Link href={`/products/${p.id}`} aria-label={`${t("home.viewProduct")}: ${p.name}`} className={`shabnam-match-open ${focus}`}>
                    {t("home.viewProduct")}
                  </Link>
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
      {(s.endLeft || s.endRight) && (
        <div className="shabnam-match-end">
          {s.endTitle && <h3>{s.endTitle}</h3>}
          {s.endLeft && <p>{s.endLeft}</p>}
          {s.endRight && <p>{s.endRight}</p>}
        </div>
      )}
      <Demo on={s.sample} />
    </section>
  );
}

// ── Clips with a product under each ─────────────────────────────────────────

/** A tall silent clip. It runs while on screen; a tap stops it and starts it again. One who asked for less motion or data starts it by hand. */
function Clip({ video, picture, name }: { video?: string; picture?: string; name: string }) {
  const { t } = useTranslations();
  const ref = useRef<HTMLVideoElement>(null);
  const [running, setRunning] = useState(false);
  const [broken, setBroken] = useState(false);
  const held = useRef(false);
  useEffect(() => {
    const clip = ref.current;
    if (!clip || typeof IntersectionObserver === "undefined") return;
    const spare = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (window.matchMedia(STILL).matches || spare) held.current = true;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) clip.pause();
        // A browser may refuse to start it (battery saver): the picture and the button stay.
        else if (!held.current) void clip.play().catch(() => {});
      },
      { threshold: 0.25 },
    );
    seen.observe(clip);
    return () => seen.disconnect();
  }, [video]);
  return (
    <div className="shabnam-clip">
      {picture && <img src={picture} alt="" loading="lazy" decoding="async" />}
      {video && !broken && (
        <>
          <video ref={ref} src={video} muted loop playsInline disablePictureInPicture preload="none" aria-hidden tabIndex={-1} onPlaying={() => setRunning(true)} onPause={() => setRunning(false)} onError={() => setBroken(true)} />
          <button
            type="button"
            aria-label={`${t(running ? "shopVideo.pause" : "shopVideo.play")}: ${name}`}
            data-running={running || undefined}
            className={focus}
            onClick={() => {
              const clip = ref.current;
              if (!clip) return;
              held.current = !clip.paused;
              if (clip.paused) void clip.play().catch(() => {});
              else clip.pause();
            }}
          >
            <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden>
              <path d="M4 2.5v11l9-5.5z" />
            </svg>
          </button>
        </>
      )}
    </div>
  );
}

function PriceLine({ card }: { card: CardModel }) {
  const { t } = useTranslations();
  return (
    <p className="shabnam-mini-price" data-sale={card.was !== null || undefined}>
      {card.soldOut ? t("product.soldOut") : `${card.amount} ${card.suffix}`}
    </p>
  );
}

function BuyHere({ card }: { card: CardModel }) {
  const { t } = useTranslations();
  const { qty, left, add } = useAdd({ id: card.id, name: card.name, price: card.price, max: card.max });
  const [wanted, setWanted] = useState(1);
  const count = Math.min(wanted, Math.max(1, left));
  return (
    <>
      <Step count={count} left={left} onChange={setWanted} />
      <button type="button" disabled={left < 1} onClick={() => add(count) && setWanted(1)} className={`shabnam-btn shabnam-btn--ink ${focus}`}>
        {left < 1 ? t("product.maxReached") : t("product.addToCart")}
      </button>
      <p role="status" className="shabnam-mini-count">
        {qty > 0 ? t("product.inCart").replace("{count}", String(qty)) : ""}
      </p>
    </>
  );
}

/** The product under a clip, and the sheet that rises over the clip to buy it there. The card's `variant: "mini"`. */
export function MiniCard({ card }: { card: CardModel }) {
  const { t } = useTranslations();
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const closer = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(false);
  // Focus goes in with the sheet, and back to the button once that can take it again.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open) closer.current?.focus({ preventScroll: true });
    else if (wasOpen.current) opener.current?.focus({ preventScroll: true });
    wasOpen.current = open;
  }, [open]);
  const href = `/products/${card.id}`;
  const face = (
    <>
      {/* Too small for the label; the product's page has it. */}
      <CardPhoto card={{ ...card, pill: null }} tile="shabnam-mini-photo" />
      <div className="shabnam-mini-words">
        <h3 className="line-clamp-2 break-words">{card.name}</h3>
        <PriceLine card={card} />
      </div>
    </>
  );
  return (
    <>
      <div className="shabnam-mini" inert={open}>
        <Link href={href} aria-label={card.spoken} className={`shabnam-mini-face ${focus}`}>
          {face}
        </Link>
        <button ref={opener} type="button" aria-expanded={open} aria-label={`${t("shabnam.quickBuy")}: ${card.name}`} onClick={() => setOpen(true)} className={`shabnam-mini-open ${focus}`}>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.3} strokeLinecap="round" aria-hidden>
            <path d="M8 2.5v11M2.5 8h11" />
          </svg>
        </button>
      </div>
      <div role="group" aria-label={`${t("shabnam.quickBuy")}: ${card.name}`} className="shabnam-buy" data-open={open || undefined} inert={!open} onKeyDown={(e) => e.key === "Escape" && close()}>
        <button ref={closer} type="button" aria-label={t("common.close")} onClick={close} className={`shabnam-buy-close ${focus}`}>
          <CloseIcon className="h-4 w-4" strokeWidth={1.3} />
        </button>
        <div className="shabnam-buy-body">
          <div className="shabnam-mini-face">{face}</div>
          {card.orderLabel && <p className="shabnam-order">{card.orderLabel}</p>}
          {/* Sizes and colours are chosen on the product's own page, where the stock of each is known. */}
          {!card.soldOut && card.price > 0 && !card.hasOptions && <BuyHere card={card} />}
          <Link href={href} className={`shabnam-btn ${card.hasOptions ? "shabnam-btn--ink" : "shabnam-btn--line"} ${focus}`}>
            {t(card.hasOptions ? "home.viewProduct" : "shabnam.fullDetails")}
          </Link>
        </div>
      </div>
    </>
  );
}

export function Videos({ info, known, sharedLead }: Known) {
  const { t } = useTranslations();
  const s = sectionOf<VideosSection>(info, "videos");
  const items = (s?.items ?? []).filter((i) => i.video || i.picture).slice(0, 8);
  const goods = useGoods(items.map((i) => i.product), known);
  const shown = items.flatMap((i) => {
    const product = i.product ? goods.get(i.product) : undefined;
    return product ? [{ ...i, product }] : [];
  });
  if (!s || shown.length === 0) return null;
  return (
    <section aria-labelledby="home-videos" className="shabnam-videos">
      <h2 id="home-videos" className="shabnam-h2 shabnam-head">
        <Title text={s.title || t("shabnam.videosTitle")} />
      </h2>
      <ul className="no-scrollbar">
        {shown.map((i, n) => (
          <li key={`${i.product.id}-${n}`}>
            <Clip video={i.video} picture={i.picture} name={i.product.name} />
            <HomeCard product={i.product} sharedLead={sharedLead} variant="mini" />
          </li>
        ))}
      </ul>
      <Demo on={s.sample} />
    </section>
  );
}

"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from any host */

import dynamic from "next/dynamic";
import Link from "@/app/components/ShopLink";
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import { toCatalogProduct, type CatalogProduct } from "@/lib/catalog-pages";
import { perksOf, type PageVideo } from "@/lib/chinni-product";
import { pageTexts, type PageText } from "@/lib/product-page";
import { getStoreProducts, type StoreInfo } from "@/lib/store-api";
import { getStoreSlugClient } from "@/lib/store-slug";
import { sectionOf, type SectionLink } from "@/lib/theme-sections";
import { HomeCard } from "../../HomeContent";
import type { ProductViewProduct } from "../../ProductView";
import { useFulfilmentLines } from "../../shop-facts";
import { TelegramIcon } from "../../icons/ShopIcons";
import { productDetail } from "../motion";
import { categoryHref, focus } from "../parts";
import type { SohaPages } from "./chrome";
import { Arrows, Rise, RowLine, Title, useRow } from "./chinni-bits";

// What Chinni's product page says about one product, after the same blocks of
// the Gathergoods demo. Beside the photos: marks with icons, the description,
// the real stock, clips, delivery and other terms, folding sections, goods
// that go with it. Under them: the ways of cooking, tall picture cards, a
// picture with numbered parts, a wide picture with folding panels.
//
// The words come from the product's own `page` (lib/product-page and
// lib/chinni-product) and from the shop's sections `productPanel`,
// `productFolds`, `cooking` and `productBanner`. A block without its own
// words is not there at all; the theme's samples are for the owner's preview
// only and say so. Paint: app/soha/chinni-product.css.

type Product = { product: ProductViewProduct };
type Info = { info: StoreInfo | null };
type Slot<K extends keyof SohaPages> = NonNullable<SohaPages[K]> extends React.ComponentType<infer P> ? P : never;

const WORDS = {
  uz: { sample: "Namuna: xaridorga koʻrinmaydi", videos: "Video lavhalar", play: "{n}-videoni koʻrish", stories: "Mahsulotga yaqindan qarang", parts: "Qismlari bilan tanishing", cooking: "Pishirish usullari", kg: "kg" },
  ru: { sample: "Образец: покупатель его не видит", videos: "Видео о товаре", play: "Смотреть видео {n}", stories: "Рассмотрите товар поближе", parts: "Из чего он состоит", cooking: "Способы приготовления", kg: "кг" },
  en: { sample: "Sample: shoppers do not see it", videos: "Product videos", play: "Play video {n}", stories: "Take a closer look", parts: "Get to know its parts", cooking: "Ways to cook", kg: "kg" },
};
function useWords() {
  const { locale } = useTranslations();
  return WORDS[locale as keyof typeof WORDS] ?? WORDS.uz;
}

const isSample = (product: ProductViewProduct) => product.id.startsWith("sample-");

/** Marks the theme's sample words in the owner's preview. */
function Demo({ on }: { on?: boolean }) {
  const words = useWords();
  return on ? <small className="chinni-demo">{words.sample}</small> : null;
}

// ── Icons an owner can pick ────────────────────────────────────────────────

const ICONS: Record<string, ReactNode> = {
  fire: <path d="M12 3c.6 3.600 5.500 5.500 5.500 11a5.500 5.500 0 0 1-11 0c0-2 .9-3.400 2-4.500.3 1.500 1 2.300 1.900 2.700C10 9 10.300 5.500 12 3Z" />,
  clean: <path d="M8.500 3h6l2 2.500h-3V9l3.500 3v9H8v-9l2.500-3V5.500H7M8 15h9" />,
  shield: <path d="M12 3 5 5.500V11c0 5 3 8 7 10 4-2 7-5 7-10V5.500L12 3Zm-3 9 2.300 2.300L15.500 10" />,
  layers: <path d="m12 3 9 4.500-9 4.500-9-4.500L12 3Zm-9 9 9 4.500 9-4.500M3 16.500 12 21l9-4.500" />,
  leaf: <path d="M20 4C10 4 5 8.500 5 14c0 3 2 5 5 5 6 0 10-5 10-15ZM4 21c2-5 5-8 10-11" />,
  drop: <path d="M12 3c4 5 6 8 6 11.500a6 6 0 0 1-12 0C6 11 8 8 12 3Z" />,
  size: <path d="M3 8h18v8H3V8Zm4 0v4m4-4v3m4-3v4m4-4v3" />,
  light: <path d="M6 20 15 11m-7 2c-1-5 3-9 12-9 0 9-4 13-9 12M12 14V9" />,
  back: <path d="M8 5 4 9l4 4M4 9h11a5 5 0 0 1 0 10H8" />,
  truck: <path d="M3 6h11v10H3V6Zm11 4h4l3 3v3h-7v-6ZM7 18.500a1.500 1.500 0 1 0 0-.1Zm10 0a1.500 1.500 0 1 0 0-.1Z" />,
  clock: <path d="M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17ZM12 8v4.500l3 2" />,
  card: <path d="M3 6h18v12H3V6Zm0 4h18M6.500 14.500h4" />,
  tick: <path d="m5 12.500 4.500 4.500L19 7.500" />,
};
function Icon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {Object.hasOwn(ICONS, name) ? ICONS[name] : ICONS.tick}
    </svg>
  );
}

// ── Beside the photos ──────────────────────────────────────────────────────

/** The shop's settings of the panel: whether the number left is shown, and terms besides delivery ("Qaytarish"). */
type PanelSection = { stock?: boolean; terms?: { icon?: string; text?: string }[] };

/** Between the price and the choices: marks, the description, how many are left. */
export function ProductLead({ product, description, info, left, soldOut, lowStock, onOrder, weighed }: Slot<"ProductLead">) {
  const { t } = useTranslations();
  const words = useWords();
  const sample = isSample(product);
  const perks = product.more?.perks ?? [];
  // The number is the stock itself. A sample has none, so it gets no number.
  const counted = sectionOf<PanelSection>(info, "productPanel")?.stock === true && !soldOut && !lowStock && !onOrder;
  const count = sample || left === null ? null : Math.floor(left);
  if (perks.length === 0 && !description && !counted) return null;
  return (
    <div className="chinni-lead">
      {perks.length > 0 && (
        <ul className="chinni-perks">
          {perks.map((p, i) => (
            <li key={i}>
              <Icon name={p.icon} />
              <span>{p.text}</span>
            </li>
          ))}
        </ul>
      )}
      {description && <About key={product.id} text={description} />}
      {counted && (
        <p className="chinni-left">
          <span aria-hidden />
          {t("product.inStock")}
          {count !== null && ` (${count}${weighed ? ` ${words.kg}` : ""})`}
        </p>
      )}
      <Demo on={sample && Boolean(perks.length || description)} />
    </div>
  );
}

/** The description in four lines, the rest at a press. */
function About({ text }: { text: string }) {
  const { t } = useTranslations();
  const id = useId();
  const ref = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || open) return;
    const seen = new ResizeObserver(() => setLong(el.scrollHeight > el.clientHeight + 1));
    seen.observe(el);
    return () => seen.disconnect();
  }, [open]);
  return (
    <div className="chinni-about-goods">
      <p ref={ref} id={id} data-open={open || undefined}>
        {text}
      </p>
      {(long || open) && (
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className={focus}>
          {t(open ? "productOptions.less" : "productOptions.more")}
        </button>
      )}
    </div>
  );
}

/** The shop's clips about the product, tall cards in a row; one plays at a time. */
function Videos({ product }: Product) {
  const words = useWords();
  const { ref, onScroll, by, fits, atStart, atEnd } = useRow();
  const [playing, setPlaying] = useState(-1);
  const sample = isSample(product);
  // A sample has pictures only: nothing to play.
  const list = (product.more?.videos ?? []).filter((v) => v.video || sample);
  if (list.length === 0) return null;
  return (
    <section aria-labelledby="chinni-videos" className="chinni-videos">
      <div>
        <h2 id="chinni-videos" className="chinni-h4">
          {words.videos}
        </h2>
        {!fits && <Arrows bare onPrev={() => by(-1)} onNext={() => by(1)} atStart={atStart} atEnd={atEnd} />}
      </div>
      <ul ref={ref} onScroll={onScroll} className="no-scrollbar">
        {list.map((v, i) => (
          <li key={i}>
            <Video {...v} name={words.play.replace("{n}", String(i + 1))} on={playing === i} onPlay={() => setPlaying(i)} onStop={() => setPlaying((n) => (n === i ? -1 : n))} />
          </li>
        ))}
      </ul>
      <Demo on={sample} />
    </section>
  );
}

const PLAY = (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden>
    <path d="M4.500 2.500v11l9-5.500z" />
  </svg>
);

function Video({ video, picture, name, on, onPlay, onStop }: PageVideo & { name: string; on: boolean; onPlay: () => void; onStop: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  // Another card was started: this one falls silent.
  useEffect(() => {
    if (!on) ref.current?.pause();
  }, [on]);
  if (!video) {
    return (
      <>
        {picture && <img src={picture} alt="" loading="lazy" decoding="async" />}
        <span className="chinni-play">{PLAY}</span>
      </>
    );
  }
  return (
    <>
      <video
        ref={ref}
        // Without a picture of its own the clip shows its first frame.
        src={picture ? video : `${video}#t=0.1`}
        poster={picture ?? undefined}
        preload={picture ? "none" : "metadata"}
        playsInline
        controls={on}
        onPlay={onPlay}
        onPause={(e) => {
          // Dragging the time line also pauses; the controls stay for it.
          if (!e.currentTarget.seeking) onStop();
        }}
      />
      {!on && (
        <button
          type="button"
          aria-label={name}
          onClick={() => {
            onPlay();
            void ref.current?.play().catch(onStop);
          }}
          className={focus}
        >
          <span className="chinni-play">{PLAY}</span>
        </button>
      )}
    </>
  );
}

/** Delivery from the shop's settings and the terms it wrote itself as cards; picking up as a line under them. */
function Terms({ info }: Info) {
  const { t } = useTranslations();
  const lines = useFulfilmentLines(info);
  const panel = sectionOf<PanelSection>(info, "productPanel");
  const own = perksOf(panel?.terms, 3, 120);
  const cards = lines.filter((l) => l.key !== "pickup");
  const pickup = lines.find((l) => l.key === "pickup");
  return (
    <>
      {cards.length + own.length > 0 && (
        <ul aria-label={t("home.fulfilmentAria")} className="chinni-terms">
          {cards.map((l) => (
            <li key={l.key}>
              {l.icon}
              <p>
                <b>{l.label}</b>
                {l.detail && <span>{l.detail}</span>}
              </p>
            </li>
          ))}
          {own.map((l, i) => (
            <li key={i}>
              <Icon name={l.icon} />
              <p>{l.text}</p>
            </li>
          ))}
        </ul>
      )}
      {panel?.sample && own.length > 0 && <Demo on />}
      {pickup && (
        <div className="chinni-pickup">
          {pickup.icon}
          <p>
            <b>{pickup.label}</b>
            {pickup.detail && <span>{pickup.detail}</span>}
          </p>
        </div>
      )}
    </>
  );
}

function Fold({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="chinni-goods-fold">
      <summary className={focus}>
        <span>{title}</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" aria-hidden>
          <path d="M4 12h16" />
          <path d="M12 4v16" />
        </svg>
      </summary>
      <div>{children}</div>
    </details>
  );
}

/** The product's own folding sections, then those the shop writes once for every product. */
function Folds({ product, info }: Product & Info) {
  const shared = sectionOf<{ items?: PageText[] }>(info, "productFolds");
  const own = product.page?.folds ?? [];
  const common = pageTexts(shared?.items, 4);
  if (own.length + common.length === 0) return null;
  const fold = (f: PageText, demo: boolean, key: string) => (
    <Fold key={key} title={f.title}>
      <p>{f.text}</p>
      <Demo on={demo} />
    </Fold>
  );
  return (
    <div className="chinni-goods-folds">
      {own.map((f, i) => fold(f, isSample(product), `own-${i}`))}
      {common.map((f, i) => fold(f, shared?.sample === true, `shop-${i}`))}
    </div>
  );
}

function ShareLink({ label, to, children }: { label: string; to: (url: string, title: string) => string; children: ReactNode }) {
  return (
    <a
      href={to("", "")}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      // The page's address is read on the press: the server's page has no window,
      // and inside Telegram the hash carries the shopper's sign-in data.
      onClick={(e) => {
        e.currentTarget.href = to(encodeURIComponent(`${window.location.origin}${window.location.pathname}`), encodeURIComponent(document.title));
      }}
      className={focus}
    >
      {children}
    </a>
  );
}

function Share() {
  const { t } = useTranslations();
  return (
    <div className="chinni-share">
      <span>{t("common.share")}:</span>
      <ShareLink label="Telegram" to={(u, s) => `https://t.me/share/url?url=${u}&text=${s}`}>
        <TelegramIcon className="h-5 w-5" strokeWidth={1.7} />
      </ShareLink>
      <ShareLink label="Facebook" to={(u) => `https://www.facebook.com/sharer/sharer.php?u=${u}`}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} aria-hidden>
          <path d="M15.5 5H14a3 3 0 0 0-3 3v12M7.5 12h7.5" />
        </svg>
      </ShareLink>
      <ShareLink label="E-mail" to={(u, s) => `mailto:?subject=${s}&body=${u}`}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinejoin="round" aria-hidden>
          <path d="M3.5 6h17v12h-17zM4 6.5l8 6.5 8-6.5" />
        </svg>
      </ShareLink>
    </div>
  );
}

/** Three goods, a line each: those the owner put with this one, else one from each of the shop's other sections. */
function Pair({ product }: Product) {
  const { t } = useTranslations();
  const { id } = product;
  const [list, setList] = useState<CatalogProduct[]>([]);
  // A string, so that a new array of the same ids asks for nothing again.
  const chosen = (product.page?.together ?? []).filter((x) => x !== id).join("\n");
  const sample = isSample(product);
  useEffect(() => {
    if (sample && !chosen) return;
    let live = true;
    const find = async () => {
      // A deleted one is left out; the rest stand.
      const picked = chosen ? (await Promise.all(chosen.split("\n").map((x) => productDetail(x)))).filter((p) => p !== null) : [];
      if (picked.length > 0 || sample) return picked;
      const [own, { products }] = await Promise.all([productDetail(id), getStoreProducts({ limit: 40, page: 1, slug: getStoreSlugClient() })]);
      if (!own) return [];
      const others = products.filter((p) => p.categoryId !== own.categoryId && p.image && (p.quantity > 0 || p.preorder));
      const first = others.filter((p, i) => others.findIndex((q) => q.categoryId === p.categoryId) === i);
      return [...first, ...others.filter((p) => !first.includes(p))].slice(0, 3);
    };
    // It is an extra: without it the page is whole.
    void find().then((found) => live && setList(found.map(toCatalogProduct))).catch(() => {});
    return () => {
      live = false;
    };
  }, [id, chosen, sample]);
  if (list.length === 0) return null;
  return (
    <section aria-labelledby="chinni-pair" className="chinni-pair">
      <h2 id="chinni-pair" className="chinni-h3">
        {t("chinni.pair")}
      </h2>
      <ul>
        {list.map((p) => (
          <li key={p.id}>
            <HomeCard product={p} sharedLead={null} />
          </li>
        ))}
      </ul>
      <Demo on={sample} />
    </section>
  );
}

export function ChinniDetails({ product, info }: Slot<"Details">) {
  return (
    <>
      <Videos product={product} />
      <Terms info={info} />
      <Folds product={product} info={info} />
      <Share />
      <Pair product={product} />
    </>
  );
}

// ── Under the product ──────────────────────────────────────────────────────

/** Where a link goes; null for an address that is not a page. */
function linkHref(link: SectionLink | undefined): string | null {
  if (!link?.value) return null;
  if (link.type === "product") return `/products/${encodeURIComponent(link.value)}`;
  if (link.type === "category") return categoryHref(link.value);
  return /^(https?:\/\/|\/(?!\/))/.test(link.value) ? link.value : null;
}

type Way = { picture?: string; name?: string; link?: SectionLink };

/** The ways of cooking the shop filled in; the page asks it to know whether to show the categories instead. */
export function waysOf(info: StoreInfo | null) {
  const section = sectionOf<{ title?: string; items?: Way[] }>(info, "cooking");
  const items = (section?.items ?? []).filter((w) => w.picture && w.name?.trim()).slice(0, 12);
  return section && items.length > 0 ? { title: section.title?.trim(), sample: section.sample === true, items } : null;
}

/** Round pictures that go by on their own; under a pointer, a finger or the focus they stand. */
function Cooking({ info }: Info) {
  const words = useWords();
  const ways = waysOf(info);
  if (!ways) return null;
  const { items, sample } = ways;
  const moves = items.length > 3;
  // One run is wider than any window, so the next one follows without a gap.
  const run = moves ? Array.from({ length: Math.ceil(14 / items.length) * items.length }, (_, i) => items[i % items.length]) : items;
  const way = (w: Way, key: number, copy: boolean) => {
    // A sample category is nobody's shelf once the shop has goods of its own.
    const href = sample && !info?.samples?.empty ? null : linkHref(w.link);
    const inside = (
      <>
        <span className="chinni-zoom">
          <img src={w.picture} alt="" loading="lazy" decoding="async" />
        </span>
        <span className="chinni-way-name">{w.name}</span>
      </>
    );
    return (
      <li key={key} aria-hidden={copy || undefined}>
        {href ? (
          <Link href={href} tabIndex={copy ? -1 : undefined} className={focus}>
            {inside}
          </Link>
        ) : (
          <span>{inside}</span>
        )}
      </li>
    );
  };
  return (
    <Rise as="section" aria-labelledby="chinni-ways" className="chinni-ways">
      <h2 id="chinni-ways" className="chinni-h2">
        <Title>{ways.title || words.cooking}</Title>
      </h2>
      <div data-moves={moves || undefined} style={{ "--run": `${run.length * 5}s` } as CSSProperties}>
        <ul>{run.map((w, i) => way(w, i, i >= items.length))}</ul>
        {moves && (
          <ul aria-hidden data-copy>
            {run.map((w, i) => way(w, i, true))}
          </ul>
        )}
      </div>
      <Demo on={sample} />
    </Rise>
  );
}

/** Tall pictures with a name; the words come up under the pointer, on a phone they always stand. */
function Stories({ product }: Product) {
  const words = useWords();
  const { ref, onScroll, pos, fits } = useRow();
  const list = product.page?.stories ?? [];
  if (list.length === 0) return null;
  return (
    <section aria-labelledby="chinni-stories" className="chinni-stories chinni-wide">
      <Rise>
        <h2 id="chinni-stories" className="chinni-h2">
          <Title>{product.more?.storiesTitle || words.stories}</Title>
        </h2>
        {product.more?.storiesText && <p className="chinni-stories-text">{product.more.storiesText}</p>}
        <ul ref={ref} onScroll={onScroll} tabIndex={0} aria-labelledby="chinni-stories" className="no-scrollbar" data-few={list.length < 3 || undefined}>
          {list.map((s, i) => (
            <li key={i}>
              <div>
                <img src={s.picture} alt="" loading="lazy" decoding="async" />
                <div>
                  <h3>{s.title}</h3>
                  <div>
                    <p>{s.text}</p>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <RowLine pos={pos} fits={fits} />
        <Demo on={isSample(product)} />
      </Rise>
    </section>
  );
}

/** A picture with numbers on it, what each one is beside it. */
function Parts({ product }: Product) {
  const words = useWords();
  const [on, setOn] = useState(-1);
  const { partsPicture: picture = null, parts = [], partsTitle = "" } = product.more ?? {};
  if (!picture || parts.length === 0) return null;
  return (
    <Rise as="section" aria-labelledby="chinni-parts" className="chinni-parts">
      <h2 id="chinni-parts" className="chinni-h2">
        <Title>{partsTitle || words.parts}</Title>
      </h2>
      <div style={{ "--rows": Math.ceil(parts.length / 2) } as CSSProperties}>
        <div className="chinni-parts-picture">
          <img src={picture} alt="" loading="lazy" decoding="async" />
          {parts.map((p, i) => (
            <button
              key={i}
              type="button"
              aria-label={`${i + 1}: ${p.title}`}
              aria-describedby={`chinni-part-${i}`}
              data-on={i === on || undefined}
              onClick={() => setOn(i)}
              onFocus={() => setOn(i)}
              onBlur={() => setOn(-1)}
              onPointerEnter={() => setOn(i)}
              onPointerLeave={(e) => e.pointerType === "mouse" && setOn(-1)}
              style={{ left: `${p.x}%`, top: `${p.y}%` }}
              className={focus}
            >
              {i + 1}
            </button>
          ))}
        </div>
        <ol>
          {parts.map((p, i) => (
            <li key={i} id={`chinni-part-${i}`} data-on={i === on || undefined} style={{ "--row": Math.floor(i / 2) + 1 } as CSSProperties} onPointerEnter={() => setOn(i)} onPointerLeave={() => setOn(-1)}>
              <i aria-hidden>{i + 1}</i>
              <div>
                <h3>{p.title}</h3>
                {p.text && <p>{p.text}</p>}
              </div>
            </li>
          ))}
        </ol>
      </div>
      <Demo on={isSample(product)} />
    </Rise>
  );
}

type BannerSection = { picture?: string; title?: string; text?: string; items?: PageText[] };

/** A wide picture with a title on it and folding white panels along its foot. */
function Banner({ info }: Info) {
  const banner = sectionOf<BannerSection>(info, "productBanner");
  const items = pageTexts(banner?.items, 3);
  if (!banner?.picture || !banner.title?.trim()) return null;
  return (
    <Rise as="section" aria-labelledby="chinni-banner" className="chinni-banner">
      <div>
        <img src={banner.picture} alt="" loading="lazy" decoding="async" />
        <h2 id="chinni-banner" className="chinni-h1">
          {banner.title}
        </h2>
        {banner.text && <p>{banner.text}</p>}
        {items.length > 0 && (
          <div className="chinni-banner-items">
            {items.map((f, i) => (
              <Fold key={i} title={f.title} open={i === 0}>
                <ul>
                  {f.text
                    .split("\n")
                    .filter((line) => line.trim())
                    .map((line, n) => (
                      <li key={n}>{line}</li>
                    ))}
                </ul>
              </Fold>
            ))}
          </div>
        )}
      </div>
      <Demo on={banner.sample} />
    </Rise>
  );
}

// The shop's own sections, the same as on its home page.
const ChinniPress = dynamic(() => import("./chinni-tale").then((m) => m.ChinniPress));
const ChinniReviews = dynamic(() => import("./chinni-tale").then((m) => m.ChinniReviews));
const ChinniCare = dynamic(() => import("./chinni-tale").then((m) => m.ChinniCare));

/** Every block under the product, in the demo's order. */
export function ProductStory({ product, info }: Product & Info) {
  return (
    <>
      <Cooking info={info} />
      <Stories product={product} />
      <Parts product={product} />
      <Banner info={info} />
      {sectionOf(info, "press") && <ChinniPress info={info} />}
      {sectionOf(info, "reviews") && <ChinniReviews info={info} />}
      {sectionOf(info, "care") && <ChinniCare info={info} />}
    </>
  );
}

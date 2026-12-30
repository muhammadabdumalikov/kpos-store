"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */

import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import { toCatalogProduct, type CatalogProduct } from "@/lib/catalog-pages";
import { pageTexts, type PageShelf, type PageStory, type PageText } from "@/lib/product-page";
import type { StoreInfo } from "@/lib/store-api";
import { sectionOf } from "@/lib/theme-sections";
import { AddControl } from "../../AddControl";
import { ProductCard } from "../../ProductCard";
import type { ProductViewProduct } from "../../ProductView";
import { ChevronDownIcon, CloseIcon } from "../../icons/ShopIcons";
import { productDetail } from "../motion";
import { focus } from "../parts";
import type { SohaPages } from "./chrome";
import { Track } from "./dovon-blocks";
import { loadShelf, Pairs, Rows } from "./dovon-cart";

// What Dovon's product page tells about one product, after the same blocks of
// Shopify's Taiga demo: the photos at full size, a buy bar that follows down
// the page, folding texts, the ways to pay, a row of figures, picture cards,
// and rows of the same model's other sizes and of its extras.
// Everything comes from the product (lib/product-page) or from the shop's
// section `productFolds`; a block without its own words is not there at all.
// Paint: app/soha/dovon-product.css.

const WORDS = {
  uz: { sample: "Namuna", zoom: "Kattalashtirish", more: "Izoh", together: "Birga olish uchun", family: "Boshqa oʻlchamlari", addons: "Qoʻshimcha buyumlar", figures: "Xususiyatlari", bar: "Savatga tez qoʻshish" },
  ru: { sample: "Образец", zoom: "Увеличить", more: "Пояснение", together: "Берут вместе", family: "Другие размеры", addons: "Дополнения", figures: "Характеристики", bar: "Быстро в корзину" },
  en: { sample: "Sample", zoom: "Enlarge", more: "Note", together: "Goes well with", family: "Other sizes", addons: "Add-ons", figures: "Specifications", bar: "Quick add to cart" },
};
const useWords = () => WORDS[useTranslations().locale] ?? WORDS.uz;

const isSample = (product: ProductViewProduct) => product.id.startsWith("sample-");

/** Marks the theme's sample words in the owner's preview. */
function Demo() {
  return <span className="dovon-demo">{useWords().sample}</span>;
}

// ── The photos at full size ────────────────────────────────────────────────

/** Over one photo of the gallery: a press opens them all, this one first. */
export const DovonZoom: NonNullable<SohaPages["PhotoZoom"]> = ({ images, name, at, current }) => {
  const { t } = useTranslations();
  const words = useWords();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        data-part="zoom"
        // The photos beside it are out of view: the arrows reach them.
        tabIndex={current ? 0 : -1}
        aria-haspopup="dialog"
        aria-label={`${words.zoom}: ${t("product.photoN").replace("{n}", String(at + 1))}`}
        onClick={() => setOpen(true)}
      />
      {open && <Zoomed images={images} name={name} at={at} onClose={() => setOpen(false)} />}
    </>
  );
};

/** All the photos over the whole screen: one under another, on a phone side by side. */
function Zoomed({ images, name, at, onClose }: { images: string[]; name: string; at: number; onClose: () => void }) {
  const { t } = useTranslations();
  const ref = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    const ul = list.current;
    const li = ul?.children[at] as HTMLElement | undefined;
    if (!ul || !li) return;
    ul.scrollTo({ left: li.offsetLeft - ul.offsetLeft, top: li.offsetTop - ul.offsetTop, behavior: "instant" });
    ul.focus();
  }, [at]);
  return (
    <dialog ref={ref} className="dovon-zoom" aria-label={`${t("product.gallery")}: ${name}`} onClose={onClose}>
      {/* Closed by the browser first, which gives the focus back to the photo. */}
      <button type="button" onClick={() => ref.current?.close()} aria-label={t("common.close")} className={`dovon-zoom-close ${focus}`}>
        <CloseIcon className="h-6 w-6" strokeWidth={1.6} />
      </button>
      <ul ref={list} tabIndex={0} aria-label={t("product.gallery")} className="no-scrollbar">
        {images.map((src, i) => (
          <li key={src}>
            <img src={src} alt={`${name}, ${t("product.photoN").replace("{n}", String(i + 1))}`} decoding="async" />
            {images.length > 1 && (
              <span aria-hidden>
                {i + 1} / {images.length}
              </span>
            )}
          </li>
        ))}
      </ul>
    </dialog>
  );
}

// ── The buy bar ────────────────────────────────────────────────────────────

/** Under the add button: "in stock", only where the shop counts this product; and the bar. */
export const DovonBuy: NonNullable<SohaPages["ProductBuy"]> = ({ soldOut, max, ...line }) => {
  const { t } = useTranslations();
  return (
    <>
      {!soldOut && Number.isFinite(max) && max > 0 && (
        <p className="dovon-instock">
          <span aria-hidden />
          {t("product.inStock")}
        </p>
      )}
      {!soldOut && <BuyBar max={max} {...line} />}
    </>
  );
};

// The view stretched past the page's end: a jump over the block is then seen too.
const FAR = "100000px";

/** At the bottom edge once the buttons above have gone by, until the shop's footer comes. */
function BuyBar({ id, name, price, max, options, beforeAdd, photo, amount, unit }: Omit<ComponentProps<NonNullable<SohaPages["ProductBuy"]>>, "soldOut">) {
  const words = useWords();
  const mark = useRef<HTMLSpanElement>(null);
  const [passed, setPassed] = useState(false);
  const [end, setEnd] = useState(false);
  useEffect(() => {
    const buy = mark.current?.closest('[data-part="buy"]');
    if (!buy) return;
    const row = new IntersectionObserver(([e]) => setPassed(!e.isIntersecting), { rootMargin: `0px 0px ${FAR} 0px` });
    row.observe(buy);
    const footer = document.querySelector(".dovon-footer");
    const foot = new IntersectionObserver(([e]) => setEnd(e.isIntersecting), { rootMargin: `${FAR} 0px -100px 0px` });
    if (footer) foot.observe(footer);
    return () => {
      row.disconnect();
      foot.disconnect();
    };
  }, []);
  return (
    <>
      <span ref={mark} hidden />
      {passed && !end && (
        <div role="region" aria-label={words.bar} className="dovon-buybar">
          {photo && <img src={photo} alt="" />}
          <p>
            <b className="line-clamp-2 break-words">{name}</b>
            {amount}
          </p>
          <div>
            <AddControl id={id} name={name} price={price} max={max} soldOut={false} unit={unit ?? null} size="lg" tone="primary" options={options} beforeAdd={beforeAdd} />
          </div>
        </div>
      )}
    </>
  );
}

// ── Beside the photos ──────────────────────────────────────────────────────

function Fold({ title, demo, children }: { title: string; demo: boolean; children: ReactNode }) {
  return (
    <details>
      <summary className={focus}>
        <span className="min-w-0 break-words">{title}</span>
        <ChevronDownIcon className="h-5 w-5 shrink-0" />
      </summary>
      {demo && <Demo />}
      <p className="whitespace-pre-line break-words">{children}</p>
    </details>
  );
}

/** The product's own folding texts ("Asosiy xususiyatlari", "Texnik maʼlumot"). */
export function OwnFolds({ product }: { product: ProductViewProduct }) {
  return (product.page?.folds ?? []).map((f, i) => (
    <Fold key={i} title={f.title} demo={isSample(product)}>
      {f.text}
    </Fold>
  ));
}

/** Those the shop writes once for every product ("Yetkazish va qaytarish"). */
export const sharedFolds = (info: StoreInfo | null): { items: PageText[]; sample: boolean } => {
  const section = sectionOf<{ items?: PageText[] }>(info, "productFolds");
  return { items: pageTexts(section?.items, 4), sample: section?.sample === true };
};

export function SharedFolds({ info }: { info: StoreInfo | null }) {
  const { items, sample } = sharedFolds(info);
  return items.map((f, i) => (
    <Fold key={i} title={f.title} demo={sample}>
      {f.text}
    </Fold>
  ));
}

/** The ways to pay the shop has switched on, and only those. */
export function PayWays({ info }: { info: StoreInfo | null }) {
  const { t } = useTranslations();
  const p = info?.payment;
  const ways = [p?.rahmat && t("payment.onlineCaption"), p?.cardTransfer && t("payment.cardOnlyTitle"), p?.onReceipt && t("payment.payLater")].filter((w): w is string => Boolean(w));
  if (ways.length === 0) return null;
  return (
    <section aria-labelledby="dovon-pay" className="dovon-pay">
      <h2 id="dovon-pay">{t("shabnam.payWith")}</h2>
      <ul>
        {ways.map((w) => (
          <li key={w}>{w}</li>
        ))}
      </ul>
    </section>
  );
}

/** Products by their ids, in the owner's order: from the shop's first page, the rest asked for one by one.
 *  Undefined until they are all in; a deleted one is left out. */
function useGoods(ids: string[]): CatalogProduct[] | undefined {
  // A string, so that a new array of the same ids asks for nothing again.
  const key = ids.join("\n");
  const [held, setHeld] = useState<{ key: string; goods: CatalogProduct[] } | null>(null);
  useEffect(() => {
    if (!key) return;
    let live = true;
    void loadShelf()
      .then((shelf) => Promise.all(key.split("\n").map(async (id) => shelf.find((p) => p.id === id) ?? productDetail(id).then((p) => p && toCatalogProduct(p)))))
      .then((all) => live && setHeld({ key, goods: all.filter((p) => p !== null) }));
    return () => {
      live = false;
    };
  }, [key]);
  if (!key) return NONE;
  return held?.key === key ? held.goods : undefined;
}
const NONE: CatalogProduct[] = [];

/** The goods the shop put with this one; without any, the page picks up to three itself. */
export function Together({ product, id }: { product: ProductViewProduct; id: string }) {
  const words = useWords();
  const goods = useGoods((product.page?.together ?? []).filter((x) => x !== product.id));
  if (!goods) return null;
  if (goods.length === 0) return <Pairs id={id} />;
  return (
    <section aria-labelledby="dovon-together" className="dovon-more dovon-pairs">
      <h2 id="dovon-together">{words.together}</h2>
      <Rows goods={goods} />
    </section>
  );
}

// ── Under the product ──────────────────────────────────────────────────────

/** One figure: its name, the first line of its text large, the further lines behind the mark. */
function Figure({ title, text }: PageText) {
  const words = useWords();
  const [open, setOpen] = useState(false);
  const [value, ...rest] = text.split("\n");
  const note = rest.join("\n").trim();
  return (
    <li>
      <h3>{title}</h3>
      <p data-long={value.length > 24 || undefined}>{value}</p>
      {note && (
        <button type="button" aria-expanded={open} aria-label={`${words.more}: ${title}`} onClick={() => setOpen(!open)} className={focus}>
          <span aria-hidden>i</span>
        </button>
      )}
      {note && open && <p className="dovon-figure-note">{note}</p>}
    </li>
  );
}

/** The product in figures: capacity, weight, size, cloth. */
export function Figures({ product }: { product: ProductViewProduct }) {
  const words = useWords();
  const facts = product.page?.facts ?? [];
  if (facts.length === 0) return null;
  return (
    <section aria-label={words.figures} data-rise="" className="dovon-figures">
      {isSample(product) && <Demo />}
      <ul data-count={Math.min(facts.length, 4)}>
        {facts.map((f, i) => (
          <Figure key={i} {...f} />
        ))}
      </ul>
    </section>
  );
}

/** Three stories or more: the first three are cards beside each other. */
export function StoryCards({ product }: { product: ProductViewProduct }) {
  const stories = product.page?.stories ?? [];
  if (stories.length < 3) return null;
  const { storiesTitle: title, storiesText: text } = product.more ?? {};
  return (
    <div data-rise="" className="dovon-three dovon-tales">
      {(title || text) && (
        <div className="dovon-tales-head">
          {title && <h2 className="dovon-title break-words">{title}</h2>}
          {text && <p className="whitespace-pre-line break-words">{text}</p>}
        </div>
      )}
      <Track>
        {stories.slice(0, 3).map((s, i) => (
          <li key={i}>
            <img src={s.picture} alt="" loading="lazy" decoding="async" />
            <div>
              <h2 className="break-words">{s.title}</h2>
              <p className="whitespace-pre-line break-words">{s.text}</p>
              {isSample(product) && <Demo />}
            </div>
          </li>
        ))}
      </Track>
    </div>
  );
}

/** What the cards leave: a picture and its words side by side, turn about. */
export function StoryHalves({ product }: { product: ProductViewProduct }) {
  const stories: PageStory[] = product.page?.stories ?? [];
  return stories.slice(stories.length < 3 ? 0 : 3).map((s, i) => (
    <section key={i} data-rise="" data-turned={i % 2 === 1 || undefined} className="dovon-story dovon-half">
      <div className="dovon-story-photo">
        <img src={s.picture} alt="" loading="lazy" decoding="async" />
      </div>
      <div>
        <h2 className="dovon-title break-words">{s.title}</h2>
        {isSample(product) && <Demo />}
        <p className="whitespace-pre-line break-words">{s.text}</p>
      </div>
    </section>
  ));
}

function Shelf({ id, title, shelf, demo }: { id: string; title: string; shelf: PageShelf; demo: boolean }) {
  const goods = useGoods(shelf.products);
  if (!goods?.length) return null;
  return (
    <section aria-labelledby={id} className="dovon-shelf">
      <h2 id={id} className="dovon-title break-words">
        {shelf.title || title}
      </h2>
      {shelf.text && (
        <p className="whitespace-pre-line break-words">
          {shelf.text} {demo && <Demo />}
        </p>
      )}
      <Track>
        {goods.map((p) => (
          <li key={p.id}>
            <ProductCard {...p} />
          </li>
        ))}
      </Track>
    </section>
  );
}

/** The same model in its other sizes, then what can be added to it. */
export function Shelves({ product }: { product: ProductViewProduct }) {
  const words = useWords();
  const page = product.page;
  if (!page) return null;
  return (
    <>
      {page.family && <Shelf id="dovon-family" title={words.family} shelf={page.family} demo={isSample(product)} />}
      {page.addons && <Shelf id="dovon-addons" title={words.addons} shelf={page.addons} demo={isSample(product)} />}
    </>
  );
}

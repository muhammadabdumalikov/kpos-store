"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */

import Link from "@/app/components/ShopLink";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import { toCatalogProduct, type CatalogProduct } from "@/lib/catalog-pages";
import { SORT_VALUES, type SortValue } from "@/lib/catalog-sort";
import { formatPhone } from "@/lib/format";
import { getStoreProducts } from "@/lib/store-api";
import { storeContacts } from "@/lib/store-contacts";
import { getStoreSlugClient } from "@/lib/store-slug";
import { useStoreInfo } from "@/lib/use-store-info";
import { ProductCard } from "../../ProductCard";
import { BoxIcon, CheckLineIcon, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, CloseIcon, SearchIcon, TelegramIcon } from "../../icons/ShopIcons";
import { useFulfilmentLines } from "../../shop-facts";
import { productDetail } from "../motion";
import { focus } from "../parts";
import type { SohaPages } from "./chrome";
import { LavhaDialog } from "./lavha-dialog";

// Lavha's catalogue, product and cart pages, laid out as Shopify's Impulse
// demo lays out its own (looked at 2026-12-29, written anew). They only fill
// the shared pages' slots (looks/chrome.ts): what is listed, picked, counted
// and ordered stays with those pages. Paint: app/soha/lavha.css.

/** A titled part that folds: the filter's groups and the product's facts. */
function Fold({ title, first = false, children }: { title: string; first?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(first);
  const id = useId();
  return (
    <div className="lv-part" data-open={open || undefined}>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((v) => !v)} className={focus}>
        {title}
        <ChevronDownIcon className="h-4 w-4" strokeWidth={1.8} />
      </button>
      <div id={id} inert={!open}>
        <div>{children}</div>
      </div>
    </div>
  );
}

/* ── Catalogue ── */

const Sliders = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" aria-hidden className="h-5 w-5">
    <path d="M2 6.5h9m4 0h3M2 13.5h3m4 0h9" />
    <circle cx="13" cy="6.5" r="2" />
    <circle cx="7" cy="13.5" r="2" />
  </svg>
);

/** The grey plate over the goods: what is listed, and the shop's own delivery terms under it. */
const CatalogTop: SohaPages["CatalogTop"] = ({ heading, category, query, go }) => {
  const { t } = useTranslations();
  const line = useFulfilmentLines(useStoreInfo()).findLast((l) => l.detail);
  return (
    <div className="lv-plate">
      <h1>{heading}</h1>
      {(line || category || query) && (
        <div>
          {line && (
            <p>
              {line.label}: {line.detail}
            </p>
          )}
          {(category || query) && (
            <button type="button" onClick={() => go({ category: "", q: "" })} className={`lv-btn lv-btn-line ${focus}`}>
              {t("home.allProducts")}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

const SORT_NAMES: Record<SortValue, string> = { new: "catalog.sort.new", price_asc: "catalog.sort.priceAsc", price_desc: "catalog.sort.priceDesc" };

const CatalogTools: SohaPages["CatalogTools"] = ({ categories, category, sort, total, pending, go }) => {
  const { t } = useTranslations();
  const [open, setOpen] = useState(false);
  const name = useId();
  return (
    <div data-part="tools" className="lv-tools-row">
      {categories.length > 0 && (
        <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className={`lv-filter ${focus}`}>
          <Sliders />
          {t("lavha.filter")}
          {category && <i aria-hidden />}
        </button>
      )}
      <p aria-live="polite">{t("catalog.count").replace("{count}", String(total))}</p>
      <div className="lv-sort">
        <select aria-label={t("catalog.sortAria")} value={sort} onChange={(e) => go({ sort: e.target.value as SortValue })} className={focus}>
          {SORT_VALUES.map((v) => (
            <option key={v} value={v}>
              {t(SORT_NAMES[v])}
            </option>
          ))}
        </select>
        <ChevronDownIcon className="h-4 w-4" strokeWidth={1.8} />
      </div>
      <LavhaDialog open={open} onClose={() => setOpen(false)} label={t("lavha.filter")} title={t("lavha.filter")} place="left">
        <div className="lv-filters" aria-busy={pending || undefined}>
          <Fold title={t("home.categories")} first>
            <ul role="radiogroup" aria-label={t("catalog.selectCategory")}>
              {[{ id: "", name: t("common.all") }, ...categories].map((c) => (
                <li key={c.id}>
                  <label>
                    <input type="radio" name={name} checked={category === c.id} onChange={() => go({ category: c.id })} />
                    <i aria-hidden>
                      <CheckLineIcon className="h-3 w-3" strokeWidth={3} />
                    </i>
                    {c.name}
                  </label>
                </li>
              ))}
            </ul>
          </Fold>
        </div>
      </LavhaDialog>
    </div>
  );
};

/* ── Product ── */

/** The sample has no trail over the photo; the category stands under the facts. */
const Crumbs = () => null;

/** Photos keep their own shape within these limits. */
const TALLEST = 2 / 3;
const WIDEST = 4 / 3;

/**
 * The photos: on a wide screen one large photo that cross-fades, its thumbs
 * down the left; on a phone a strip swiped from edge to edge with dots under
 * it. The round button (or a click on the photo) opens it over the page.
 */
const Gallery: SohaPages["Gallery"] = ({ images, name, soldOut }) => {
  const { t } = useTranslations();
  const [failed, setFailed] = useState<string[]>([]);
  const [ratio, setRatio] = useState(TALLEST);
  const [at, setAt] = useState(0);
  const [zoom, setZoom] = useState(false);
  const strip = useRef<HTMLDivElement>(null);
  const thumbs = useRef<HTMLUListElement>(null);

  const shown = images.filter((src) => !failed.includes(src));
  const many = shown.length > 1;
  const now = Math.min(at, shown.length - 1);
  const fail = (src: string) => setFailed((l) => (l.includes(src) ? l : [...l, src]));
  const measure = (el: HTMLImageElement) => {
    if (el.naturalWidth > 0 && el.naturalHeight > 0) setRatio(Math.min(WIDEST, Math.max(TALLEST, el.naturalWidth / el.naturalHeight)));
  };
  const goTo = (i: number) => {
    const next = (i + shown.length) % shown.length;
    setAt(next);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const el = strip.current;
    if (el && el.scrollWidth > el.clientWidth + 1) el.scrollTo({ left: next * el.clientWidth, behavior: calm ? "auto" : "smooth" });
    const list = thumbs.current;
    const thumb = list?.children[next] as HTMLElement | undefined;
    if (list && thumb) list.scrollTo({ top: thumb.offsetTop - list.clientHeight / 2 + thumb.clientHeight / 2, behavior: calm ? "auto" : "smooth" });
  };
  const nth = (i: number) => t("product.photoN").replace("{n}", String(i + 1));

  if (shown.length === 0) {
    return (
      <div className="lv-photos-none">
        <BoxIcon className="h-14 w-14" strokeWidth={1.2} />
        <p>{images.length > 0 ? t("product.photoFailed") : t("product.noPhoto")}</p>
      </div>
    );
  }

  return (
    <div className="lv-photos" data-many={many || undefined}>
      {many && (
        <div className="lv-photos-side">
          <ul ref={thumbs} aria-label={t("product.gallery")} className="no-scrollbar">
            {shown.map((src, i) => (
              <li key={src}>
                <button type="button" aria-label={nth(i)} aria-current={i === now ? "true" : undefined} onClick={() => goTo(i)} className={focus}>
                  <img src={src} alt="" loading="lazy" />
                </button>
              </li>
            ))}
          </ul>
          <button type="button" aria-label={nth((now + 1) % shown.length)} onClick={() => goTo(now + 1)} className={`lv-photos-next ${focus}`}>
            <ChevronDownIcon className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>
      )}
      <div className="lv-photos-main">
        <div
          ref={strip}
          data-part="photo"
          style={{ aspectRatio: ratio }}
          className="lv-strip no-scrollbar"
          onScroll={(e) => {
            const el = e.currentTarget;
            if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1) setAt(Math.round(el.scrollLeft / el.clientWidth));
          }}
        >
          {shown.map((src, i) => (
            <div key={src} className="lv-shot" data-on={i === now || undefined} onClick={() => setZoom(true)}>
              <img
                src={src}
                alt={i === 0 ? name : `${name}, ${nth(i)}`}
                decoding="async"
                loading={i === 0 ? undefined : "lazy"}
                fetchPriority={i === 0 ? "high" : undefined}
                data-out={soldOut || undefined}
                onLoad={i === 0 ? (e) => measure(e.currentTarget) : undefined}
                onError={() => fail(src)}
                // The first photo may have loaded or failed before React attached its listeners.
                ref={
                  i === 0
                    ? (el) => {
                        if (!el?.complete) return;
                        if (el.naturalWidth === 0) fail(src);
                        else measure(el);
                      }
                    : undefined
                }
              />
            </div>
          ))}
        </div>
        <button type="button" aria-haspopup="dialog" aria-label={`${t("product.gallery")}: ${name}`} onClick={() => setZoom(true)} className={`lv-round lv-zoom-open ${focus}`}>
          <SearchIcon className="h-4 w-4" strokeWidth={1.8} />
        </button>
        {many && (
          <div className="lv-photo-dots" aria-hidden>
            {shown.map((src, i) => (
              <i key={src} data-on={i === now || undefined} />
            ))}
          </div>
        )}
      </div>
      <Zoom open={zoom} onClose={() => setZoom(false)} images={shown} at={now} go={goTo} name={name} />
    </div>
  );
};

/** One photo over the whole page, three round buttons under it. */
function Zoom({ open, onClose, images, at, go, name }: { open: boolean; onClose: () => void; images: string[]; at: number; go: (i: number) => void; name: string }) {
  const { t } = useTranslations();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);
  const many = images.length > 1;
  const nth = (i: number) => t("product.photoN").replace("{n}", String(((i + images.length) % images.length) + 1));
  return (
    <dialog
      ref={ref}
      aria-label={name}
      className="lv-zoom"
      onClose={onClose}
      onKeyDown={(e) => {
        if (many && e.key === "ArrowLeft") go(at - 1);
        if (many && e.key === "ArrowRight") go(at + 1);
      }}
    >
      {open && <img key={images[at]} src={images[at]} alt={name} onClick={onClose} />}
      <div>
        {many && (
          <button type="button" aria-label={nth(at - 1)} onClick={() => go(at - 1)} className={`lv-round ${focus}`}>
            <ChevronLeftIcon className="h-4 w-4" />
          </button>
        )}
        <button type="button" aria-label={t("common.close")} onClick={onClose} className={`lv-round ${focus}`}>
          <CloseIcon className="h-5 w-5" strokeWidth={1.7} />
        </button>
        {many && (
          <button type="button" aria-label={nth(at + 1)} onClick={() => go(at + 1)} className={`lv-round ${focus}`}>
            <ChevronRightIcon className="h-4 w-4" />
          </button>
        )}
      </div>
    </dialog>
  );
}

/** "In stock" beside a green light; the page itself says when little is left or it comes on order. */
const ProductBuy: SohaPages["ProductBuy"] = ({ soldOut, max }) => {
  const { t } = useTranslations();
  if (soldOut || !Number.isFinite(max)) return null;
  return (
    <p className="lv-stock">
      <i aria-hidden />
      {t("product.inStock")}
    </p>
  );
};

/** A description longer than this stands folded, with its first paragraph above the choices. */
const LONG = 500;

const Details: SohaPages["Details"] = ({ description, info }) => {
  const { t } = useTranslations();
  const lines = useFulfilmentLines(info);
  const contacts = storeContacts(info);
  const long = description !== null && description.length > LONG;
  const first = long ? description.split(/\n+/)[0] : description;
  const lead = first && first.length <= LONG ? first : null;
  return (
    <>
      {lead && <p className="lv-lead">{lead}</p>}
      <div className="lv-parts">
        {long && (
          <Fold title={t("productOptions.description")}>
            <p className="lv-parts-text">{description}</p>
          </Fold>
        )}
        {lines.length > 0 && (
          <Fold title={t("home.fulfilmentAria")}>
            <ul>
              {lines.map((l) => (
                <li key={l.key}>
                  <b>{l.label}</b>
                  {l.detail && <>: {l.detail}</>}
                </li>
              ))}
            </ul>
          </Fold>
        )}
        {contacts.length > 0 && (
          <Fold title={t("home.contactsAria")}>
            <ul>
              {contacts.map((c) => (
                <li key={c.key}>
                  <a href={c.href} target={c.key === "phone" ? undefined : "_blank"} rel="noopener noreferrer" className={focus}>
                    {c.key === "phone" ? formatPhone(info?.contacts?.phone ?? "") : c.key === "instagram" ? "Instagram" : "Telegram"}
                  </a>
                </li>
              ))}
            </ul>
          </Fold>
        )}
      </div>
      <Share />
    </>
  );
};

const Arrow = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="h-[18px] w-[18px]">
    <path d="M10 12.5V2.8M6.6 6 10 2.6 13.4 6M5 9H3.5v8.5h13V9H15" />
  </svg>
);

/** This page, sent on: to Telegram, or through the device's own menu (the link is copied where there is none). */
function Share() {
  const { t } = useTranslations();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(timer);
  }, [copied]);
  const send = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: document.title, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
      }
    } catch {
      // The shopper closed the menu, or the browser refused: nothing to undo.
    }
  };
  return (
    <div className="lv-share">
      <button
        type="button"
        onClick={() => window.open(`https://t.me/share/url?url=${encodeURIComponent(window.location.href)}`, "_blank", "noopener,noreferrer")}
        aria-label={`${t("common.share")}: Telegram`}
        className={focus}
      >
        <TelegramIcon className="h-[18px] w-[18px]" />
        <span>Telegram</span>
      </button>
      <button type="button" onClick={send} className={focus}>
        <Arrow />
        <span>{copied ? t("orders.copied") : t("common.share")}</span>
      </button>
      <span className="sr-only" role="status">
        {copied && t("orders.copied")}
      </span>
    </div>
  );
}

/* ── Seen goods: ids only, kept in this browser; the cart page shows them ── */

const SEEN = 5;
const seenKey = () => `kpos-lavha-seen:${getStoreSlugClient() ?? ""}`;
function readSeen(): string[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(seenKey()) ?? "[]");
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

const ProductAfter: SohaPages["ProductAfter"] = ({ product }) => {
  useEffect(() => {
    if (product.id.startsWith("sample-")) return;
    try {
      localStorage.setItem(seenKey(), JSON.stringify([product.id, ...readSeen().filter((x) => x !== product.id)].slice(0, SEEN)));
    } catch {
      // Storage is full or closed to us: the row is simply not shown.
    }
  }, [product.id]);
  return null;
};

/* ── Cart ── */

const CartTop = () => {
  const { t } = useTranslations();
  return (
    <div data-part="cart-top" className="lv-cart-top">
      <h1>{t("cart.title")}</h1>
      <Link href="/catalog" className={focus}>
        {t("cart.continueShopping")}
      </Link>
    </div>
  );
};

const CartEmpty = () => {
  const { t } = useTranslations();
  return (
    <div className="lv-cart-none">
      <p>{t("cart.empty")}</p>
      <Link href="/catalog" className={`lv-btn lv-btn-dark ${focus}`}>
        {t("cart.continueShopping")}
      </Link>
    </div>
  );
};

function Goods({ title, list, all, small }: { title: string; list: CatalogProduct[]; all?: boolean; small?: boolean }) {
  const { t } = useTranslations();
  const id = useId();
  return (
    <section aria-labelledby={id} className="lv-goods">
      <div className={`lv-title ${small ? "lv-title-small" : ""}`}>
        <h2 id={id}>{title}</h2>
        {all && (
          <Link href="/catalog" aria-label={t("home.allProducts")} className={`lv-btn lv-btn-line ${focus}`}>
            {t("home.seeAll")}
          </Link>
        )}
      </div>
      <div className="lv-row-clip">
        <ul className="lv-row no-scrollbar">
          {list.map((p) => (
            <li key={p.id}>
              <ProductCard {...p} quantityType={p.quantityType as Parameters<typeof ProductCard>[0]["quantityType"]} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Under the cart: what was looked at, and the shop's popular goods (its newest where none is marked). */
const CartAfter: SohaPages["CartAfter"] = ({ ids }) => {
  const { t } = useTranslations();
  const [seen, setSeen] = useState<CatalogProduct[]>([]);
  const [goods, setGoods] = useState<CatalogProduct[]>([]);
  useEffect(() => {
    const stop = new AbortController();
    void Promise.all(readSeen().map(productDetail)).then((list) => {
      if (!stop.signal.aborted) setSeen(list.filter((p) => p !== null).map(toCatalogProduct));
    });
    getStoreProducts({ limit: 40, slug: getStoreSlugClient(), signal: stop.signal })
      .then((r) => setGoods(r.products.map(toCatalogProduct)))
      .catch(() => {
        // Without the list the cart is whole all the same.
      });
    return () => stop.abort();
  }, []);
  const rest = goods.filter((p) => !ids.includes(p.id) && (p.quantity > 0 || p.preorder));
  const popular = rest.filter((p) => p.popular);
  const picks = (popular.length > 1 ? popular : rest).slice(0, 5);
  return (
    <div className="lv-cart-after">
      {seen.length > 0 && <Goods title={t("lavha.seen")} list={seen} small />}
      {picks.length > 0 && <Goods title={t(popular.length > 1 ? "product.badgePopular" : "home.newArrivals")} list={picks} all />}
    </div>
  );
};

export const lavhaPages: SohaPages = {
  CatalogTop,
  CatalogTools,
  Crumbs,
  Gallery,
  ProductBuy,
  buyInPage: true,
  Details,
  ProductAfter,
  CartTop,
  CartAfter,
  CartEmpty,
};

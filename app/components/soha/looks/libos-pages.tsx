"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */

import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { Fragment, useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "@/app/components/ShopLink";
import { usePreviewTheme } from "@/context/StoreThemeContext";
import { setLineQty, useCartQty } from "@/lib/cart-store";
import { toCatalogProduct, type CatalogProduct } from "@/lib/catalog-pages";
import type { SortValue } from "@/lib/catalog-sort";
import type { OptionChoice } from "@/lib/product-options";
import { signupOf } from "@/lib/libos-signup";
import { getStoreProducts, type StoreInfo } from "@/lib/store-api";
import { getStoreSlugClient } from "@/lib/store-slug";
import { withDemoPictures } from "@/lib/theme-preview";
import { sectionOf } from "@/lib/theme-sections";
import { trackAddToCart } from "@/lib/tracking";
import { useShownPrice } from "@/hooks/useLibosCurrency";
import { useTranslations } from "@/hooks/useTranslations";
import type { CheckoutFulfillment } from "../../checkout/useCheckoutFulfillment";
import { SortMenu } from "../../CatalogToolbar";
import { ProductCard } from "../../ProductCard";
import { BoxIcon, CheckLineIcon, ChevronRightIcon, CloseIcon, PlusIcon } from "../../icons/ShopIcons";
import { useFulfilmentLines } from "../../shop-facts";
import { categoryHref, focus } from "../parts";
import type { ProductViewProduct } from "../../ProductView";
import type { CategoryAbout, SohaPages } from "./chrome";
import { Facts, Perks, WordBanner, type FactsSection, type PerksSection, type WordBanner as WordBannerSection } from "./libos-blocks";
import type { ReviewsSection } from "./libos-stores";
import { Free, Sheet } from "./libos-chrome";
import { Running } from "./libos-motion";
import { openCart, useToForm } from "./libos-cart";
import { announceAdded } from "./libos-notice";

// Libos's own parts of the catalogue, the product and the cart, after Blum's
// (the owner's wish of 2026-12-29). The pages, their data and the order stay
// the shared ones; these stand in the slots a theme may fill (looks/chrome.ts).

// Only for a shop with the section, or the owner's preview.
const Customers = dynamic(() => import("./libos-stores").then((m) => m.Customers));
const LibosSignup = dynamic(() => import("./libos-signup"));

type Category = { id: string; name: string };

/** Home / the shelf / the product; the last one is where the shopper stands. */
function Trail({ steps, here }: { steps: { href: string; name: string }[]; here: string }) {
  const { t } = useTranslations();
  return (
    <nav className="libos-crumbs" aria-label={t("nav.catalog")}>
      {[{ href: "/", name: t("nav.home") }, ...steps].map((s) => (
        <span key={s.href}>
          <Link href={s.href} className={focus}>
            {s.name}
          </Link>
          <i aria-hidden />
        </span>
      ))}
      <span aria-current="page">{here}</span>
    </nav>
  );
}

function Crumbs({ category, name }: { category: Category | null; name: string }) {
  const { t } = useTranslations();
  return <Trail steps={[{ href: category ? categoryHref(category.id) : "/catalog", name: category?.name ?? t("nav.catalog") }]} here={name} />;
}

function CatalogTop({ heading, category, query, about }: { heading: string; category: Category | null; query: string; about?: CategoryAbout | null }) {
  const { t } = useTranslations();
  return (
    <div className="libos-top">
      <Trail steps={category || query ? [{ href: "/catalog", name: t("nav.catalog") }] : []} here={heading} />
      <h1 className="break-words">{heading}</h1>
      {!query && about?.description?.trim() && <p>{about.description.trim()}</p>}
    </div>
  );
}

/** The filter button, the count, the order; the shelves are in a sheet from the left. */
function Tools({
  categories,
  category,
  sort,
  total,
  go,
}: {
  categories: readonly Category[];
  category: string;
  sort: SortValue;
  total: number;
  go: (next: { category?: string; sort?: SortValue; q?: string }) => void;
}) {
  const { t } = useTranslations();
  const [open, setOpen] = useState(false);
  const [wish, setWish] = useState(category);
  const close = () => setOpen(false);
  const pick = (id: string) => {
    close();
    if (id !== category) go({ category: id });
  };
  return (
    <div className="libos-tools">
      {categories.length > 0 && (
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => {
            setWish(category);
            setOpen(true);
          }}
          className={`libos-btn ${focus}`}
          data-kind="line"
        >
          <span>
            {t("catalog.filter")}
            {category ? (
              <b aria-hidden>1</b>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
                <path d="M3 6h18M6 12h12M9 18h6" />
              </svg>
            )}
          </span>
        </button>
      )}
      <p aria-live="polite">{t("catalog.count").replace("{count}", String(total))}</p>
      <SortMenu current={sort} onSelect={(s) => go({ sort: s })} />
      <Sheet side="left" open={open} onClose={close} title={t("catalog.filter")}>
        <div className="libos-filter-head">
          <h2>{t("catalog.filter")}</h2>
          <button type="button" onClick={close} aria-label={t("common.close")} className={`libos-icon ${focus}`}>
            <CloseIcon className="h-6 w-6" strokeWidth={1.5} />
          </button>
        </div>
        <details open className="libos-fold">
          <summary className={focus}>
            {t("home.categories")}
            <PlusIcon className="h-5 w-5" strokeWidth={1.5} />
          </summary>
          <div role="radiogroup" aria-label={t("catalog.selectCategory")} className="libos-filter-list">
            {[{ id: "", name: t("common.all") }, ...categories].map((c) => (
              <label key={c.id || "all"}>
                <input type="radio" name="libos-category" checked={wish === c.id} onChange={() => setWish(c.id)} />
                <i aria-hidden>
                  <CheckLineIcon className="h-3.5 w-3.5" strokeWidth={2.2} />
                </i>
                <span>{c.name}</span>
              </label>
            ))}
          </div>
        </details>
        <div className="libos-filter-foot">
          <button type="button" onClick={() => pick("")} className={`libos-btn ${focus}`} data-kind="line">
            <span>{t("catalog.clearFilters")}</span>
          </button>
          <button type="button" onClick={() => pick(wish)} className={`libos-btn ${focus}`} data-kind="black">
            <span>{t("catalog.apply")}</span>
          </button>
        </div>
      </Sheet>
    </div>
  );
}

/** What the shop wrote and how the order arrives: tabs on a wide screen, folds on a phone. */
function Details({ description: text, info, product }: { description: string | null; info: StoreInfo | null; product: ProductViewProduct }) {
  const { t } = useTranslations();
  const lines = useFulfilmentLines(info);
  const base = useId();
  const [at, setAt] = useState(0);
  const tabs = [
    ...(text ? [{ key: "text", name: t("productOptions.description"), body: <p className="whitespace-pre-line break-words">{text}</p> }] : []),
    ...(product.page?.folds ?? []).map((f, i) => ({ key: `fold-${i}`, name: f.title, body: <p className="whitespace-pre-line break-words">{f.text}</p> })),
    ...(lines.length > 0
      ? [
          {
            key: "how",
            name: t("home.fulfilmentAria"),
            body: (
              <ul>
                {lines.map((l) => (
                  <li key={l.key}>
                    <strong>{l.label}</strong>
                    {l.detail && <span>{l.detail}</span>}
                  </li>
                ))}
              </ul>
            ),
          },
        ]
      : []),
  ];
  if (tabs.length === 0) return null;
  return (
    <section className="libos-about">
      <div
        role="tablist"
        aria-label={t("productOptions.description")}
        onKeyDown={(e) => {
          const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
          if (!step) return;
          const next = (at + step + tabs.length) % tabs.length;
          setAt(next);
          document.getElementById(`${base}-tab-${tabs[next].key}`)?.focus();
        }}
      >
        {tabs.map((tab, i) => (
          <button
            key={tab.key}
            id={`${base}-tab-${tab.key}`}
            type="button"
            role="tab"
            aria-selected={i === at}
            aria-controls={`${base}-${tab.key}`}
            tabIndex={i === at ? 0 : -1}
            onClick={() => setAt(i)}
            className={focus}
          >
            {tab.name}
          </button>
        ))}
      </div>
      {tabs.map((tab, i) => (
        <div key={tab.key} id={`${base}-${tab.key}`} role="tabpanel" aria-labelledby={`${base}-tab-${tab.key}`} hidden={i !== at} className="libos-tab">
          {tab.body}
        </div>
      ))}
      {tabs.map((tab) => (
        <details key={tab.key} className="libos-fold">
          <summary className={focus}>
            {tab.name}
            <PlusIcon className="h-5 w-5" strokeWidth={1.5} />
          </summary>
          {tab.body}
        </details>
      ))}
    </section>
  );
}

/** Hands the page to the phone's own share sheet, or copies its address. */
function Share({ name }: { name: string }) {
  const { t } = useTranslations();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  const share = async () => {
    // Origin and path only: inside Telegram the hash carries sign-in data.
    const url = `${window.location.origin}${window.location.pathname}`;
    try {
      if (navigator.share) await navigator.share({ title: name, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
      }
    } catch {
      // Closed without sharing.
    }
  };
  return (
    <button type="button" onClick={share} aria-label={t("common.share")} className={`libos-share ${focus}`}>
      {copied ? (
        <CheckLineIcon className="h-5 w-5" strokeWidth={1.8} />
      ) : (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="h-5 w-5">
          <path d="M12 15V4m0 0L8 8m4-4 4 4M5 13v6h14v-6" />
        </svg>
      )}
    </button>
  );
}

type Face = { image: string | null; choice: string | null };

/** The photo and the choices as the page shows them now: a size with stock of
 *  its own is another product, whose photo and name for the size only the page knows. */
function faceOf(): Face {
  const picked = [...document.querySelectorAll('[data-part="options"] [aria-pressed="true"]')].map((b) => b.textContent?.trim()).filter(Boolean);
  return {
    image: document.querySelector<HTMLImageElement>('[data-part="gallery"] img')?.src ?? null,
    choice: picked.length > 0 ? picked.join(", ") : null,
  };
}

/**
 * "Buy now" under the add button, and on a phone the small card that follows
 * once the buttons have left the screen. Both do what the add button does,
 * with the same question for a missing size.
 */
function Buy({
  id,
  name,
  price,
  max,
  options,
  soldOut,
  beforeAdd,
}: {
  id: string;
  name: string;
  price: number;
  max: number;
  options?: OptionChoice[];
  soldOut: boolean;
  beforeAdd?: () => boolean;
}) {
  const { t } = useTranslations();
  const { parts } = useShownPrice();
  const router = useRouter();
  const qty = useCartQty(id, options);
  const mark = useRef<HTMLDivElement>(null);
  const [past, setPast] = useState(false);
  const [face, setFace] = useState<Face>({ image: null, choice: null });
  const shut = soldOut || price <= 0 || (qty === 0 && max < 1);

  useEffect(() => {
    const el = mark.current;
    if (!el) return;
    // The root reaches far below the screen, so out of it means above it.
    const seen = new IntersectionObserver(
      ([e]) => {
        setFace(faceOf());
        setPast(!e.isIntersecting);
      },
      { rootMargin: "0px 0px 100000px 0px" },
    );
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  // The notice under the bag, whichever button put it in.
  const line = `${id}|${(options ?? []).map((o) => o.value).join("|")}`;
  const before = useRef({ line, qty });
  useEffect(() => {
    const was = before.current;
    before.current = { line, qty };
    if (was.line === line && qty > was.qty) announceAdded([{ id, name, price, ...faceOf() }]);
  }, [line, qty, id, name, price]);

  const add = () => {
    if (qty > 0) return true;
    if (beforeAdd && !beforeAdd()) return false;
    setLineQty(id, 1, price, options);
    trackAddToCart({ id, name, price }, 1);
    return true;
  };
  const { amount, suffix } = parts(price);

  return (
    <div ref={mark} className="libos-now">
      {!shut && (
        <button type="button" onClick={() => add() && router.push("/cart")} className={`libos-btn ${focus}`} data-kind="black">
          <span>{t("product.buyNow")}</span>
        </button>
      )}
      {!shut && (
        <div className="libos-follow" data-on={past || undefined} inert={!past}>
          {face.image ? <img src={face.image} alt="" /> : <span />}
          <p>
            <strong>{name}</strong>
            <span>
              {amount} {suffix}
            </span>
            {face.choice && <small>{face.choice}</small>}
          </p>
          {qty > 0 ? (
            <Link href="/cart" onClick={openCart} className={`libos-btn ${focus}`} data-kind="black">
              <span>{t("nav.cart")}</span>
            </Link>
          ) : (
            <button type="button" onClick={add} className={`libos-btn ${focus}`} data-kind="black">
              <span>{t("product.add")}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

const SHELF = 8;

/** Under the cart: more of the shop's goods, nothing that is already in it. */
function CartAfter({ ids }: { ids: string[] }) {
  const { t } = useTranslations();
  const preview = usePreviewTheme();
  const [list, setList] = useState<CatalogProduct[]>([]);
  const row = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState<"start" | "middle" | "end">("start");
  useEffect(() => {
    const job = new AbortController();
    getStoreProducts({ page: 1, limit: SHELF * 2, slug: getStoreSlugClient(), signal: job.signal })
      .then((res) => {
        const all = preview ? withDemoPictures(res.products, preview) : res.products;
        setList(all.map(toCatalogProduct));
      })
      .catch(() => {
        // Without them the cart is still whole.
      });
    return () => job.abort();
  }, [preview]);
  const held = useMemo(() => new Set(ids), [ids]);
  const shown = list.filter((p) => !held.has(p.id)).slice(0, SHELF);
  if (shown.length < 2) return null;
  const move = (way: 1 | -1) => {
    const el = row.current;
    const card = el?.firstElementChild;
    if (!el || !card) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: way * card.getBoundingClientRect().width, behavior: calm ? "auto" : "smooth" });
  };
  return (
    <section className="libos-also libos-full" aria-labelledby="libos-also">
      <h2 id="libos-also" className="libos-h2">
        {t("product.moreProducts")}
      </h2>
      <div>
        <ul
          ref={row}
          className="no-scrollbar"
          onScroll={(e) => {
            const el = e.currentTarget;
            setAt(el.scrollLeft < 8 ? "start" : el.scrollLeft + el.clientWidth > el.scrollWidth - 8 ? "end" : "middle");
          }}
        >
          {shown.map((p) => (
            <li key={p.id}>
              <ProductCard {...p} />
            </li>
          ))}
        </ul>
        <button type="button" data-way="back" disabled={at === "start"} onClick={() => move(-1)} aria-label={t("home.outfitPrev")} className={focus}>
          <ChevronRightIcon className="h-5 w-5 rotate-180" strokeWidth={1.8} />
        </button>
        <button type="button" disabled={at === "end" || shown.length < 4} onClick={() => move(1)} aria-label={t("home.outfitNext")} className={focus}>
          <ChevronRightIcon className="h-5 w-5" strokeWidth={1.8} />
        </button>
      </div>
    </section>
  );
}

function CartTop({ count }: { count: number }) {
  const { t } = useTranslations();
  useToForm();
  return (
    <>
      <h1 className="libos-cart-title">
        {t("cart.title")} ({count})
      </h1>
      {/* The table's head, on a wide screen; every line names its own controls. */}
      <p className="libos-cart-head" aria-hidden>
        <span>{t("home.popular")}</span>
        <span>{t("cart.quantity")}</span>
        <span>{t("cart.totalPrice")}</span>
      </p>
    </>
  );
}

/** How far the order is from free delivery, when the shop has such a sum and delivery is chosen. */
function CartSummaryTop({ subtotal, model }: { subtotal: number; model: CheckoutFulfillment }) {
  const from = model.fulfillment.freeDeliveryFrom;
  if (model.type !== "delivery" || !from || model.fulfillment.deliveryFee === 0 || subtotal <= 0) return null;
  return <Free from={from} subtotal={subtotal} />;
}

/** Between the product and the shelf, in Blum's order: the promise, the answers (the product's own before the shop's), the delivery words on a dark strip, the customers. */
function ProductAfter({ product, info }: { product: ProductViewProduct; info: StoreInfo | null }) {
  const lines = useFulfilmentLines(info).map((l) => (l.detail ? `${l.label}: ${l.detail}` : l.label));
  const banner = sectionOf<WordBannerSection>(info, "productBanner");
  const shared = sectionOf<FactsSection>(info, "productFacts");
  const own = product.page?.facts ?? [];
  // The shop's own title may stand over the product's own answers; the sample's may not.
  const facts = own.length > 0 ? { ...(shared?.sample ? null : shared), items: own } : shared;
  const reviews = sectionOf<ReviewsSection>(info, "reviews");
  return (
    <>
      {banner && <WordBanner section={banner} />}
      {facts && <Facts section={facts} />}
      <Running look="small" words={lines} />
      {reviews && <Customers section={reviews} />}
    </>
  );
}

/** Under the list: the promise in the middle of its picture, the perks, the sign-up. */
function CatalogFoot({ info }: { info?: StoreInfo | null }) {
  const { t } = useTranslations();
  const banner = sectionOf<WordBannerSection>(info, "catalogBanner");
  const perks = sectionOf<PerksSection>(info, "catalogPerks");
  const signup = signupOf(info);
  if (!banner && !perks && !signup) return null;
  return (
    <div className="libos-foot">
      {banner && <WordBanner section={banner} centre />}
      {perks && <Perks section={perks} label={t("home.about")} />}
      {signup && <LibosSignup info={info ?? null} at="catalog" />}
    </div>
  );
}

/** The numbers of the pages with an arrow at each end; far ones are left out behind dots. */
function CatalogPager({ page, pages, hrefOf }: { page: number; pages: number; hrefOf: (page: number) => string }) {
  const { t } = useTranslations();
  const near = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  const arrow = (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
      <path d="M3 12h17M14 6l6 6-6 6" />
    </svg>
  );
  const step = (to: number, name: string, back?: boolean) =>
    to < 1 || to > pages ? (
      <span data-off data-back={back || undefined}>
        {arrow}
      </span>
    ) : (
      <Link href={hrefOf(to)} rel={back ? "prev" : "next"} aria-label={name} data-back={back || undefined} className={focus}>
        {arrow}
      </Link>
    );
  return (
    <nav aria-label={t("catalog.pages")} className="libos-pager">
      {step(page - 1, t("catalog.prevPage"), true)}
      {near.map((n, i) => (
        <Fragment key={n}>
          {i > 0 && n - near[i - 1] > 1 && <i aria-hidden>…</i>}
          {n === page ? (
            <span aria-current="page">{n}</span>
          ) : (
            <Link href={hrefOf(n)} aria-label={t("catalog.pageN").replace("{n}", String(n))} className={focus}>
              {n}
            </Link>
          )}
        </Fragment>
      ))}
      {step(page + 1, t("catalog.nextPage"))}
    </nav>
  );
}

/** The photos, small, the one in sight marked. */
function Thumbs({ list, at, nth, onPick }: { list: string[]; at: number; nth: (i: number) => string; onPick: (i: number) => void }) {
  return list.map((src, i) => (
    <button key={src} type="button" onClick={() => onPick(i)} aria-label={nth(i)} aria-current={i === at || undefined} className={focus}>
      <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
    </button>
  ));
}

/**
 * The photos, whole: side by side to swipe on a phone, one under another on a
 * wide screen (libos.css). Each opens on the whole screen, where a press makes
 * it larger and the arrow keys go to the next one.
 */
function Gallery({ images, name, soldOut }: { images: string[]; name: string; soldOut: boolean }) {
  const { t } = useTranslations();
  const [failed, setFailed] = useState<string[]>([]);
  const [ratio, setRatio] = useState(1);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [big, setBig] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const shown = images.filter((src) => !failed.includes(src));
  const many = shown.length > 1;
  const at = Math.min(index, shown.length - 1);
  const fail = (src: string) => setFailed((list) => (list.includes(src) ? list : [...list, src]));
  const measure = (el: HTMLImageElement) => {
    if (el.naturalWidth > 0 && el.naturalHeight > 0) setRatio(Math.min(2, Math.max(0.6, el.naturalWidth / el.naturalHeight)));
  };
  const nth = (i: number) => t("product.photoN").replace("{n}", String(i + 1));
  const slideTo = (i: number, how: ScrollBehavior) => {
    const el = scroller.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : how });
  };
  const view = (i: number) => {
    setIndex(i);
    setBig(false);
  };

  if (shown.length === 0) {
    return (
      <div data-part="photo" className="flex aspect-[2/3] w-full flex-col items-center justify-center gap-3 bg-panel text-muted">
        <BoxIcon className="h-16 w-16" strokeWidth={1.2} />
        <p className="text-[14px]">{images.length > 0 ? t("product.photoFailed") : t("product.noPhoto")}</p>
      </div>
    );
  }

  const step = (i: number, turn: string) => (
    <button type="button" aria-label={nth(i)} disabled={i < 0 || i >= shown.length} onClick={() => view(i)} className={focus}>
      <ChevronRightIcon className={`h-5 w-5 ${turn}`} strokeWidth={1.6} />
    </button>
  );

  return (
    <div>
      <div data-part="photo" style={{ aspectRatio: ratio }} className="relative w-full overflow-hidden">
        <div
          ref={scroller}
          role={many ? "group" : undefined}
          aria-label={many ? t("product.gallery") : undefined}
          onScroll={(e) => {
            const el = e.currentTarget;
            // On a wide screen the photos stand one under another and nothing scrolls here.
            if (el.scrollWidth > el.clientWidth) setIndex(Math.round(el.scrollLeft / el.clientWidth));
          }}
          className="no-scrollbar absolute inset-0 flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
        >
          {shown.map((src, i) => (
            <div key={src} className="product-slide relative h-full w-full shrink-0 snap-center">
              <img
                src={src}
                alt={i === 0 ? name : `${name}, ${nth(i)}`}
                decoding="async"
                loading={i === 0 ? undefined : "lazy"}
                fetchPriority={i === 0 ? "high" : undefined}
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
                className={`absolute inset-0 h-full w-full object-contain ${soldOut ? "opacity-40 grayscale" : ""}`}
              />
              <button
                type="button"
                aria-label={nth(i)}
                aria-haspopup="dialog"
                className="libos-shot outline-none"
                onClick={() => {
                  view(i);
                  setOpen(true);
                }}
              />
            </div>
          ))}
        </div>
        {many && (
          <span className="libos-count" aria-hidden>
            {at + 1}/{shown.length}
          </span>
        )}
        <span className="libos-zoom" aria-hidden>
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" className="h-[18px] w-[18px]">
            <circle cx="8.500" cy="8.500" r="5.500" />
            <path d="m12.700 12.700 4 4M8.500 6.300v4.400M6.300 8.500h4.400" />
          </svg>
        </span>
      </div>
      {many && (
        <div data-part="thumbs">
          <Thumbs list={shown} at={at} nth={nth} onPick={(i) => slideTo(i, "smooth")} />
        </div>
      )}

      <Sheet
        side="all"
        open={open}
        title={name}
        onClose={() => {
          setOpen(false);
          slideTo(at, "auto");
        }}
      >
        <div
          className="flex min-h-0 flex-1 flex-col"
          onKeyDown={(e) => {
            const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
            if (by && many && !big) view((at + by + shown.length) % shown.length);
          }}
        >
          <button type="button" aria-label={t("common.close")} onClick={() => setOpen(false)} className={`libos-view-close ${focus}`}>
            <CloseIcon className="h-5 w-5" strokeWidth={1.6} />
          </button>
          <div
            className="libos-view"
            data-big={big || undefined}
            ref={(el) => {
              if (el && big) el.scrollTo((el.scrollWidth - el.clientWidth) / 2, 0);
            }}
          >
            <button type="button" aria-label={nth(at)} aria-pressed={big} onClick={() => setBig((b) => !b)} className="outline-none">
              <img src={shown[at]} alt={name} />
            </button>
          </div>
          {many && (
            <>
              <div className="libos-view-row">
                <Thumbs list={shown} at={at} nth={nth} onPick={view} />
              </div>
              <div className="libos-view-step">
                {step(at - 1, "rotate-180")}
                <span aria-live="polite">
                  {at + 1} / {shown.length}
                </span>
                {step(at + 1, "")}
              </div>
            </>
          )}
        </div>
      </Sheet>
    </div>
  );
}

export const LIBOS_PAGES: SohaPages = {
  Crumbs,
  TitleEnd: Share,
  Gallery,
  buyBox: true,
  buyInPage: true,
  ProductBuy: Buy,
  Details,
  ProductAfter,
  CatalogTop,
  CatalogTools: Tools,
  CatalogPager,
  CatalogFoot,
  CartTop,
  CartSummaryTop,
  CartAfter,
};

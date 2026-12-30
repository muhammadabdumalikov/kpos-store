"use client";
/* eslint-disable @next/next/no-img-element -- shop photos come from any host */

import Link from "@/app/components/ShopLink";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import { getCart, setLineQty, useCartQty } from "@/lib/cart-store";
import { toCatalogProduct, type CatalogProduct } from "@/lib/catalog-pages";
import { formatAmount } from "@/lib/format";
import { getStoreSlugClient } from "@/lib/store-slug";
import { storeContacts } from "@/lib/store-contacts";
import { trackAddToCart } from "@/lib/tracking";
import { useStoreInfo } from "@/lib/use-store-info";
import { HomeCard } from "../../HomeContent";
import { CoverImg, useShopCover } from "../../shop-facts";
import { BoxIcon, ChevronRightIcon } from "../../icons/ShopIcons";
import { productDetail } from "../motion";
import { CategoryPhoto, categoryHref, focus } from "../parts";
import type { SohaPages } from "./chrome";
import { Go, Rise, RowLine, Title, dyesOf, useRow } from "./chinni-bits";
import { FreeLine } from "./chinni-cart";
import { CatalogBody, CategoryBand, hasBand } from "./chinni-catalog";
import { ChinniDetails, ProductLead, ProductStory, waysOf } from "./chinni-product";
import { useCategories } from "./javon-chrome";

// Chinni's catalogue, product and cart pages, after Gathergoods' own. The
// page and what it does stay the shared one; these are the parts it lets a
// theme draw itself (SohaPages). Paint: app/soha/chinni.css.

type Props<K extends keyof SohaPages> = NonNullable<SohaPages[K]> extends React.ComponentType<infer P> ? P : never;

function Trail({ steps, here }: { steps: { href: string; name: string }[]; here: string }) {
  const { t } = useTranslations();
  return (
    <nav aria-label={t("nav.catalog")} className="chinni-trail">
      <ol>
        {[{ href: "/", name: t("nav.home") }, ...steps].map((s) => (
          <li key={s.href}>
            <Link href={s.href} className={focus}>
              {s.name}
            </Link>
            <ChevronRightIcon className="h-3 w-3" strokeWidth={2.4} />
          </li>
        ))}
        <li aria-current="page">{here}</li>
      </ol>
    </nav>
  );
}

/** Categories as round pictures in a row; `here` is the one on screen. */
function Circles({ here, onPick, limit }: { here?: string; onPick?: (id: string) => void; limit?: number }) {
  const { ref, onScroll, pos, fits } = useRow();
  const all = useCategories();
  const list = limit ? all.slice(0, limit) : all;
  return (
    <>
      <ul ref={ref} onScroll={onScroll} className="chinni-circles no-scrollbar" data-few={list.length < 5 || undefined}>
        {list.map((c) => (
          <li key={c.id}>
            <Link
              href={categoryHref(c.id)}
              aria-current={c.id === here ? "true" : undefined}
              onClick={(e) => {
                if (!onPick || e.metaKey || e.ctrlKey || e.shiftKey) return;
                e.preventDefault();
                onPick(c.id === here ? "" : c.id);
              }}
              className={`chinni-round ${focus}`}
            >
              <span className="chinni-zoom">
                <CategoryPhoto src={c.image} className="h-full w-full" />
              </span>
              <span className="chinni-round-name">
                <span className="chinni-under">{c.name}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <RowLine pos={pos} fits={fits} />
    </>
  );
}

// ── Catalogue ──────────────────────────────────────────────────────────────

function CatalogTop({ heading, categories, category, query, go, about }: Props<"CatalogTop">) {
  const { t } = useTranslations();
  const inside = Boolean(category || query);
  return (
    <div className="chinni-top">
      <Trail steps={inside ? [{ href: "/catalog", name: t("nav.catalog") }] : []} here={heading} />
      {category && !query && about && hasBand(about) ? (
        <CategoryBand heading={heading} about={about} />
      ) : (
        <>
          {categories.length > 1 && <Circles here={category?.id} onPick={(id) => go({ category: id })} />}
          <h1 className="chinni-top-title" data-found={query ? "" : undefined}>{query ? heading : <Title>{heading}</Title>}</h1>
        </>
      )}
    </div>
  );
}

/** The sample asks for an e-mail here; a shop on KPOS is written to instead. */
function CatalogFoot() {
  const { t } = useTranslations();
  const info = useStoreInfo();
  const cover = useShopCover(info);
  const contacts = storeContacts(info).slice(0, 2);
  if (contacts.length === 0) return null;
  return (
    <Rise as="section" aria-labelledby="chinni-write" className="chinni-write">
      {cover.url && (
        <div className="chinni-write-photo">
          <CoverImg cover={cover} alt="" loading="lazy" />
        </div>
      )}
      <div className="chinni-write-words">
        <h2 id="chinni-write" className="chinni-h3">
          <Title>{t("home.contactsAria")}</Title>
        </h2>
        <p>
          {contacts.map((c) => (
            <a key={c.key} href={c.href} {...(c.key === "phone" ? {} : { target: "_blank", rel: "noopener noreferrer" })} className={`chinni-go ${focus}`}>
              {c.key === "phone" ? t("home.call") : c.key === "telegram" ? "Telegram" : "Instagram"}
            </a>
          ))}
        </p>
      </div>
    </Rise>
  );
}

// ── Product ────────────────────────────────────────────────────────────────

function Crumbs({ category, name }: Props<"Crumbs">) {
  const { t } = useTranslations();
  return <Trail steps={[category ? { href: categoryHref(category.id), name: category.name } : { href: "/catalog", name: t("nav.catalog") }]} here={name} />;
}

/** Every photo at once: one under another beside the words, a row to slide on a phone. */
function Gallery({ images, name, soldOut }: Props<"Gallery">) {
  const { t } = useTranslations();
  const [failed, setFailed] = useState<string[]>([]);
  const [at, setAt] = useState(0);
  const row = useRef<HTMLUListElement>(null);
  const shown = images.filter((src) => !failed.includes(src));
  const count = shown.length;
  // Which of the stacked photos stands in the middle of the window.
  const [near, setNear] = useState(0);
  useEffect(() => {
    if (!row.current || count < 2) return;
    const items = [...row.current.children];
    const seen = new IntersectionObserver((all) => all.forEach((e) => e.isIntersecting && setNear(items.indexOf(e.target))), { rootMargin: "-45% 0px -45% 0px" });
    items.forEach((el) => seen.observe(el));
    return () => seen.disconnect();
  }, [count]);
  const fail = (src: string) => setFailed((list) => (list.includes(src) ? list : [...list, src]));
  if (shown.length === 0) {
    return (
      <div className="chinni-gallery-none">
        <BoxIcon className="h-16 w-16" strokeWidth={1.1} />
        <p>{t(images.length > 0 ? "product.photoFailed" : "product.noPhoto")}</p>
      </div>
    );
  }
  const bring = (i: number) => row.current?.children[i]?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  return (
    <div className="chinni-gallery" data-sold={soldOut || undefined} data-many={shown.length > 1 || undefined}>
      {shown.length > 1 && (
        <p className="chinni-thumbs">
          {shown.map((src, i) => (
            <button key={src} type="button" data-on={i === near || undefined} onClick={() => bring(i)} aria-label={t("product.photoN").replace("{n}", String(i + 1))} className={focus}>
              <img src={src} alt="" loading="lazy" decoding="async" />
            </button>
          ))}
        </p>
      )}
      <ul
        ref={row}
        role="group"
        aria-label={t("product.gallery")}
        tabIndex={shown.length > 1 ? 0 : undefined}
        onScroll={(e) => {
          const el = e.currentTarget;
          const step = (el.children[1] as HTMLElement | undefined)?.offsetLeft ?? 0;
          const first = (el.children[0] as HTMLElement | undefined)?.offsetLeft ?? 0;
          const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
          if (step > first) setAt(end ? shown.length - 1 : Math.round(el.scrollLeft / (step - first)));
        }}
        className="no-scrollbar"
      >
        {shown.map((src, i) => (
          <li key={src}>
            <img
              src={src}
              alt={i === 0 ? name : `${name}, ${t("product.photoN").replace("{n}", String(i + 1))}`}
              decoding="async"
              loading={i === 0 ? undefined : "lazy"}
              fetchPriority={i === 0 ? "high" : undefined}
              onError={() => fail(src)}
              // The first photo may have failed before React took over.
              ref={i === 0 ? (el) => { if (el?.complete && el.naturalWidth === 0) fail(src); } : undefined}
            />
          </li>
        ))}
      </ul>
      {shown.length > 1 && (
        <p className="chinni-dots" aria-hidden>
          {shown.map((src, i) => (
            <span key={src} data-on={i === at || undefined} />
          ))}
        </p>
      )}
    </div>
  );
}

/** "Order now", and the small card that follows once the buttons are out of sight. */
function ProductBuy({ id, name, price, max, options, soldOut, beforeAdd }: Props<"ProductBuy">) {
  const { t } = useTranslations();
  const router = useRouter();
  const qty = useCartQty(id, options);
  const [away, setAway] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const spot = useRef<HTMLDivElement>(null);
  const full = qty >= max;

  useEffect(() => {
    const el = spot.current;
    if (!el || soldOut) return;
    const seen = new IntersectionObserver(([e]) => setAway(!e.isIntersecting && e.boundingClientRect.top < 0));
    seen.observe(el);
    return () => seen.disconnect();
  }, [soldOut]);
  useEffect(() => {
    if (!away) return;
    let live = true;
    void productDetail(id).then((p) => live && setPhoto(p?.image ?? null));
    return () => {
      live = false;
    };
  }, [away, id]);

  // Choices that are all plain colours are shown as dots. The chips are the page's own
  // buttons, so only a mark and the dye are put on them; the name stays for a screen reader.
  useEffect(() => {
    for (const group of document.querySelectorAll('[data-part="options"] [role="group"]')) {
      const chips = [...group.querySelectorAll("button")];
      const dyes = dyesOf(chips.map((b) => b.textContent ?? ""));
      if (!dyes) continue;
      chips.forEach((b, i) => {
        b.dataset.dye = "";
        b.title = b.textContent ?? "";
        b.style.setProperty("--dye", dyes[i]);
      });
    }
  }, [id, options]);

  // The panel's height, for where it stays while the photos go by.
  useEffect(() => {
    const panel = document.querySelector<HTMLElement>('[data-part="panel"]');
    if (!panel) return;
    const seen = new ResizeObserver(() => panel.style.setProperty("--panel", `${panel.offsetHeight}px`));
    seen.observe(panel);
    return () => seen.disconnect();
  }, []);

  if (soldOut) return null;
  const add = (count: number) => {
    if (full) return true;
    if (beforeAdd && !beforeAdd()) return false;
    const n = Math.min(count, max - qty);
    setLineQty(id, qty + n, price, options);
    trackAddToCart({ id, name, price }, n);
    return true;
  };
  return (
    <>
      <div ref={spot} className="chinni-now">
        <button
          type="button"
          onClick={(e) => {
            // The number standing in the box beside it.
            const box = e.currentTarget.closest('[data-part="buy"]')?.querySelector<HTMLInputElement>('[data-part="quantity"] input');
            const ready = qty > 0 || add(Math.max(1, Number.parseInt(box?.value ?? "1", 10) || 1));
            if (ready) router.push("/cart");
          }}
          className={`chinni-go chinni-go--wide ${focus}`}
        >
          <span className="chinni-roll" data-text={t("cart.checkout")}>
            <span>{t("cart.checkout")}</span>
          </span>
        </button>
      </div>
      <div className="chinni-float" data-on={away || undefined} inert={!away}>
        {photo ? <img src={photo} alt="" /> : <span className="chinni-float-none" />}
        <p>
          <span className="truncate">{name}</span>
          <b>
            {formatAmount(price)} {t("common.currency")}
          </b>
        </p>
        <button type="button" aria-disabled={full || undefined} aria-label={`${full ? t("product.maxReached") : t("product.addToCart")}: ${name}`} onClick={() => add(1)} className={focus}>
          {t("product.add")}
        </button>
      </div>
    </>
  );
}

// ── Seen lately ────────────────────────────────────────────────────────────

const SEEN_MAX = 8;
const seenKey = () => `kpos:chinni-seen:${getStoreSlugClient() ?? ""}`;
function readSeen(): string[] {
  try {
    const list: unknown = JSON.parse(window.localStorage.getItem(seenKey()) ?? "[]");
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === "string").slice(0, SEEN_MAX) : [];
  } catch {
    return [];
  }
}

function ProductAfter({ product, info }: Props<"ProductAfter">) {
  const { t } = useTranslations();
  const categories = useCategories();
  useEffect(() => {
    try {
      window.localStorage.setItem(seenKey(), JSON.stringify([product.id, ...readSeen().filter((id) => id !== product.id)].slice(0, SEEN_MAX)));
    } catch {
      // Private mode or a full store: nothing is remembered.
    }
  }, [product.id]);
  return (
    <>
      <ProductStory product={product} info={info} />
      {/* The ways of cooking are round pictures too: one row of them is enough. */}
      {categories.length > 1 && !waysOf(info) && (
        <Rise as="section" aria-labelledby="chinni-kinds" className="chinni-kinds">
          <h2 id="chinni-kinds" className="chinni-h2">
            <Title>{t("home.wholeCatalog")}</Title>
          </h2>
          <Circles />
        </Rise>
      )}
    </>
  );
}

function CartAfter() {
  const { t } = useTranslations();
  const { ref, onScroll, pos, fits } = useRow();
  const [list, setList] = useState<CatalogProduct[]>([]);
  useEffect(() => {
    let live = true;
    void Promise.all(readSeen().map((id) => productDetail(id))).then((found) => {
      if (live) setList(found.flatMap((p) => (p ? [toCatalogProduct(p)] : [])));
    });
    return () => {
      live = false;
    };
  }, []);
  if (list.length === 0) return null;
  return (
    <section aria-labelledby="chinni-seen" className="chinni-seen">
      <h2 id="chinni-seen" className="chinni-h3">
        {t("chinni.recent")}
      </h2>
      <ul ref={ref} onScroll={onScroll} className="chinni-row no-scrollbar" data-size="four">
        {list.map((p) => (
          <li key={p.id}>
            <HomeCard product={p} sharedLead={null} />
          </li>
        ))}
      </ul>
      <RowLine pos={pos} fits={fits} />
    </section>
  );
}

// ── Cart ───────────────────────────────────────────────────────────────────

function CartTop({ subtotal, freeFrom }: Props<"CartTop">) {
  const { t } = useTranslations();
  return (
    <div className="chinni-cart-top">
      <Trail steps={[]} here={t("cart.title")} />
      <h1>{t("cart.title")}</h1>
      <FreeLine subtotal={subtotal} freeFrom={freeFrom} />
    </div>
  );
}

function CartEmpty() {
  const { t } = useTranslations();
  return (
    <div className="chinni-cart-none">
      <Trail steps={[]} here={t("cart.title")} />
      <p className="chinni-h3">{t("cart.empty")}</p>
      <p>{t("cart.emptyHint")}</p>
      <Circles limit={3} />
      <Go href="/catalog">{t("home.allProducts")}</Go>
    </div>
  );
}

export const chinniPages: SohaPages = {
  CatalogTop,
  CatalogBody,
  CatalogFoot,
  Crumbs,
  Gallery,
  buyBox: true,
  buyInPage: true,
  gridOptions: true,
  ProductLead,
  ProductBuy,
  Details: ChinniDetails,
  ProductAfter,
  CartTop,
  CartAfter,
  CartEmpty,
};

/** Whether the press that changed the cart should bring the cart in: a new line
 *  from a card, or anything added on the product page; not a stepper's "+". */
export function bringsCart(target: Element | null, before: number): boolean {
  if (!target || window.location.pathname === "/cart" || target.closest(".chinni-now, dialog:not(.chinni-quick)")) return false;
  return Boolean(target.closest(".buy-box .add-pill, .chinni-float")) || getCart().length > before;
}

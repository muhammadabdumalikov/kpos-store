"use client";

import Link from "@/app/components/ShopLink";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePreviewHref } from "@/context/StoreThemeContext";
import { usePrice } from "@/hooks/usePrice";
import { useTranslations } from "@/hooks/useTranslations";
import { setLineQty, useCartQty } from "@/lib/cart-store";
import type { CatalogProduct } from "@/lib/catalog-pages";
import type { OptionChoice } from "@/lib/product-options";
import { LOW_STOCK, stockOf } from "@/lib/stock";
import { trackAddToCart } from "@/lib/tracking";
import type { ProductViewProduct } from "../../ProductView";
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon, SearchIcon } from "../../icons/ShopIcons";
import { CategoryPhoto, focus } from "../parts";
import { withoutSheet } from "./sado-cart";
import { SadoPhoto } from "./sado-chrome";

// What Sado adds to the shared product and catalogue pages (`SohaChrome` in
// looks/chrome.ts), after Shopify's Impact demo: "buy now" beside the add
// button, the product's words set large over a table of facts, a card that
// follows once the button is out of sight, a wide picture among the goods.
// Paint and movement: app/soha/sado.css.

/** "Buyurtma berish": as many as the quantity box says into the cart, and on to the order. With the line already in and the box untouched it only goes there. */
export function SadoBuy({ id, name, price, max, options, soldOut, beforeAdd }: { id: string; name: string; price: number; max: number; options?: OptionChoice[]; soldOut: boolean; beforeAdd?: () => boolean }) {
  const { t } = useTranslations();
  const router = useRouter();
  const keep = usePreviewHref();
  const qty = useCartQty(id, options);
  if (soldOut) return null;
  return (
    <>
      {/* sado.css puts these two over the box and under it. */}
      <span aria-hidden className="sado-qty-name">
        {t("cart.quantity")}:
      </span>
      {/* The page itself says when few are left; here only when there is plenty. */}
      {Number.isFinite(max) && max > LOW_STOCK && (
        <span className="sado-instock">
          <svg aria-hidden viewBox="0 0 20 20" className="h-[18px] w-[18px]">
            <circle cx="10" cy="10" r="10" fill="currentColor" />
            <path d="m5.8 10.2 2.9 2.9 5.5-5.8" fill="none" stroke="#fff" strokeWidth="2" />
          </svg>
          {t("product.inStock")}
        </span>
      )}
    <button
      type="button"
      onClick={(e) => {
        if (beforeAdd && !beforeAdd()) return;
        // The page's own box beside this button (AddControl `box`).
        const box = e.currentTarget.closest('[data-part="buy"]')?.querySelector<HTMLInputElement>('[data-part="quantity"] input');
        const wanted = Math.max(1, Number.parseInt(box?.value ?? "", 10) || 1);
        const more = qty > 0 && wanted === 1 ? 0 : Math.min(wanted, Math.max(0, max - qty));
        if (more > 0) {
          withoutSheet(() => setLineQty(id, qty + more, price, options));
          trackAddToCart({ id, name, price }, more);
        }
        router.push(keep("/cart#checkout-phone"));
      }}
      className={`sado-btn sado-now ${focus}`}
    >
      {t("cart.checkout")}
    </button>
    </>
  );
}

/** The round glass on the product's photo: its photos over the whole window, one at a time. Esc and the cross close it. */
function Zoom({ name }: { name: string }) {
  const { t } = useTranslations();
  const [host, setHost] = useState<Element | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [at, setAt] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const row = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setHost(document.querySelector('[data-part="gallery"]')));
    return () => cancelAnimationFrame(frame);
  }, []);
  const go = (i: number, calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches) => row.current?.scrollTo({ left: i * row.current.clientWidth, behavior: calm ? "auto" : "smooth" });
  useEffect(() => {
    if (photos.length && dialog.current && !dialog.current.open) {
      dialog.current.showModal();
      go(at, true);
    }
    // Only as it opens: `at` then follows the swipe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photos]);
  const open = () => {
    // The page's gallery knows which photos load, their order and which is on view.
    const slides = [...(host?.querySelectorAll<HTMLImageElement>(".product-slide img") ?? [])];
    if (!slides.length) return;
    const track = slides[0].closest(".product-slide")?.parentElement;
    setAt(track ? Math.min(slides.length - 1, Math.round(track.scrollLeft / Math.max(1, track.clientWidth))) : 0);
    setPhotos(slides.map((i) => i.src));
  };
  if (!host) return null;
  return (
    <>
      {createPortal(
        <button type="button" onClick={open} aria-haspopup="dialog" aria-label={t("product.gallery")} className={`sado-glass ${focus}`}>
          <SearchIcon className="h-[18px] w-[18px]" strokeWidth={2} />
        </button>,
        host,
      )}
      <dialog ref={dialog} aria-label={`${t("product.gallery")}: ${name}`} className="sado-zoomed" onClose={() => setPhotos([])}>
        <ul ref={row} className="no-scrollbar" onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}>
          {photos.map((src, i) => (
            <li key={src}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={`${name}, ${t("product.photoN").replace("{n}", String(i + 1))}`} />
            </li>
          ))}
        </ul>
        <div className="sado-zoomed-tools">
          {photos.length > 1 && (
            <button type="button" disabled={at === 0} onClick={() => go(at - 1)} aria-label={t("product.photoN").replace("{n}", String(at))} className={focus}>
              <ChevronLeftIcon className="h-5 w-5" strokeWidth={2} />
            </button>
          )}
          <button type="button" onClick={() => dialog.current?.close()} aria-label={t("common.close")} className={focus}>
            <CloseIcon className="h-6 w-6" strokeWidth={2} />
          </button>
          {photos.length > 1 && (
            <button type="button" disabled={at >= photos.length - 1} onClick={() => go(at + 1)} aria-label={t("product.photoN").replace("{n}", String(at + 2))} className={focus}>
              <ChevronRightIcon className="h-5 w-5" strokeWidth={2} />
            </button>
          )}
        </div>
      </dialog>
    </>
  );
}

/** The shop's own text: "Batareya: 30 soat" lines become rows, the rest stays words. */
function readText(text: string): { words: string; facts: [string, string][] } {
  const facts: [string, string][] = [];
  const words: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim().replace(/^[-•*–]\s*/, "");
    const pair = /^([^:]{2,32}):\s+(\S.{0,119})$/.exec(line);
    if (pair && !/https?$/i.test(pair[1])) facts.push([pair[1], pair[2]]);
    else words.push(raw.trim());
  }
  return { words: words.join("\n").trim(), facts };
}

/** Under the product: what it is, and its facts. */
export function SadoAfter({ product }: { product: ProductViewProduct }) {
  const { t } = useTranslations();
  const { format } = usePrice();
  const { words, facts } = readText(product.description?.trim() ?? "");
  const rows: [string, string][] = [...facts, ...(product.options ?? []).filter((g) => !facts.some(([k]) => k === g.name)).map((g): [string, string] => [g.name, g.values.join(", ")])];
  // Where the page's add button is: below the window's foot, in it, or passed.
  const [place, setPlace] = useState<"below" | "here" | "passed">("here");
  const { soldOut } = stockOf(product.quantity, product.preorder);

  useEffect(() => {
    const row = document.querySelector('[data-part="buy"]');
    if (!row) return;
    const seen = new IntersectionObserver(([e]) => setPlace(e.isIntersecting ? "here" : e.boundingClientRect.top < 0 ? "passed" : "below"));
    seen.observe(row);
    return () => seen.disconnect();
  }, []);

  return (
    <>
      {product.image && <Zoom name={product.name} />}
      {product.description?.trim() && (
        <section aria-labelledby="sado-more" className="sado-more" data-alone={rows.length === 0 || !words || undefined}>
          <div className="min-w-0">
            <h2 id="sado-more" className="sado-sub break-words">
              {t("productOptions.description")}: {product.name}
            </h2>
            {words && (
              <p className="sado-more-words break-words" data-long={words.length > 220 || undefined}>
                {words}
              </p>
            )}
          </div>
          {rows.length > 0 && (
            <dl>
              {rows.map(([k, v], i) => (
                <div key={i}>
                  <dt className="break-words">{k}</dt>
                  <dd className="break-words">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      )}
      {product.price > 0 && !soldOut && (
        <div className="sado-follow" data-place={place} inert={place === "here"}>
          <span className="sado-follow-photo">
            <CategoryPhoto src={product.image ?? null} fit="contain" className="h-full w-full" />
          </span>
          <span className="sado-follow-words">
            <strong className="line-clamp-2 break-words">{product.name}</strong>
            {new Set(product.variants?.map((v) => v.price)).size < 2 && <span>{format(product.price)}</span>}
          </span>
          {/* The page's own button does the adding: it knows the choices, asks for a missing one and counts what is left. */}
          <button type="button" className={`sado-btn ${focus}`} onClick={() => document.querySelector<HTMLButtonElement>('[data-part="buy"] .add-pill')?.click()}>
            {t("product.addToCart")}
          </button>
        </div>
      )}
    </>
  );
}

/** Among the catalogue's goods: one of them, wide, its name across the picture. */
export function SadoTile({ products }: { products: CatalogProduct[] }) {
  const { t } = useTranslations();
  const ready = products.filter((p) => p.image && !stockOf(p.quantity, p.preorder).soldOut);
  const pick = ready.find((p, i) => i > 3 && p.popular) ?? ready[ready.length - 1];
  if (!pick) return null;
  return (
    <Link href={`/products/${pick.id}`} aria-label={`${t("home.viewProduct")}: ${pick.name}`} className={`sado-wide-tile ${focus}`}>
      <SadoPhoto src={pick.image ?? null} />
      <span className="sado-wide-words">
        <span className="sado-h2 line-clamp-3 break-words">{pick.name}</span>
        <span className="sado-wide-go">
          {t("home.viewProduct")}
          <i aria-hidden>
            <ChevronRightIcon className="h-4 w-4" strokeWidth={2.5} />
          </i>
        </span>
      </span>
    </Link>
  );
}

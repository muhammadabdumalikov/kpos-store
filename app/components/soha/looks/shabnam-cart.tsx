"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */

import Link from "@/app/components/ShopLink";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { usePreviewHref, usePreviewTheme } from "@/context/StoreThemeContext";
import { isWeighed, usePrice } from "@/hooks/usePrice";
import { useTranslations } from "@/hooks/useTranslations";
import { NOTE_MAX, getCartNote, saveCartNote } from "@/lib/cart-note";
import { cartFromHash, cartHash, takeCart } from "@/lib/cart-share";
import { cartLineKey, getCart, removeFromCart, setLineQty, useCart, type CartLine } from "@/lib/cart-store";
import { toCatalogProduct, type CatalogProduct } from "@/lib/catalog-pages";
import { copyText } from "@/lib/clipboard";
import { toAmount } from "@/lib/format";
import { normalizeFulfillment } from "@/lib/fulfillment";
import { toOldPrice } from "@/lib/product-badges";
import { choicesText } from "@/lib/product-options";
import { cartVariant } from "@/lib/product-variants";
import { onOrderLabel, stockOf } from "@/lib/stock";
import { getStoreProducts, type StoreInfo, type StoreProduct } from "@/lib/store-api";
import { getStoreSlugClient, slugFromHost } from "@/lib/store-slug";
import { sectionOf } from "@/lib/theme-sections";
import { trackAddToCart } from "@/lib/tracking";
import { useStoreInfo } from "@/lib/use-store-info";
import { TruckIcon } from "../../icons/DeliveryIcons";
import { BagIcon, BoxIcon, CloseIcon, MinusIcon, PlusIcon, TrashIcon } from "../../icons/ShopIcons";
import { productDetail } from "../motion";
import { focus } from "../parts";

// Shabnam's cart at the side, after Eurus's drawer, and the parts it shares
// with /cart. It changes the same cart as /cart, where the order is made.
// Built on Libos's panel (libos-cart.tsx). Paint: app/soha/shabnam-cart.css.
//
// What is real for a shopper: the lines, the shop's own free-delivery sum, the
// note (it goes with the order), the link to the cart, the other products, and
// "you save", which counts the cards' own markdowns.
// What is not: KPOS holds no goods for a cart, and this storefront takes no
// discount code yet (the promo codes on GitHub's main do: a shop that has one
// says `promo: true`, and the sample gives way to the real field on /cart). The
// timer and the code field are drawn in the owner's preview only, marked as a
// sample, and change no sum. A live shop never gets them, whatever is saved.

/** The owner's settings of the cart: theme "shabnam", section "cart" (lib/theme-sections). All optional. */
export type CartSection = {
  moreTitle?: string;
  /** Goods offered beside the cart; without them, the shop's popular ones. */
  more?: { product: string }[];
  hideMore?: boolean;
  hideShare?: boolean;
  hideNote?: boolean;
  /** Preview only, see above. */
  reserveMinutes?: number;
  coupon?: boolean;
};

const NONE: CartSection = {};

/** The shop's own settings, else in the preview the theme's sample; `demo` in the preview alone. */
export function useCartSection(store?: StoreInfo | null): { section: CartSection; demo: boolean } {
  const info = useStoreInfo(store);
  const preview = usePreviewTheme();
  const own = sectionOf<CartSection>(info, "cart");
  const [sample, setSample] = useState<CartSection | null>(null);
  // The cart and orders pages read the shop in the browser, without its samples.
  const ask = preview !== null && info !== null && own === null;
  useEffect(() => {
    if (!ask || !preview || !info) return;
    let live = true;
    void import("@/lib/theme-samples").then((m) => live && setSample(sectionOf<CartSection>(m.dressInfo(info, preview, false), "cart")));
    return () => {
      live = false;
    };
  }, [ask, preview, info]);
  return { section: own ?? (ask ? sample : null) ?? NONE, demo: preview !== null };
}

/** The sum this shop delivers free from; null where that would promise nothing (no delivery, or no fee to drop). */
export function freeFromOf(info: StoreInfo | null): number | null {
  if (!info) return null;
  const f = normalizeFulfillment(info);
  return f.deliveryEnabled && f.deliveryFee > 0 ? f.freeDeliveryFrom : null;
}

/** How far the goods are from free delivery. */
export function FreeDelivery({ subtotal, from, className = "" }: { subtotal: number; from: number | null; className?: string }) {
  const { t } = useTranslations();
  const { format } = usePrice();
  if (!from) return null;
  const short = from - subtotal;
  return (
    <div className={`shabnam-free ${className}`}>
      <p>
        <TruckIcon className="h-5 w-5" />
        {short > 0 ? t("cart.freeDeliveryHint").replace("{amount}", format(short)) : t("home.shipFree")}
      </p>
      <span aria-hidden style={{ width: `${Math.min(100, Math.max(0, (subtotal / from) * 100))}%` }} />
    </div>
  );
}

// ── The preview's samples ──────────────────────────────────────────────────

const START = "shabnam-reserve:preview";

/** When the sample countdown began in this tab; a finished one begins again. */
function startOf(length: number): number {
  const now = Date.now();
  try {
    const kept = Number(window.sessionStorage.getItem(START));
    if (kept > 0 && kept <= now && now - kept < length) return kept;
    window.sessionStorage.setItem(START, String(now));
  } catch {
    // No storage in this frame: it begins again with every page.
  }
  return now;
}

/** "Reserved for 09:53", as a sample. It is not read out every second. */
export function Reserve({ section, demo, className = "" }: { section: CartSection; demo: boolean; className?: string }) {
  const { t } = useTranslations();
  const minutes = demo ? Math.min(60, Math.max(0, Math.round(Number(section.reserveMinutes) || 0))) : 0;
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (!minutes) return;
    const end = startOf(minutes * 60_000) + minutes * 60_000;
    const tick = () => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [minutes]);
  if (!minutes || !left) return null;
  const time = `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
  const [before, after] = t("shabnam.cartReserve").split("{time}");
  return (
    <div className={`shabnam-reserve ${className}`}>
      <p>
        {before}
        <b className="tabular-nums">{time}</b>
        {after}
      </p>
      <small>{t("shabnam.cartReserveDemo")}</small>
    </div>
  );
}

/** Whether the sample code field is drawn: in the preview, where the shop has no real promo code (`promo` comes with GitHub's main). */
export const couponSample = (section: CartSection, demo: boolean, info: StoreInfo | null) =>
  demo && section.coupon === true && (info as { promo?: boolean } | null)?.promo !== true;

/** A code field, as a sample: it takes no code and changes no sum. */
export function Coupon({ id }: { id: string }) {
  const { t } = useTranslations();
  const [tried, setTried] = useState(false);
  return (
    <form
      className="shabnam-field"
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
      }}
    >
      <label htmlFor={id}>{t("shabnam.cartCoupon")}</label>
      <div>
        <input id={id} type="text" autoComplete="off" maxLength={40} placeholder={t("shabnam.cartCouponHint")} aria-describedby={`${id}-demo`} />
        <button type="submit" className={focus}>
          {t("shabnam.cartCouponApply")}
        </button>
      </div>
      <small id={`${id}-demo`}>{t("shabnam.cartCouponDemo")}</small>
      <small role="status">{tried ? t("shabnam.cartCouponNone") : ""}</small>
    </form>
  );
}

// ── The link to a cart ─────────────────────────────────────────────────────

/** This cart as a link; null at an address that does not name the shop. */
function useCartLink(): string | null {
  const keep = usePreviewHref();
  const lines = useCart();
  if (typeof window === "undefined" || lines.length === 0 || !slugFromHost(window.location.host)) return null;
  return window.location.origin + keep("/cart") + cartHash(lines);
}

export function ShareCart({ id }: { id: string }) {
  const { t } = useTranslations();
  const link = useCartLink();
  // The link it was said of: a changed cart is another link.
  const [said, setSaid] = useState<{ link: string; ok: boolean } | null>(null);
  if (!link) return null;
  const now = said?.link === link ? said : null;
  return (
    <div className="shabnam-field">
      <label htmlFor={id}>{t("shabnam.cartShareLink")}</label>
      <div>
        <input id={id} type="text" readOnly value={link} onFocus={(e) => e.currentTarget.select()} aria-describedby={`${id}-hint`} />
        <button type="button" data-ink onClick={() => void copyText(link).then((ok) => setSaid({ link, ok }))} className={focus}>
          {now?.ok ? t("shabnam.cartCopied") : t("shabnam.cartCopy")}
        </button>
      </div>
      <small id={`${id}-hint`}>{t("shabnam.cartShareHint")}</small>
      <small role="status">{now ? t(now.ok ? "shabnam.cartCopied" : "shabnam.cartCopyFailed") : ""}</small>
    </div>
  );
}

/** Someone sent a cart: it enters this one only on a yes. */
function SentCart() {
  const { t } = useTranslations();
  const ref = useRef<HTMLDialogElement>(null);
  const [lines, setLines] = useState<CartLine[] | null>(null);
  useEffect(() => {
    const read = () => setLines(cartFromHash(window.location.hash));
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  useEffect(() => {
    if (lines && !ref.current?.open) ref.current?.showModal();
  }, [lines]);
  if (!lines) return null;
  const done = (take: boolean) => {
    window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    if (take) {
      takeCart(lines);
      // The cart page read the cart before this answer.
      window.location.reload();
    } else setLines(null);
  };
  return (
    <dialog ref={ref} className="shabnam-sent" aria-labelledby="shabnam-sent" onClose={() => done(false)}>
      <h2 id="shabnam-sent">{t("shabnam.cartGot")}</h2>
      <p>{t("shabnam.cartGotText").replace("{count}", String(lines.reduce((n, l) => n + l.qty, 0)))}</p>
      <div>
        <button type="button" onClick={() => done(false)} className={`shabnam-btn ${focus}`}>
          {t("shabnam.cartGotNo")}
        </button>
        <button type="button" onClick={() => done(true)} className={`shabnam-btn shabnam-btn--ink ${focus}`}>
          {t("shabnam.cartGotYes")}
        </button>
      </div>
    </dialog>
  );
}

// ── Other products ─────────────────────────────────────────────────────────

/** Goods to offer beside the cart: the owner's, else the shop's popular ones; none that the cart holds or that are sold out. */
export function useMore(section: CartSection, inCart: string[], most: number): CatalogProduct[] {
  const preview = usePreviewTheme();
  const [goods, setGoods] = useState<StoreProduct[]>([]);
  const hidden = section.hideMore === true;
  const picked = (section.more ?? []).map((m) => m.product).join("|");
  useEffect(() => {
    if (hidden) return;
    let live = true;
    const ask = picked
      ? Promise.all(picked.split("|").map(productDetail)).then((list) => list.filter((p): p is StoreProduct => p !== null))
      : getStoreProducts({ limit: 20, slug: getStoreSlugClient() }).then(async (r) =>
          // The preview of an empty shop is the sample shop.
          r.products.length === 0 && preview ? (await import("@/lib/theme-samples")).goodsOf(preview).slice(0, 20) : r.products,
        );
    // Without them the cart is whole.
    // The ones the owner marked popular first, unless the owner named the goods.
    ask.then((list) => live && setGoods(picked ? list : [...list].sort((a, b) => Number(b.popular === true) - Number(a.popular === true)))).catch(() => {});
    return () => {
      live = false;
    };
  }, [hidden, picked, preview]);
  if (hidden) return [];
  return goods
    // A size in the cart is a line under its own id.
    .filter((p) => !inCart.includes(p.id) && !p.variants?.some((v) => inCart.includes(v.id)))
    .map(toCatalogProduct)
    .filter((p) => p.price > 0 && (p.preorder || p.quantity >= 1))
    .slice(0, most);
}

function More({ list, title, leave }: { list: CatalogProduct[]; title: string; leave: () => void }) {
  const { t } = useTranslations();
  const { format } = usePrice();
  return (
    <section aria-labelledby="shabnam-side-more" className="shabnam-side-more">
      <h3 id="shabnam-side-more">{title}</h3>
      <ul className="no-scrollbar">
        {list.map((p) => {
          const href = `/products/${p.id}`;
          return (
            <li key={p.id}>
              <Link href={href} onClick={leave} tabIndex={-1} aria-hidden className="shabnam-side-photo">
                {p.image ? <img src={p.image} alt="" loading="lazy" /> : <BoxIcon className="h-6 w-6" />}
              </Link>
              <p>
                <Link href={href} onClick={leave} className={`shabnam-side-name ${focus}`}>
                  {p.name}
                </Link>
                <span className="shabnam-side-price" data-less={p.oldPrice ? "" : undefined}>
                  {p.priceFrom ? t("product.fromAmount").replace("{n}", format(p.price, p.quantityType)) : format(p.price, p.quantityType)}
                  {p.oldPrice ? <s>{format(p.oldPrice)}</s> : null}
                </span>
              </p>
              {p.hasOptions ? (
                // A size or colour is chosen on the product's own page.
                <Link href={href} onClick={leave} aria-label={`${t("home.viewProduct")}: ${p.name}`} className={`shabnam-side-add ${focus}`}>
                  <PlusIcon className="h-5 w-5" strokeWidth={2} />
                </Link>
              ) : (
                <button
                  type="button"
                  aria-label={`${t("product.addToCart")}: ${p.name}`}
                  onClick={() => {
                    setLineQty(p.id, 1, p.price);
                    trackAddToCart({ id: p.id, name: p.name, price: p.price }, 1);
                  }}
                  className={`shabnam-side-add ${focus}`}
                >
                  <PlusIcon className="h-5 w-5" strokeWidth={2} />
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// ── The lines ──────────────────────────────────────────────────────────────

type Row = {
  line: CartLine;
  name: string;
  image: string | null;
  price: number;
  old: number | null;
  type: string | null | undefined;
  choices: string;
  /** "Buyurtmaga · 15 kun", for goods the shelf does not cover. */
  order: string | null;
  max: number;
  /** No longer sold here: it can only be taken out. */
  gone?: boolean;
};

function rowOf(line: CartLine, product: StoreProduct | null, words: { order: string; gone: string }): Row {
  const size = product?.variants?.length ? cartVariant(product, line) : null;
  if (!product || (product.variants?.length && !size))
    return { line, name: product?.name ?? words.gone, image: product?.image ?? null, price: 0, old: null, type: null, choices: choicesText(line.options), order: product ? words.gone : null, max: 0, gone: true };
  const { max, onOrder } = stockOf(size ? size.quantity : Number(product.quantity) || 0, product.preorder === true);
  const price = size?.price ?? Math.round(toAmount(product.priceOut));
  return {
    line,
    name: product.name,
    image: size?.image ?? product.image ?? null,
    price,
    old: size ? (size.oldPrice && size.oldPrice > price ? size.oldPrice : null) : toOldPrice(product.oldPrice, price),
    type: product.quantityType,
    choices: choicesText(size?.options ?? line.options),
    order: onOrder ? onOrderLabel(words.order, product.leadTime) : null,
    max,
  };
}

function LineRow({ row, leave }: { row: Row; leave: () => void }) {
  const { t } = useTranslations();
  const { format } = usePrice();
  const { line, name, max } = row;
  const href = `/products/${line.id}`;
  // Not `disabled`: the button under the finger would lose the keyboard's place.
  const step = (by: 1 | -1) => {
    const qty = line.qty + by;
    if (qty >= 1 && (by < 0 || qty <= max)) setLineQty(line.id, qty, row.price, line.options);
  };
  return (
    <li data-off={!line.selected || undefined}>
      <Link href={href} onClick={leave} tabIndex={-1} aria-hidden className="shabnam-side-photo">
        {row.image ? <img src={row.image} alt="" /> : <BoxIcon className="h-7 w-7" />}
      </Link>
      <div className="shabnam-side-words">
        <Link href={href} onClick={leave} className={`shabnam-side-name ${focus}`}>
          {name}
        </Link>
        {row.choices && <small>{row.choices}</small>}
        {row.order && <small>{row.order}</small>}
        {!row.gone && (
          <div role="group" aria-label={`${t("cart.quantity")}: ${name}`} className="shabnam-side-qty">
            <button type="button" aria-disabled={line.qty <= 1 || undefined} onClick={() => step(-1)} aria-label={`${t("cart.decrease")}: ${name}`} className={focus}>
              <MinusIcon className="h-4 w-4" strokeWidth={1.4} />
            </button>
            <span aria-live="polite">
              {line.qty}
              {isWeighed(row.type) ? ` ${t("common.unitKg")}` : ""}
            </span>
            <button type="button" aria-disabled={line.qty >= max || undefined} onClick={() => step(1)} aria-label={`${t("cart.increase")}: ${name}`} className={focus}>
              <PlusIcon className="h-4 w-4" strokeWidth={1.4} />
            </button>
          </div>
        )}
      </div>
      <div className="shabnam-side-end">
        <button type="button" onClick={() => removeFromCart(line.id, line.options)} aria-label={`${t("cart.remove")}: ${name}`} className={`shabnam-icon ${focus}`}>
          <TrashIcon className="h-[22px] w-[22px]" strokeWidth={1.3} />
        </button>
        {!row.gone && (
          <span className="shabnam-side-price" data-less={row.old ? "" : undefined}>
            {format(row.price * line.qty)}
            {row.old ? <s>{format(row.old * line.qty)}</s> : null}
          </span>
        )}
      </div>
    </li>
  );
}

// ── Share, note, code: three buttons and the sheet over the foot ───────────

type SheetKey = "share" | "note" | "coupon";

const SIGNS: Record<SheetKey, ReactNode> = {
  share: <path d="M12.5 4.5 17 9l-4.5 4.5M16.5 9H9a6 6 0 0 0-6 6" />,
  note: <path d="M4 16h3l8.5-8.5-3-3L4 13zM11 6l3 3M11 16h5" />,
  coupon: <path d="M3.5 10.5v-6a1 1 0 0 1 1-1h6l6 6a1 1 0 0 1 0 1.400l-5.600 5.600a1 1 0 0 1-1.400 0zM7 7h.01" />,
};

function Note({ onDone }: { onDone: () => void }) {
  const { t } = useTranslations();
  const [text, setText] = useState(getCartNote);
  return (
    <form
      className="shabnam-field"
      onSubmit={(e) => {
        e.preventDefault();
        onDone();
      }}
    >
      <label htmlFor="shabnam-note">{t("shabnam.cartNoteHint")}</label>
      <textarea
        id="shabnam-note"
        rows={3}
        maxLength={NOTE_MAX}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          saveCartNote(e.target.value);
        }}
      />
      <button type="submit" className={`shabnam-btn shabnam-btn--ink ${focus}`}>
        {t("shabnam.cartNoteSave")}
      </button>
    </form>
  );
}

function Sheet({ of, title, onClose, children }: { of: SheetKey; title: string; onClose: () => void; children: ReactNode }) {
  const { t } = useTranslations();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("input, textarea")?.focus({ preventScroll: true });
    // Back to the button it was opened by.
    return () => document.querySelector<HTMLElement>(`.shabnam-side-tabs [data-sheet="${of}"]`)?.focus({ preventScroll: true });
  }, [of]);
  return (
    <>
      <div aria-hidden className="shabnam-side-shade" onClick={onClose} />
      <div ref={ref} role="group" aria-label={title} className="shabnam-side-sheet">
        <h3>{title}</h3>
        <button type="button" onClick={onClose} aria-label={t("common.close")} className={`shabnam-side-x ${focus}`}>
          <CloseIcon className="h-5 w-5" strokeWidth={1.5} />
        </button>
        {children}
      </div>
    </>
  );
}

// ── The panel ──────────────────────────────────────────────────────────────

/** The phone field on /cart, where the order is made. */
const FORM = "checkout-phone";

/** On /cart, for who came by "Buyurtma berish": down to the form, which comes in together with the title. */
export function useToForm() {
  useEffect(() => {
    if (window.location.hash !== `#${FORM}`) return;
    const frame = requestAnimationFrame(() => {
      const field = document.getElementById(FORM);
      field?.scrollIntoView({ block: "center" });
      field?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, []);
}

function Inside({ info, sheet, setSheet, leave }: { info: StoreInfo | null; sheet: SheetKey | null; setSheet: (s: SheetKey | null) => void; leave: () => void }) {
  const { t } = useTranslations();
  const { format } = usePrice();
  const { section, demo } = useCartSection(info);
  const lines = useCart();
  const more = useMore(section, lines.map((l) => l.id), 8);
  const [goods, setGoods] = useState<Record<string, StoreProduct | null>>({});
  const box = useRef<HTMLDivElement>(null);
  const ids = [...new Set(lines.map((l) => l.id))].join("|");
  useEffect(() => {
    if (!ids) return;
    let live = true;
    for (const id of ids.split("|")) void productDetail(id).then((p) => live && setGoods((was) => ({ ...was, [id]: p })));
    return () => {
      live = false;
    };
  }, [ids]);

  // The button that was pressed leaves with its line: the keyboard stays in the panel.
  const count = lines.length;
  const before = useRef(count);
  useEffect(() => {
    const changed = count !== before.current;
    before.current = count;
    if (changed && !box.current?.contains(document.activeElement)) box.current?.focus();
  }, [count]);

  const units = lines.reduce((n, l) => n + l.qty, 0);
  const waiting = lines.some((l) => !(l.id in goods));
  const words = { order: t("preorder.label"), gone: t("product.notFoundTitle") };
  const rows = lines.filter((l) => l.id in goods).map((l) => rowOf(l, goods[l.id], words));
  // Lines unticked on the cart page are not in the order, so not in the sum.
  const inOrder = rows.filter((r) => r.line.selected);
  const total = inOrder.reduce((sum, r) => sum + r.price * r.line.qty, 0);
  const was = inOrder.reduce((sum, r) => sum + (r.old ?? r.price) * r.line.qty, 0);
  const from = freeFromOf(info);
  const f = info ? normalizeFulfillment(info) : null;
  const feeLater = f?.deliveryEnabled && f.deliveryFee > 0 && !(from && total >= from);
  const canShare = !section.hideShare && slugFromHost(window.location.host) !== null;
  const tabs = ([["share", canShare, t("shabnam.cartShare")], ["note", !section.hideNote, t("shabnam.cartNote")], ["coupon", couponSample(section, demo, info), t("shabnam.cartCoupon")]] as const).filter(([, on]) => on);
  const open = count > 0 ? tabs.find(([key]) => key === sheet) : undefined;

  return (
    <div ref={box} tabIndex={-1} className="shabnam-side-in">
      <div className="shabnam-side-head" inert={open !== undefined}>
        <h2>
          {t("cart.title")}
          {units > 0 && <b>{units}</b>}
        </h2>
        <button type="button" onClick={leave} aria-label={t("common.close")} className={`shabnam-side-x ${focus}`}>
          <CloseIcon className="h-5 w-5" strokeWidth={1.5} />
        </button>
      </div>
      <div className="shabnam-side-mid" inert={open !== undefined}>
        {count > 0 ? (
          <>
            <div className="shabnam-side-top">
              <Reserve section={section} demo={demo} />
              {!waiting && total > 0 && <FreeDelivery subtotal={total} from={from} />}
            </div>
            <ul className="shabnam-side-lines" aria-busy={waiting || undefined}>
              {rows.map((r) => (
                <LineRow key={cartLineKey(r.line)} row={r} leave={leave} />
              ))}
              {waiting && <li aria-hidden className="shabnam-side-wait" />}
            </ul>
          </>
        ) : (
          <div className="shabnam-side-none">
            <BagIcon className="h-9 w-9" strokeWidth={1.2} />
            <p>{t("cart.empty")}</p>
            <Link href="/catalog" onClick={leave} className={`shabnam-btn shabnam-btn--ink ${focus}`}>
              {t("cart.continueShopping")}
            </Link>
          </div>
        )}
        {more.length > 0 && <More list={more} title={section.moreTitle?.trim() || t("shabnam.cartMore")} leave={leave} />}
      </div>
      {count > 0 && (
        <div className="shabnam-side-foot" inert={open !== undefined}>
          {tabs.length > 0 && (
            <div className="shabnam-side-tabs">
              {tabs.map(([key, , name]) => (
                <button key={key} type="button" data-sheet={key} aria-expanded={open?.[0] === key} onClick={() => setSheet(key)} className={focus}>
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="h-[18px] w-[18px]">
                    {SIGNS[key]}
                  </svg>
                  {name}
                </button>
              ))}
            </div>
          )}
          <dl>
            <div data-sum>
              <dt>{t("cart.totalPrice")}</dt>
              <dd>{waiting ? "…" : format(total)}</dd>
            </div>
            {!waiting && was > total && (
              <div>
                <dt>{t("shabnam.cartSaved").replace("{sum}", format(was - total))}</dt>
                <dd>
                  <s>{format(was)}</s>
                </dd>
              </div>
            )}
          </dl>
          {feeLater && <small>{t("shabnam.cartFeeLater")}</small>}
          <div className="shabnam-side-go">
            <Link href="/cart" onClick={leave} className={`shabnam-btn ${focus}`}>
              {t("cartBar.open")}
            </Link>
            <Link href={`/cart#${FORM}`} onClick={leave} className={`shabnam-btn shabnam-btn--ink ${focus}`}>
              {t("cart.checkout")}
            </Link>
          </div>
        </div>
      )}
      {open && (
        <Sheet key={open[0]} of={open[0]} title={open[2]} onClose={() => setSheet(null)}>
          {open[0] === "share" ? <ShareCart id="shabnam-side-share" /> : open[0] === "note" ? <Note onDone={() => setSheet(null)} /> : <Coupon id="shabnam-side-coupon" />}
        </Sheet>
      )}
    </div>
  );
}

const EVENT = "shabnam:cart";

/** For a link to /cart: a plain press opens the panel in its place. A press that asks for a new tab, and /cart itself, keep the link. */
export function openCart(e: MouseEvent<HTMLAnchorElement>) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || window.location.pathname === "/cart") return;
  // next/link leaves a press alone once it is prevented.
  e.preventDefault();
  window.dispatchEvent(new Event(EVENT));
}

let quietUntil = 0;
/** Before an add that leads on to /cart by itself: the panel stays shut. */
export function quietAdd() {
  quietUntil = Date.now() + 1000;
}

/** The panel; one stands in the bar. It opens by `openCart`, and when a product enters the cart on this page. */
export function ShabnamCart({ info }: { info: StoreInfo | null }) {
  const { t } = useTranslations();
  const path = usePathname();
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [sheet, setSheet] = useState<SheetKey | null>(null);
  // Another page came (back button, a link): the panel does not follow it there.
  const [on, setOn] = useState(path);
  if (on !== path) {
    setOn(path);
    setOpen(false);
    setSheet(null);
  }
  useEffect(() => {
    const show = () => setOpen(true);
    // A new line, not one more of a line: the steppers on the cards stay usable.
    let had = new Set(getCart().map(cartLineKey));
    const added = () => {
      const has = getCart().map(cartLineKey);
      const fresh = has.some((k) => !had.has(k));
      had = new Set(has);
      if (fresh && Date.now() > quietUntil && window.location.pathname !== "/cart") show();
    };
    window.addEventListener(EVENT, show);
    window.addEventListener("kpos:cart", added);
    return () => {
      window.removeEventListener(EVENT, show);
      window.removeEventListener("kpos:cart", added);
    };
  }, []);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  const leave = () => {
    setOpen(false);
    setSheet(null);
  };
  return (
    <>
      <dialog
        ref={ref}
        className="shabnam-side"
        aria-label={t("cart.title")}
        onClose={leave}
        onKeyDown={(e) => {
          // Esc puts away the sheet first, then the panel.
          if (e.key !== "Escape" || !sheet) return;
          e.preventDefault();
          setSheet(null);
        }}
        onClick={(e) => e.target === e.currentTarget && leave()}
      >
        {open && <Inside info={info} sheet={sheet} setSheet={setSheet} leave={leave} />}
      </dialog>
      <SentCart />
    </>
  );
}

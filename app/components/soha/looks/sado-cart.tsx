"use client";

import Link from "@/app/components/ShopLink";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePrice } from "@/hooks/usePrice";
import { useTranslations } from "@/hooks/useTranslations";
import { cartLineKey, getCart, removeFromCart, setLineQty, useCart, type CartLine } from "@/lib/cart-store";
import { formatAmount, toAmount } from "@/lib/format";
import { normalizeFulfillment } from "@/lib/fulfillment";
import { choicesText, type OptionChoice } from "@/lib/product-options";
import { cartVariant } from "@/lib/product-variants";
import { stockOf } from "@/lib/stock";
import type { StoreInfo, StoreProduct } from "@/lib/store-api";
import { useStoreInfo } from "@/lib/use-store-info";
import { pagePreview, sampleProduct } from "@/lib/theme-preview";
import { BagIcon, CloseIcon } from "../../icons/ShopIcons";
import { productDetail } from "../motion";
import { CategoryPhoto, focus } from "../parts";

// Sado's cart, after Shopify's Impact demo: a sheet from the right that opens
// when something new goes in, and the line about free delivery that both the
// sheet and the cart page carry. The order itself is still placed on /cart.
// Paint and movement: app/soha/sado.css.

/** A native dialog as a sheet along one side: Esc and a press beside it close it. */
export function Drawer({ open, onClose, title, side, children }: { open: boolean; onClose: () => void; title: string; side: "left" | "top" | "right"; children: ReactNode }) {
  const { t } = useTranslations();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // The field asks for focus before the panel is on screen; ask again now.
      if (side === "top") dialog.querySelector("input")?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open, side]);
  return (
    <dialog ref={ref} aria-label={title} data-side={side} className="sado-drawer" onClose={onClose} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sado-drawer-in">
        <button type="button" onClick={onClose} aria-label={t("common.close")} className={`sado-close ${focus}`}>
          <CloseIcon className="h-5 w-5" strokeWidth={2} />
        </button>
        {open && children}
      </div>
    </dialog>
  );
}

/** "Yana 120 000 soʼm qoʼshing, yetkazish bepul boʼladi" over a line that fills up; nothing for a shop without free delivery. */
export function FreeDelivery({ info, total }: { info: StoreInfo | null; total: number }) {
  const { t } = useTranslations();
  const { format } = usePrice();
  if (!info) return null;
  const f = normalizeFulfillment(info);
  if (!f.deliveryEnabled) return null;
  const from = f.deliveryFee === 0 ? 0 : f.freeDeliveryFrom;
  if (from === null) return null;
  const left = Math.max(0, from - total);
  const part = from === 0 ? 1 : Math.min(1, total / from);
  return (
    <div className="sado-free">
      <p>{left > 0 ? t("cart.freeDeliveryHint").replace("{amount}", format(left)) : t("home.shipFree")}</p>
      <div role="progressbar" aria-label={t("home.delivery")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(part * 100)}>
        <span style={{ transform: `scaleX(${part})` }} />
      </div>
    </div>
  );
}

type Goods = { line: CartLine; key: string; id: string; name: string; price: number; image: string | null; choices: string; max: number };

function goodsOf(line: CartLine, product: StoreProduct): Goods | null {
  const size = product.variants?.length ? cartVariant(product, line) : null;
  if (product.variants?.length && !size) return null;
  const { max } = stockOf(size ? size.quantity : Number(product.quantity) || 0, product.preorder === true);
  return {
    line,
    key: cartLineKey(line),
    id: line.id,
    name: product.name,
    price: size?.price ?? Math.round(toAmount(product.priceOut)),
    image: size?.image ?? product.image,
    choices: choicesText((size?.options ?? line.options) as OptionChoice[] | undefined),
    max,
  };
}

/** The cart's lines with their goods; asked for only while the sheet is open. */
function useGoods(lines: CartLine[], on: boolean): { goods: Goods[]; waiting: boolean } {
  const [known, setKnown] = useState<Record<string, StoreProduct | null>>({});
  const ids = [...new Set(lines.map((l) => l.id))].join("|");
  useEffect(() => {
    if (!on || !ids) return;
    let live = true;
    const preview = pagePreview();
    void Promise.all(ids.split("|").map(async (id) => [id, (preview ? sampleProduct(preview, id) : null) ?? (await productDetail(id))] as const)).then((pairs) => {
      if (live) setKnown((was) => ({ ...was, ...Object.fromEntries(pairs) }));
    });
    return () => {
      live = false;
    };
  }, [ids, on]);
  return {
    goods: lines.flatMap((l) => {
      const product = known[l.id];
      const item = product ? goodsOf(l, product) : null;
      return item ? [item] : [];
    }),
    waiting: lines.some((l) => !(l.id in known)),
  };
}

function Row({ item, onGo }: { item: Goods; onGo: () => void }) {
  const { t } = useTranslations();
  const { format } = usePrice();
  const { line } = item;
  const [text, setText] = useState<string | null>(null);
  const settle = () => {
    const n = Math.floor(Number(text));
    if (text && n >= 1) setLineQty(line.id, Math.min(n, item.max), item.price, line.options);
    setText(null);
  };
  return (
    <li>
      <Link href={`/products/${item.id}`} tabIndex={-1} aria-hidden onClick={onGo} className="sado-line-photo">
        <CategoryPhoto src={item.image} fit="contain" className="h-full w-full" />
      </Link>
      <div className="min-w-0">
        <Link href={`/products/${item.id}`} onClick={onGo} className={`sado-line-name break-words ${focus}`}>
          {item.name}
        </Link>
        <p>{format(item.price)}</p>
        {item.choices && <p className="sado-line-choice break-words">{item.choices}</p>}
      </div>
      <div className="sado-line-count">
        <input
          type="text"
          inputMode="numeric"
          aria-label={`${t("cart.quantity")}: ${item.name}`}
          value={text ?? String(line.qty)}
          onChange={(e) => setText(e.target.value.replace(/\D/g, "").slice(0, 4))}
          onFocus={(e) => e.target.select()}
          onBlur={settle}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        />
        <button type="button" onClick={() => removeFromCart(line.id, line.options)} aria-label={`${t("cart.remove")}: ${item.name}`} className={focus}>
          {t("cart.remove")}
        </button>
      </div>
    </li>
  );
}

// "Buy now" goes straight to the cart page: the sheet stays shut for that one write.
let quiet = false;
export function withoutSheet(write: () => void): void {
  quiet = true;
  write();
  quiet = false;
}

/** The sheet, and `ask` to open it. It opens by itself when something new goes in on this tab: a new line anywhere, or more of the product whose page this is. */
export function useCartSheet(pathname: string): { open: boolean; ask: () => void; close: () => void } {
  const [open, setOpen] = useState(false);
  const blocked = pathname === "/cart";
  const here = /^\/products\/([^/]+)/.exec(pathname)?.[1] ?? null;
  useEffect(() => {
    const count = () => {
      const lines = getCart();
      return [lines.length, lines.reduce((n, l) => n + (l.id === here ? l.qty : 0), 0)];
    };
    let was = count();
    // The event lib/cart-store fires on this tab after every write.
    const onWrite = () => {
      const now = count();
      if ((now[0] > was[0] || now[1] > was[1]) && !blocked && !quiet) setOpen(true);
      was = now;
    };
    window.addEventListener("kpos:cart", onWrite);
    return () => window.removeEventListener("kpos:cart", onWrite);
  }, [blocked, here]);
  return { open: open && !blocked, ask: () => setOpen(true), close: () => setOpen(false) };
}

export function CartSheet({ info, open, onClose }: { info: StoreInfo | null; open: boolean; onClose: () => void }) {
  const { t } = useTranslations();
  const lines = useCart();
  const { goods, waiting } = useGoods(lines, open);
  const units = lines.reduce((n, l) => n + l.qty, 0);
  const total = goods.reduce((sum, g) => sum + (g.line.selected ? g.price * g.line.qty : 0), 0);
  return (
    <Drawer open={open} onClose={onClose} title={t("cart.title")} side="right">
      <div className="sado-sheet">
        <p className="sado-sheet-title">
          {t("cart.title")} {units > 0 && <b>{units > 99 ? "99+" : units}</b>}
        </p>
        {lines.length === 0 ? (
          <div className="sado-sheet-empty">
            <BagIcon className="h-9 w-9" strokeWidth={1.5} />
            <strong>{t("cart.empty")}</strong>
            <Link href="/catalog" onClick={onClose} className={`sado-btn ${focus}`}>
              {t("cart.continueShopping")}
            </Link>
          </div>
        ) : (
          <>
            {!waiting && <FreeDelivery info={info} total={total} />}
            <ul className="sado-sheet-lines" aria-busy={waiting || undefined}>
              {goods.map((g) => (
                <Row key={g.key} item={g} onGo={onClose} />
              ))}
              {waiting && <li aria-hidden className="sado-sheet-wait" />}
            </ul>
            <div className="sado-sheet-foot">
              <p>
                <span>{t("cart.totalPrice")}</span>
                <span className="tabular-nums">
                  {waiting ? "…" : formatAmount(total)} {t("common.currency")}
                </span>
              </p>
              <div>
                <Link href="/cart" onClick={onClose} className={`sado-btn sado-btn--sun ${focus}`}>
                  {t("cartBar.open")}
                </Link>
                <Link href="/cart#checkout-phone" onClick={onClose} className={`sado-btn ${focus}`}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden className="h-5 w-5">
                    <rect x="4" y="10" width="16" height="11" rx="2" />
                    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                  </svg>
                  {t("cart.checkout")}
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </Drawer>
  );
}

/** /cart: the title in the middle over the free delivery line, and the way down to the form for "Buyurtma berish". */
export function SadoCartTop({ subtotal }: { subtotal: number }) {
  const { t } = useTranslations();
  const info = useStoreInfo();
  useEffect(() => {
    if (window.location.hash !== "#checkout-phone") return;
    // This title comes in together with the form.
    const frame = requestAnimationFrame(() => {
      const field = document.getElementById("checkout-phone");
      field?.scrollIntoView({ block: "center" });
      field?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <div className="sado-cart-top">
      <h1>{t("cart.title")}</h1>
      <FreeDelivery info={info} total={subtotal} />
    </div>
  );
}

export function SadoCartEmpty() {
  const { t } = useTranslations();
  return (
    <div className="sado-sheet-empty sado-cart-none">
      <BagIcon className="h-9 w-9" strokeWidth={1.5} />
      <strong>{t("cart.empty")}</strong>
      <Link href="/catalog" className={`sado-btn ${focus}`}>
        {t("cart.continueShopping")}
      </Link>
    </div>
  );
}

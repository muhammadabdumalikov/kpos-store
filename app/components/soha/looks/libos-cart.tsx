"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */

import Link from "@/app/components/ShopLink";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { isWeighed, usePrice } from "@/hooks/usePrice";
import { useTranslations } from "@/hooks/useTranslations";
import { cartLineKey, removeFromCart, setLineQty, useCart, type CartLine } from "@/lib/cart-store";
import { formatAmount, toAmount } from "@/lib/format";
import { normalizeFulfillment } from "@/lib/fulfillment";
import { choicesText } from "@/lib/product-options";
import { cartVariant } from "@/lib/product-variants";
import { onOrderLabel, stockOf } from "@/lib/stock";
import type { StoreInfo, StoreProduct } from "@/lib/store-api";
import { BagIcon, BoxIcon, CloseIcon, MinusIcon, PlusIcon, TrashIcon } from "../../icons/ShopIcons";
import { productDetail } from "../motion";
import { focus } from "../parts";
import { Free } from "./libos-chrome";
import { CurrencyNote } from "./libos-currency";

// Libos's cart at the side, after Blum's: the bag in the bar and every "go to
// the cart" slide it in from the right, with the lines, their counts and the
// sum. It changes the same cart as /cart, where the order is still made.
// Paint: app/soha/libos-cart.css, imported by libos.css.

const EVENT = "libos:cart";
/** The phone field on /cart, where the order is made. */
const FORM = "checkout-phone";

/**
 * For a link to /cart: a plain press opens the panel in its place. A press
 * that asks for a new tab, and the cart page itself, keep the link.
 */
export function openCart(e: MouseEvent<HTMLAnchorElement>) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || window.location.pathname === "/cart") return;
  // next/link leaves a press alone once it is prevented.
  e.preventDefault();
  window.dispatchEvent(new Event(EVENT));
}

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

type Row = {
  line: CartLine;
  name: string;
  image: string | null;
  price: number;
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
  // The product, or this size of it, is gone; the cart page drops such a line.
  if (!product || (product.variants?.length && !size))
    return { line, name: product?.name ?? words.gone, image: product?.image ?? null, price: 0, type: null, choices: choicesText(line.options), order: product ? words.gone : null, max: 0, gone: true };
  const { max, onOrder } = stockOf(size ? size.quantity : Number(product.quantity) || 0, product.preorder === true);
  return {
    line,
    name: product.name,
    image: size?.image ?? product.image ?? null,
    price: size?.price ?? Math.round(toAmount(product.priceOut)),
    type: product.quantityType,
    choices: choicesText(size?.options ?? line.options),
    order: onOrder ? onOrderLabel(words.order, product.leadTime) : null,
    max,
  };
}

function Line({ row, leave }: { row: Row; leave: () => void }) {
  const { t } = useTranslations();
  const { parts } = usePrice();
  const { line, name, max } = row;
  // The whole line, as on the cart page.
  const { amount, suffix } = parts(row.price * line.qty);
  const href = `/products/${line.id}`;
  // Not `disabled`: the button under the finger would lose the keyboard's place.
  const step = (by: 1 | -1) => {
    const qty = line.qty + by;
    if (qty >= 1 && (by < 0 || qty <= max)) setLineQty(line.id, qty, row.price, line.options);
  };
  return (
    <li data-off={!line.selected || undefined}>
      <Link href={href} onClick={leave} tabIndex={-1} aria-hidden className="libos-side-photo">
        {row.image ? <img src={row.image} alt="" /> : <BoxIcon className="h-7 w-7" />}
      </Link>
      <div className="libos-side-words">
        <p>
          <Link href={href} onClick={leave} className={`libos-side-name ${focus}`}>
            {name}
          </Link>
          {!row.gone && (
            <b className="tabular-nums">
              {amount} {suffix}
            </b>
          )}
        </p>
        {row.choices && <small>{row.choices}</small>}
        {row.order && <small>{row.order}</small>}
        <div className="libos-side-tools">
          {!row.gone && (
            <div role="group" aria-label={`${t("cart.quantity")}: ${name}`} className="libos-side-qty">
              <button type="button" aria-disabled={line.qty <= 1 || undefined} onClick={() => step(-1)} aria-label={`${t("cart.decrease")}: ${name}`} className={focus}>
                <MinusIcon className="h-4 w-4" strokeWidth={1.5} />
              </button>
              <span aria-live="polite">
                {line.qty}
                {isWeighed(row.type) ? ` ${t("common.unitKg")}` : ""}
              </span>
              <button type="button" aria-disabled={line.qty >= max || undefined} onClick={() => step(1)} aria-label={`${t("cart.increase")}: ${name}`} className={focus}>
                <PlusIcon className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
          )}
          <button type="button" data-remove onClick={() => removeFromCart(line.id, line.options)} aria-label={`${t("cart.remove")}: ${name}`} className={`libos-round ${focus}`}>
            <TrashIcon className="h-[18px] w-[18px]" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </li>
  );
}

function Inside({ info, leave }: { info: StoreInfo | null; leave: () => void }) {
  const { t } = useTranslations();
  const lines = useCart();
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
    const fewer = count < before.current;
    before.current = count;
    if (fewer && !box.current?.contains(document.activeElement)) box.current?.focus();
  }, [count]);

  const units = lines.reduce((n, l) => n + l.qty, 0);
  const waiting = lines.some((l) => !(l.id in goods));
  const words = { order: t("preorder.label"), gone: t("product.notFoundTitle") };
  const rows = lines.filter((l) => l.id in goods).map((l) => rowOf(l, goods[l.id], words));
  // Lines unticked on the cart page are not in the order, so not in the sum.
  const total = rows.reduce((sum, r) => sum + (r.line.selected ? r.price * r.line.qty : 0), 0);
  const f = info ? normalizeFulfillment(info) : null;
  const from = f?.deliveryEnabled && f.deliveryFee > 0 ? f.freeDeliveryFrom : null;

  return (
    <div ref={box} tabIndex={-1} className="libos-side-in">
      <div className="libos-side-head">
        <h2>
          {t("cart.title")} {units > 0 && <span>({units})</span>}
        </h2>
        <button type="button" onClick={leave} aria-label={t("common.close")} className={`libos-icon ${focus}`}>
          <CloseIcon className="h-5 w-5" strokeWidth={1.5} />
        </button>
      </div>
      {count === 0 ? (
        <div className="libos-side-none">
          <BagIcon className="h-9 w-9" strokeWidth={1.3} />
          <p>{t("cart.empty")}</p>
          <Link href="/catalog" onClick={leave} className={`libos-btn ${focus}`} data-kind="black">
            <span>{t("cart.continueShopping")}</span>
          </Link>
        </div>
      ) : (
        <>
          {from && !waiting && total > 0 ? <Free from={from} subtotal={total} /> : null}
          <ul className="libos-side-lines" aria-busy={waiting || undefined}>
            {rows.map((r) => (
              <Line key={cartLineKey(r.line)} row={r} leave={leave} />
            ))}
            {waiting && <li aria-hidden className="libos-side-wait" />}
          </ul>
          {/* Dollars on the page, soʼm here: the note says why. */}
          <CurrencyNote />
          <div className="libos-side-foot">
            <p>
              <span>{t("cart.totalPrice")}</span>
              <strong className="tabular-nums">
                {waiting ? "…" : formatAmount(total)} {t("common.currency")}
              </strong>
            </p>
            <div>
              <Link href="/cart" onClick={leave} className={`libos-btn ${focus}`} data-kind="line">
                <span>{t("cartBar.open")}</span>
              </Link>
              <Link href={`/cart#${FORM}`} onClick={leave} className={`libos-btn ${focus}`} data-kind="black">
                <span>{t("cart.checkout")}</span>
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/** The panel itself; one stands in the bar and hears every `openCart`. */
export function LibosCart({ info }: { info: StoreInfo | null }) {
  const { t } = useTranslations();
  const path = usePathname();
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  // Another page came (back button, a link): the panel does not follow it there.
  const [on, setOn] = useState(path);
  if (on !== path) {
    setOn(path);
    setOpen(false);
  }
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(EVENT, show);
    return () => window.removeEventListener(EVENT, show);
  }, []);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  const [leave] = useState(() => () => setOpen(false));
  return (
    <dialog ref={ref} className="libos-sheet" data-side="right" aria-label={t("cart.title")} onClose={leave} onClick={(e) => e.target === e.currentTarget && leave()}>
      {open && <Inside info={info} leave={leave} />}
    </dialog>
  );
}

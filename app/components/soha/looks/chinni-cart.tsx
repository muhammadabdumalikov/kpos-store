"use client";
/* eslint-disable @next/next/no-img-element -- shop photos come from any host */

import Link from "@/app/components/ShopLink";
import { useEffect, useState } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import { cartLineKey, removeFromCart, setLineQty, useCart, type CartLine } from "@/lib/cart-store";
import { formatAmount } from "@/lib/format";
import { normalizeFulfillment } from "@/lib/fulfillment";
import { choicesText } from "@/lib/product-options";
import { cartVariant } from "@/lib/product-variants";
import { stockOf } from "@/lib/stock";
import type { StoreInfo, StoreProduct } from "@/lib/store-api";
import { ArrowRightIcon, BoxIcon, MinusIcon, PlusIcon } from "../../icons/ShopIcons";
import { productDetail } from "../motion";
import { focus } from "../parts";
import { Panel } from "./chinni-bits";

// The cart that slides in from the right when something is added, as in the
// sample. It changes the same cart as the cart page, where the order is made.

/** How far the sum is from free delivery, in words and as a line; nothing in a shop without it. */
export function FreeLine({ subtotal, freeFrom }: { subtotal: number; freeFrom: number | null }) {
  const { t } = useTranslations();
  if (!freeFrom || freeFrom <= 0) return null;
  const short = Math.max(0, freeFrom - subtotal);
  const part = Math.min(1, subtotal / freeFrom);
  const [before, after = ""] = t("cart.freeDeliveryHint").split("{amount}");
  return (
    <div className="chinni-free">
      <p>
        {short > 0 ? (
          <>
            {before}
            <b>
              {formatAmount(short)} {t("common.currency")}
            </b>
            {after}
          </>
        ) : (
          t("home.shipFree")
        )}
      </p>
      <div className="chinni-free-line" aria-hidden>
        <span style={{ transform: `scaleX(${part})` }} />
      </div>
    </div>
  );
}

type Shown = { line: CartLine; name: string; image: string | null; price: number; choices: string; max: number };

function shownLine(line: CartLine, product: StoreProduct): Shown | null {
  const size = product.variants?.length ? cartVariant(product, line) : null;
  // One size of a product, gone from the shop: the cart page drops it.
  if (product.variants?.length && !size) return null;
  return {
    line,
    name: product.name,
    image: size?.image ?? product.image ?? null,
    price: size?.price ?? Math.round(parseFloat(String(product.priceOut)) || 0),
    choices: choicesText(size?.options ?? line.options),
    max: stockOf(size ? size.quantity : product.quantity, product.preorder === true).max,
  };
}

export function ChinniCart({ open, onClose, info }: { open: boolean; onClose: () => void; info: StoreInfo | null }) {
  const { t } = useTranslations();
  const lines = useCart();
  const [goods, setGoods] = useState<Record<string, StoreProduct | null>>({});
  const ids = [...new Set(lines.map((l) => l.id))].join(" ");

  useEffect(() => {
    if (!open || !ids) return;
    let live = true;
    const list = ids.split(" ");
    void Promise.all(list.map((id) => productDetail(id))).then((found) => {
      if (live) setGoods((old) => ({ ...old, ...Object.fromEntries(list.map((id, i) => [id, found[i]])) }));
    });
    return () => {
      live = false;
    };
  }, [open, ids]);

  const shown = lines.flatMap((line) => {
    const product = goods[line.id];
    const row = product ? shownLine(line, product) : null;
    return row ? [row] : [];
  });
  const waiting = lines.some((l) => goods[l.id] === undefined);
  const units = lines.reduce((n, l) => n + l.qty, 0);
  // What is ticked on the cart page is what will be ordered.
  const subtotal = shown.reduce((sum, r) => sum + (r.line.selected ? r.price * r.line.qty : 0), 0);
  const currency = t("common.currency");
  const freeFrom = info ? normalizeFulfillment(info) : null;
  // Stock is per product: what its other lines hold is not left for this one.
  const heldElsewhere = (r: Shown) => lines.reduce((n, l) => (l.id === r.line.id && l !== r.line ? n + l.qty : n), 0);

  return (
    <Panel side="right" open={open} onClose={onClose} title={t("nav.cart")}>
      <div className="chinni-tray">
        <h2 className="chinni-tray-title">
          {t("nav.cart")} ({units})
        </h2>
        {lines.length === 0 ? (
          <div className="chinni-tray-empty">
            <p>{t("cart.empty")}</p>
            <Link href="/catalog" onClick={onClose} className={`chinni-go ${focus}`}>
              {t("home.allProducts")}
            </Link>
          </div>
        ) : (
          <>
            {!waiting && freeFrom?.deliveryEnabled && <FreeLine subtotal={subtotal} freeFrom={freeFrom.freeDeliveryFrom} />}
            <ul className="chinni-tray-lines" aria-busy={waiting || undefined}>
              {shown.map((r) => {
                const room = r.max - heldElsewhere(r);
                return (
                  <li key={cartLineKey(r.line)}>
                    <Link href={`/products/${r.line.id}`} onClick={onClose} tabIndex={-1} aria-hidden className="chinni-tray-photo">
                      {r.image ? <img src={r.image} alt="" /> : <BoxIcon className="h-7 w-7" />}
                    </Link>
                    <div className="chinni-tray-words">
                      <Link href={`/products/${r.line.id}`} onClick={onClose} className={`line-clamp-2 break-words ${focus}`}>
                        {r.name}
                      </Link>
                      {r.choices && <p className="chinni-tray-choice">{r.choices}</p>}
                      <div className="chinni-qty" role="group" aria-label={`${t("cart.quantity")}: ${r.name}`}>
                        <button type="button" disabled={r.line.qty <= 1} onClick={() => setLineQty(r.line.id, r.line.qty - 1, r.price, r.line.options)} aria-label={t("cart.decrease")} className={focus}>
                          <MinusIcon className="h-3.5 w-3.5" />
                        </button>
                        <span aria-live="polite">{r.line.qty}</span>
                        <button type="button" disabled={r.line.qty >= room} onClick={() => setLineQty(r.line.id, r.line.qty + 1, r.price, r.line.options)} aria-label={t("cart.increase")} className={focus}>
                          <PlusIcon className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="chinni-tray-end">
                      <b>
                        {formatAmount(r.price * r.line.qty)} {currency}
                      </b>
                      <button type="button" onClick={() => removeFromCart(r.line.id, r.line.options)} aria-label={`${t("cart.remove")}: ${r.name}`} className={focus}>
                        {t("cart.remove")}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="chinni-tray-foot">
              <p className="chinni-tray-sum">
                <span>{t("cart.totalPrice")}</span>
                <b>
                  {waiting ? "…" : formatAmount(subtotal)} {currency}
                </b>
              </p>
              <Link href="/cart" onClick={onClose} className={`chinni-go chinni-go--wide ${focus}`}>
                <span className="chinni-roll" data-text={t("cart.checkout")}>
                  <span>{t("cart.checkout")}</span>
                </span>
              </Link>
              <button type="button" onClick={onClose} className={`chinni-tray-back ${focus}`}>
                {t("cart.continueShopping")}
                <ArrowRightIcon className="h-5 w-5" strokeWidth={1.6} />
              </button>
            </div>
          </>
        )}
      </div>
    </Panel>
  );
}

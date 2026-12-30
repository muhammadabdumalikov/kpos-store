"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */

import Link from "@/app/components/ShopLink";
import { useEffect, useState } from "react";
import { isWeighed, usePrice } from "@/hooks/usePrice";
import { useTranslations } from "@/hooks/useTranslations";
import { cartLineKey, setLineQty, summarizeCart, useCart, type CartLine } from "@/lib/cart-store";
import { toCatalogProduct, type CatalogProduct } from "@/lib/catalog-pages";
import { freeDeliveryShortfall, normalizeFulfillment } from "@/lib/fulfillment";
import { toAmount } from "@/lib/format";
import { choicesText } from "@/lib/product-options";
import { cartVariant } from "@/lib/product-variants";
import { stockOf } from "@/lib/stock";
import { getStoreProducts, type StoreInfo, type StoreProduct } from "@/lib/store-api";
import { getStoreSlugClient } from "@/lib/store-slug";
import { pagePreview } from "@/lib/theme-preview";
import { ProductCard } from "../../ProductCard";
import { BoxIcon, MinusIcon, PlusIcon } from "../../icons/ShopIcons";
import { productDetail } from "../motion";
import { focus } from "../parts";

// Dovon's cart panel and the short rows of other goods it and two pages show.
// Everything in them is the shop's own: its prices, stock, delivery terms and
// the goods it has on sale. Paint: app/soha/dovon.css.

let shelf: { slug: string | null; job: Promise<CatalogProduct[]> } | null = null;

/** The first page of the shop's goods, asked for once per page load and shop. */
export function loadShelf(): Promise<CatalogProduct[]> {
  const slug = getStoreSlugClient();
  if (!shelf || shelf.slug !== slug) {
    const job = getStoreProducts({ limit: 40, slug })
      .then(async (r) => {
        // The owner previews a shop with nothing on sale yet: the theme's sample goods.
        const theme = r.products.length === 0 ? pagePreview() : null;
        return (theme ? (await import("@/lib/theme-samples")).goodsOf(theme) : r.products).map(toCatalogProduct);
      })
      .catch(() => {
        // The next ask tries again.
        shelf = null;
        return [];
      });
    shelf = { slug, job };
  }
  return shelf.job;
}

function useShelf(): CatalogProduct[] {
  const [goods, setGoods] = useState<CatalogProduct[]>([]);
  useEffect(() => {
    let live = true;
    void loadShelf().then((list) => live && setGoods(list));
    return () => {
      live = false;
    };
  }, []);
  return goods;
}

export function Rows({ goods }: { goods: CatalogProduct[] }) {
  return (
    <ul className="dovon-rows">
      {goods.map((p) => (
        <li key={p.id}>
          <ProductCard {...p} variant="row" />
        </li>
      ))}
    </ul>
  );
}

/** Other goods to add, those the shoppers order most first; none that is sold out or already in the cart. */
export function MoreGoods({ limit = 6 }: { limit?: number }) {
  const { t } = useTranslations();
  const goods = useShelf();
  const lines = useCart();
  // What the list opened with: a product added from it stays, with its count.
  const [held, setHeld] = useState<{ goods: CatalogProduct[]; pick: CatalogProduct[] }>({ goods, pick: [] });
  if (held.goods !== goods) {
    const inCart = new Set(lines.map((l) => l.id));
    const free = goods.filter((p) => p.price > 0 && !inCart.has(p.id) && !stockOf(p.quantity, p.preorder).soldOut);
    setHeld({ goods, pick: [...free.filter((p) => p.popular), ...free.filter((p) => !p.popular)].slice(0, limit) });
  }
  if (held.pick.length === 0) return null;
  return (
    <section aria-label={t("product.moreProducts")} className="dovon-more">
      <h2 className="dovon-more-title">{t("product.moreProducts")}</h2>
      <Rows goods={held.pick} />
    </section>
  );
}

/** Under a product's terms: up to three goods to take with it, those of other departments first. */
export function Pairs({ id }: { id: string }) {
  const { t } = useTranslations();
  const goods = useShelf();
  const own = goods.find((p) => p.id === id)?.categoryId ?? null;
  const free = goods.filter((p) => p.id !== id && p.price > 0 && !stockOf(p.quantity, p.preorder).soldOut);
  const apart = (p: CatalogProduct) => own !== null && p.categoryId !== own;
  const pick = [...free.filter(apart), ...free.filter((p) => !apart(p))].slice(0, 3);
  if (pick.length === 0) return null;
  return (
    <section aria-label={t("product.moreProducts")} className="dovon-more dovon-pairs">
      <h2>{t("product.moreProducts")}</h2>
      <Rows goods={pick} />
    </section>
  );
}

/** The shop's most ordered goods over the catalogue, of the open department. */
export function Popular({ category }: { category: string }) {
  const { t } = useTranslations();
  const goods = useShelf().filter((p) => p.popular && (!category || p.categoryId === category) && !stockOf(p.quantity, p.preorder).soldOut);
  if (goods.length === 0) return null;
  return (
    <section aria-label={t("product.badgePopular")} className="dovon-popular">
      <h2>{t("product.badgePopular")}</h2>
      <Rows goods={goods.slice(0, 3)} />
    </section>
  );
}

/** What the free delivery still wants; nothing where the shop has no such terms or they are met. */
export function Shortfall({ info, total }: { info: StoreInfo | null; total: number | null }) {
  const { t } = useTranslations();
  const { format } = usePrice();
  const f = info ? normalizeFulfillment(info) : null;
  if (!f?.deliveryEnabled || total === null) return null;
  const more = freeDeliveryShortfall(f, total);
  if (more <= 0) return null;
  return <p className="dovon-short">{t("cart.freeDeliveryHint").replace("{amount}", format(more))}</p>;
}

function Line({ line, leave }: { line: CartLine; leave: () => void }) {
  const { t } = useTranslations();
  const { format } = usePrice();
  const [product, setProduct] = useState<StoreProduct | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    void productDetail(line.id).then((p) => live && setProduct(p));
    return () => {
      live = false;
    };
  }, [line.id]);

  const size = product ? cartVariant(product, line) : null;
  const image = size?.image ?? product?.image ?? null;
  const price = size?.price ?? (product ? Math.round(toAmount(product.priceOut)) : line.price);
  const max = product ? stockOf(size ? size.quantity : product.quantity, product.preorder).max : line.qty;
  const words = choicesText(line.options ?? size?.options);
  const name = product?.name ?? "";
  const href = `/products/${line.id}`;
  const set = (qty: number) => setLineQty(line.id, qty, price, line.options);
  return (
    <li className="dovon-line-in">
      <Link href={href} onClick={leave} tabIndex={-1} aria-hidden className="dovon-line-photo">
        {image ? <img src={image} alt="" /> : <BoxIcon className="h-7 w-7" />}
      </Link>
      <div className="dovon-line-words">
        <Link href={href} onClick={leave} className={focus}>
          {product === null ? t("product.notFoundTitle") : name}
        </Link>
        {words && <span className="dovon-quiet">{words}</span>}
        {price !== undefined && product !== null && <span>{format(price, product?.quantityType)}</span>}
      </div>
      <div className="dovon-line-end">
        {price !== undefined && product !== null && <span>{format(price * line.qty)}</span>}
        <div role="group" aria-label={`${t("cart.quantity")}: ${name}`} className="dovon-qty">
          <button type="button" onClick={() => set(line.qty - 1)} aria-label={`${line.qty > 1 ? t("cart.decrease") : t("cart.remove")}: ${name}`} className={focus}>
            <MinusIcon className="h-4 w-4" strokeWidth={1.6} />
          </button>
          <span aria-live="polite">
            {line.qty}
            {isWeighed(product?.quantityType) ? ` ${t("common.unitKg")}` : ""}
          </span>
          <button type="button" disabled={!product || line.qty >= max} onClick={() => set(line.qty + 1)} aria-label={`${t("cart.increase")}: ${name}`} className={focus}>
            <PlusIcon className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </div>
      </div>
    </li>
  );
}

/** The cart in its panel: the lines, other goods, and at the foot the sum with the way to the order. */
export function CartPanel({ info, leave }: { info: StoreInfo | null; leave: () => void }) {
  const { t } = useTranslations();
  const { format } = usePrice();
  const lines = useCart();
  const { total } = summarizeCart(lines);
  if (lines.length === 0)
    return (
      <div className="dovon-cart-empty">
        <p>{t("cart.empty")}</p>
        <Link href="/catalog" onClick={leave} className={`dovon-btn ${focus}`}>
          {t("cart.continueShopping")}
        </Link>
      </div>
    );
  return (
    <>
      <div className="dovon-cart-scroll">
        <Shortfall info={info} total={total} />
        <ul className="dovon-cart-lines">
          {lines.map((l) => (
            <Line key={cartLineKey(l)} line={l} leave={leave} />
          ))}
        </ul>
        <MoreGoods />
      </div>
      <div className="dovon-cart-foot">
        {total !== null && (
          <p>
            <span>{t("cart.totalPrice")}</span>
            <span>{format(total)}</span>
          </p>
        )}
        <Link href="/cart" onClick={leave} className={`dovon-btn ${focus}`}>
          {t("cart.checkout")}
        </Link>
      </div>
    </>
  );
}

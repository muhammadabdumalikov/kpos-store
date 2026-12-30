"use client";
/* eslint-disable @next/next/no-img-element -- shop photos come from any host */

import Link from "@/app/components/ShopLink";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { isWeighed, usePrice } from "@/hooks/usePrice";
import { useTranslations } from "@/hooks/useTranslations";
import { setLineQty, useCartQty, useProductCartQty } from "@/lib/cart-store";
import { formatAmount, toAmount } from "@/lib/format";
import { toOldPrice } from "@/lib/product-badges";
import { optionGroups, type OptionChoice } from "@/lib/product-options";
import { canPick, initialPicks, pickValue, pickedVariant, priceVaries, toVariants, type Picked } from "@/lib/product-variants";
import { onOrderLabel, stockOf } from "@/lib/stock";
import type { StoreProduct } from "@/lib/store-api";
import { trackAddToCart } from "@/lib/tracking";
import { AddControl } from "../../AddControl";
import { ArrowRightIcon, CloseIcon } from "../../icons/ShopIcons";
import { productDetail } from "../motion";
import { focus } from "../parts";
import { dyesOf } from "./chinni-bits";

// "Quick view" of Chinni, after Gathergoods: the product over the page, with
// its choices, opened from a card. The same choices, stock and cart lines as on
// the product page (app/components/ProductView), which stays one press away.
// Paint: app/soha/chinni-shop.css.

export function ChinniQuick({ id, name, open, onClose }: { id: string; name: string; open: boolean; onClose: () => void }) {
  const { t } = useTranslations();
  const ref = useRef<HTMLDialogElement>(null);
  /** undefined while it is on its way, null when it did not come. */
  const [product, setProduct] = useState<StoreProduct | null | undefined>(undefined);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);
  useEffect(() => {
    if (!open || product) return;
    let live = true;
    void productDetail(id).then((p) => live && setProduct(p));
    return () => {
      live = false;
    };
  }, [open, product, id]);

  return (
    <dialog
      ref={ref}
      className="chinni-quick"
      aria-label={name}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {open && (
        <>
          <button type="button" onClick={onClose} aria-label={t("common.close")} className={`chinni-quick-x ${focus}`}>
            <CloseIcon className="h-5 w-5" strokeWidth={1.8} />
          </button>
          <div className="chinni-quick-in">
            {product ? (
              // Shut at once, not with the next render: the focus is back on the card before the cart opens and keeps it.
              <Product product={product} onClose={() => ref.current?.close()} />
            ) : (
              <div className="chinni-quick-wait" role="status">
                {product === undefined ? (
                  <span className="sr-only">{t("common.loading")}</span>
                ) : (
                  <Link href={`/products/${id}`} onClick={onClose} className={`chinni-quick-more ${focus}`}>
                    {t("home.quickMore")}
                  </Link>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </dialog>
  );
}

function Product({ product: p, onClose }: { product: StoreProduct; onClose: () => void }) {
  const { t } = useTranslations();
  const { parts, partsFrom } = usePrice();
  const router = useRouter();
  const groups = useMemo(() => optionGroups(p.options), [p.options]);
  const variants = useMemo(() => toVariants(p.variants), [p.variants]);
  const preorder = p.preorder === true;
  const [picked, setPicked] = useState<Picked>(() =>
    variants ? initialPicks(variants, groups, p.id, preorder) : Object.fromEntries(groups.filter((g) => g.values.length === 1).map((g) => [g.name, g.values[0]])),
  );
  /** The group asked for after a press on "add" without it. */
  const [asked, setAsked] = useState<string | null>(null);

  // With stock of its own, a choice is a product of its own: its price, stock, photo and cart line.
  const size = variants ? pickedVariant(variants, picked) : null;
  const missing = groups.find((g) => !picked[g.name])?.name ?? null;
  const choices: OptionChoice[] | undefined = groups.length > 0 ? groups.map((g) => ({ name: g.name, value: picked[g.name] ?? "" })) : undefined;
  const lineId = size?.id ?? p.id;
  const lineChoices = size ? undefined : choices;
  const qty = useCartQty(lineId, lineChoices);
  const ownQty = useProductCartQty(lineId);

  const { max, soldOut, lowStock, onOrder } = stockOf(size ? size.quantity : p.quantity, preorder);
  // Stock is per product: what its other lines hold is not left for this one.
  const lineMax = max - (ownQty - qty);
  const price = size?.price ?? toAmount(p.priceOut);
  const old = size ? size.oldPrice : toOldPrice(p.oldPrice, price);
  const was = !soldOut && price > 0 && old && old > price ? old : null;
  const { amount, suffix } = price <= 0 ? { amount: t("product.priceOnRequest"), suffix: "" } : priceVaries(p.variants) && !size ? partsFrom(price) : parts(price, p.quantityType);
  const unit = isWeighed(p.quantityType) ? t("common.unitKg") : null;

  const all = p.images?.length ? p.images : p.image ? [p.image] : [];
  const photos = size?.image ? [size.image, ...all.filter((u) => u !== size.image)] : all;

  const pick = (group: string, value: string) => {
    setPicked((prev) => (variants ? pickValue(variants, groups, prev, group, value, preorder) : { ...prev, [group]: value }));
    if (asked === group) setAsked(null);
  };
  const ready = () => {
    if (!missing) return true;
    setAsked(missing);
    return false;
  };

  return (
    <>
      <Photos key={size?.image ?? ""} photos={photos} name={p.name} />
      <div className="chinni-quick-words">
        <h2 className="chinni-h4">{p.name}</h2>
        <p className="chinni-quick-price" data-sale={was !== null || undefined}>
          {was && <s>{formatAmount(was)}</s>}
          <span>
            {amount} {suffix}
          </span>
        </p>
        {!soldOut && (
          <p className="chinni-quick-stock" data-low={lowStock || onOrder || undefined}>
            <i aria-hidden />
            {onOrder
              ? onOrderLabel(t("preorder.label"), p.leadTime)
              : lowStock
                ? t(unit ? "product.onlyLeftKg" : "product.onlyLeft").replace("{count}", String(max))
                : t("product.inStock")}
          </p>
        )}
        {groups.map((g) => {
          const dyes = dyesOf(g.values);
          return (
            <div key={g.name} role="group" aria-label={g.name} className="chinni-quick-choice" data-asked={asked === g.name || undefined}>
              <p>
                {g.name}
                {picked[g.name] && <span>: {picked[g.name]}</span>}
              </p>
              <div>
                {g.values.map((v, i) => (
                  <button
                    key={v}
                    type="button"
                    disabled={variants !== null && !canPick(variants, groups, picked, g.name, v, preorder)}
                    aria-pressed={picked[g.name] === v}
                    onClick={() => pick(g.name, v)}
                    className={focus}
                    {...(dyes ? { "data-dye": "", "aria-label": v, title: v, style: { "--dye": dyes[i] } as React.CSSProperties } : {})}
                  >
                    {dyes ? null : v}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
        <p role="alert" className="chinni-quick-asked">
          {asked && t("productOptions.missing").replace("{name}", asked)}
        </p>
        <div className="chinni-quick-buy">
          <AddControl
            id={lineId}
            name={p.name}
            price={price}
            max={lineMax}
            soldOut={soldOut}
            unit={unit}
            size="lg"
            tone="primary"
            box
            options={lineChoices}
            beforeAdd={() => {
              if (!ready()) return false;
              // The cart slides in with the new line (chinni-pages' bringsCart); this makes room for it.
              onClose();
              return true;
            }}
          />
          {!soldOut && price > 0 && (
            <div className="chinni-now">
              <button
                type="button"
                className={`chinni-go chinni-go--wide ${focus}`}
                onClick={(e) => {
                  if (!ready()) return;
                  if (qty === 0) {
                    if (lineMax < 1) return;
                    const box = e.currentTarget.closest(".chinni-quick-buy")?.querySelector<HTMLInputElement>('[data-part="quantity"] input');
                    const n = Math.min(lineMax, Math.max(1, Number.parseInt(box?.value ?? "1", 10) || 1));
                    setLineQty(lineId, n, price, lineChoices);
                    trackAddToCart({ id: lineId, name: p.name, price }, n);
                  }
                  onClose();
                  router.push("/cart");
                }}
              >
                <span className="chinni-roll" data-text={t("cart.checkout")}>
                  <span>{t("cart.checkout")}</span>
                </span>
              </button>
            </div>
          )}
        </div>
        <Link href={`/products/${p.id}`} onClick={onClose} className={`chinni-quick-more ${focus}`}>
          {t("home.quickMore")}
          <ArrowRightIcon className="h-5 w-5" strokeWidth={1.8} />
        </Link>
      </div>
    </>
  );
}

/** The photos side by side: a finger slides them, a mouse has arrows. */
function Photos({ photos, name }: { photos: string[]; name: string }) {
  const { t } = useTranslations();
  const track = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(0);
  const [failed, setFailed] = useState<string[]>([]);
  const shown = photos.filter((u) => !failed.includes(u));
  const go = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const to = (at + dir + shown.length) % shown.length;
    el.scrollTo({ left: to * el.clientWidth, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };
  return (
    <div className="chinni-quick-photos">
      <ul
        ref={track}
        className="no-scrollbar"
        tabIndex={-1}
        onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}
      >
        {shown.map((u, i) => (
          <li key={u}>
            <img
              src={u}
              alt={i === 0 ? name : `${name}, ${t("product.photoN").replace("{n}", String(i + 1))}`}
              loading={i === 0 ? undefined : "lazy"}
              decoding="async"
              onError={() => setFailed((f) => [...f, u])}
            />
          </li>
        ))}
        {shown.length === 0 && <li className="chinni-quick-none">{t("product.noPhoto")}</li>}
      </ul>
      {shown.length > 1 && (
        <>
          {([-1, 1] as const).map((dir) => (
            <button key={dir} type="button" data-dir={dir < 0 ? "prev" : "next"} aria-label={t(dir < 0 ? "home.outfitPrev" : "home.outfitNext")} onClick={() => go(dir)} className={`chinni-quick-arrow ${focus}`}>
              <ArrowRightIcon className="h-5 w-5" strokeWidth={1.6} />
            </button>
          ))}
          <p className="chinni-quick-dots" aria-hidden>
            {shown.map((u, i) => (
              <span key={u} data-on={i === at || undefined} />
            ))}
          </p>
        </>
      )}
    </div>
  );
}

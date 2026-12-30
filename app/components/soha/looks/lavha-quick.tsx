"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */

import Link from "@/app/components/ShopLink";
import { useEffect, useMemo, useState } from "react";
import { isWeighed, usePrice } from "@/hooks/usePrice";
import { useTranslations } from "@/hooks/useTranslations";
import { useCartQty, useProductCartQty } from "@/lib/cart-store";
import { formatAmount, toAmount } from "@/lib/format";
import { toOldPrice } from "@/lib/product-badges";
import { optionGroups, type OptionChoice } from "@/lib/product-options";
import { canPick, initialPicks, pickValue, pickedVariant, priceVaries, toVariants, type Picked } from "@/lib/product-variants";
import { onOrderLabel, stockOf } from "@/lib/stock";
import type { StoreProduct } from "@/lib/store-api";
import { AddControl } from "../../AddControl";
import type { CardModel } from "../../ProductCard";
import { productDetail } from "../motion";
import { focus } from "../parts";
import { LavhaDialog } from "./lavha-dialog";

// "Quick view": the product over the page, opened from a card on a wide
// screen. The same choices and the same cart line as on the product page
// (app/components/ProductView), which stays one tap away.

export function LavhaQuickView({ card, open, onClose }: { card: CardModel; open: boolean; onClose: () => void }) {
  const { t } = useTranslations();
  const [product, setProduct] = useState<StoreProduct | null | undefined>(undefined);
  useEffect(() => {
    if (!open || product) return;
    let live = true;
    void productDetail(card.id).then((p) => live && setProduct(p));
    return () => {
      live = false;
    };
  }, [open, product, card.id]);

  return (
    <LavhaDialog open={open} onClose={onClose} label={card.name} place="middle">
      {product ? (
        <Product product={product} />
      ) : (
        <div className="lv-quick-wait" role="status">
          {product === undefined ? (
            <span className="lv-loader" aria-label={t("common.loading")} />
          ) : (
            <Link href={`/products/${card.id}`} className={`lv-btn ${focus}`}>
              {t("home.viewProduct")}
            </Link>
          )}
        </div>
      )}
    </LavhaDialog>
  );
}

function Product({ product: p }: { product: StoreProduct }) {
  const { t } = useTranslations();
  const { parts, partsFrom } = usePrice();
  const groups = useMemo(() => optionGroups(p.options), [p.options]);
  const variants = useMemo(() => toVariants(p.variants), [p.variants]);
  const preorder = p.preorder === true;
  const [picked, setPicked] = useState<Picked>(() =>
    variants ? initialPicks(variants, groups, p.id, preorder) : Object.fromEntries(groups.filter((g) => g.values.length === 1).map((g) => [g.name, g.values[0]])),
  );
  const [asked, setAsked] = useState<string | null>(null);
  const [shown, setShown] = useState(0);

  const size = variants ? pickedVariant(variants, picked) : null;
  const missing = groups.find((g) => !picked[g.name])?.name ?? null;
  const choices: OptionChoice[] | undefined = groups.length ? groups.map((g) => ({ name: g.name, value: picked[g.name] ?? "" })) : undefined;
  const lineId = size?.id ?? p.id;
  const lineChoices = size ? undefined : choices;
  const qty = useCartQty(lineId, lineChoices);
  const ownQty = useProductCartQty(lineId);

  const { max, soldOut, lowStock, onOrder } = stockOf(size ? size.quantity : p.quantity, preorder);
  const price = size?.price ?? toAmount(p.priceOut);
  const old = size ? size.oldPrice : toOldPrice(p.oldPrice, price);
  const was = !soldOut && price > 0 && old && old > price ? old : null;
  const { amount, suffix } = price <= 0 ? { amount: t("product.priceOnRequest"), suffix: "" } : priceVaries(p.variants) && !size ? partsFrom(price) : parts(price, p.quantityType);
  const unit = isWeighed(p.quantityType) ? t("common.unitKg") : null;

  const all = p.images?.length ? p.images : p.image ? [p.image] : [];
  const photos = size?.image ? [size.image, ...all.filter((u) => u !== size.image)] : all;
  const photo = photos[Math.min(shown, photos.length - 1)];

  const pick = (group: string, value: string) => {
    setPicked((prev) => (variants ? pickValue(variants, groups, prev, group, value, preorder) : { ...prev, [group]: value }));
    setShown(0);
    if (asked === group) setAsked(null);
  };

  return (
    <div className="lv-quick">
      <div className="lv-quick-photos">
        {photos.length > 1 && (
          <div className="lv-thumbs" role="group" aria-label={t("product.gallery")}>
            {photos.map((u, i) => (
              <button key={u} type="button" aria-pressed={u === photo} aria-label={t("product.photoN").replace("{n}", String(i + 1))} onClick={() => setShown(i)} className={focus}>
                <img src={u} alt="" />
              </button>
            ))}
          </div>
        )}
        <div className="lv-quick-photo">{photo && <img key={photo} src={photo} alt={p.name} />}</div>
      </div>
      <div className="lv-quick-words">
        <h2>{p.name}</h2>
        <p className="lv-quick-price">
          {was && <s>{formatAmount(was)}</s>}
          <span>
            {amount} {suffix}
          </span>
          {was && <span className="lv-save">−{formatAmount(was - price)}</span>}
        </p>
        {p.description?.trim() && <p className="lv-quick-text">{p.description.trim()}</p>}
        {groups.map((g) => (
          <div key={g.name} role="group" aria-label={g.name} className="lv-choice">
            <p data-asked={asked === g.name || undefined}>{g.name}</p>
            <div>
              {g.values.map((v) => {
                const gone = variants !== null && !canPick(variants, groups, picked, g.name, v, preorder);
                return (
                  <button key={v} type="button" disabled={gone} aria-pressed={picked[g.name] === v} onClick={() => pick(g.name, v)} className={focus}>
                    {v}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        {!soldOut && (
          <p className="lv-stock" data-low={lowStock || onOrder || undefined}>
            <i aria-hidden />
            {onOrder
              ? onOrderLabel(t("preorder.label"), p.leadTime)
              : lowStock
                ? t(unit ? "product.onlyLeftKg" : "product.onlyLeft").replace("{count}", String(max))
                : t("product.inStock")}
          </p>
        )}
        <AddControl
          id={lineId}
          name={p.name}
          price={price}
          max={max - (ownQty - qty)}
          soldOut={soldOut}
          unit={unit}
          size="lg"
          tone="primary"
          options={lineChoices}
          beforeAdd={() => {
            if (!missing) return true;
            setAsked(missing);
            return false;
          }}
        />
        <p aria-live="polite" className="lv-asked">
          {asked && t("productOptions.missing").replace("{name}", asked)}
        </p>
        <Link href={`/products/${p.id}`} className={`lv-textlink ${focus}`}>
          {t("home.viewProduct")}
        </Link>
      </div>
    </div>
  );
}

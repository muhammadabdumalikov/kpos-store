"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */

import Link from "@/app/components/ShopLink";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import { usePrice } from "@/hooks/usePrice";
import { useCartQty } from "@/lib/cart-store";
import { formatAmount } from "@/lib/format";
import type { OptionChoice } from "@/lib/product-options";
import type { StoreProduct } from "@/lib/store-api";
import type { CardModel } from "../../ProductCard";
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from "../../icons/ShopIcons";
import { productDetail } from "../motion";
import { focus } from "../parts";
import { Step, useAdd } from "./shabnam-bits";
import { Choice, useChoice } from "./shabnam-choice";

// A product looked at without leaving the list: its photos, price, description
// and the two buttons. A native dialog, so the keyboard stays inside it and
// Escape closes it. A product with sizes is
// chosen here by the product page's rules (shabnam-choice.tsx).

/** How many, "add" and the black button that goes to the cart. */
function Buy({ words, held, ...line }: { id: string; name: string; price: number; max: number; words: string; options?: OptionChoice[]; held?: number; beforeAdd?: () => boolean }) {
  const { t } = useTranslations();
  // The product's other choices hold a part of its one stock.
  const mine = useCartQty(line.id, line.options);
  const { qty, left, add } = useAdd({ ...line, max: line.max - Math.max(0, (held ?? mine) - mine) });
  const [wanted, setWanted] = useState(1);
  const count = Math.min(wanted, Math.max(1, left));
  return (
    <>
      <div className="shabnam-view-buy">
        <Step count={count} left={left} onChange={setWanted} />
        <button type="button" disabled={left < 1} onClick={() => add(count) && setWanted(1)} className={`shabnam-btn shabnam-view-add ${focus}`}>
          {left < 1 ? t("product.maxReached") : `${t("product.addToCart")} - ${words}`}
        </button>
      </div>
      <Link
        href="/cart"
        onClick={(e) => {
          if (qty === 0 && !add(count)) e.preventDefault();
        }}
        className={`shabnam-btn shabnam-btn--ink ${focus}`}
      >
        {qty > 0 ? t("cartBar.open") : t("cart.checkout")}
      </Link>
      <p role="status" className="sr-only">
        {qty > 0 ? t("product.inCart").replace("{count}", String(qty)) : ""}
      </p>
    </>
  );
}

export function QuickView({ card, onClose }: { card: CardModel; onClose: () => void }) {
  const { t } = useTranslations();
  const ref = useRef<HTMLDialogElement>(null);
  const [full, setFull] = useState<StoreProduct | null>(null);
  const [failed, setFailed] = useState<string[]>([]);
  const { parts } = usePrice();
  const choice = useChoice(card.hasOptions ? full : null);
  const size = choice.size;
  // A size may sell at a price of its own; until one is picked the card's stands.
  const price = size ? { value: size.price, was: size.oldPrice && size.oldPrice > size.price ? size.oldPrice : null, ...parts(size.price, full?.quantityType) } : { value: card.price, was: card.was, amount: card.amount, suffix: card.suffix };
  const [seen, setWanted] = useState({ of: "", at: 0 });
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
    let here = true;
    // Without the details the card's own facts stand.
    void productDetail(card.id).then((p) => here && setFull(p));
    return () => {
      here = false;
    };
  }, [card.id]);
  const all = full?.images?.length ? full.images : card.image ? [card.image] : [];
  // A picked colour with a photo of its own shows that photo first.
  const photos = (size?.image ? [size.image, ...all.filter((src) => src !== size.image)] : all).filter((src) => !failed.includes(src));
  const shown = size?.image ?? "";
  const at = seen.of === shown ? Math.min(seen.at, Math.max(0, photos.length - 1)) : 0;
  const show = (n: number) => setWanted({ of: shown, at: n });
  const href = `/products/${card.id}`;
  return (
    <dialog ref={ref} aria-label={card.name} onClose={onClose} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()} className="shabnam-view">
      <div className="shabnam-view-box">
        <button type="button" aria-label={t("common.close")} onClick={() => ref.current?.close()} className={`shabnam-view-close ${focus}`}>
          <CloseIcon className="h-5 w-5" strokeWidth={1.4} />
        </button>
        <div className="shabnam-view-words">
          <h2>{card.name}</h2>
          <p className="shabnam-price" data-sale={price.was !== null || undefined}>
            <span>
              {price.amount} {price.suffix}
            </span>
            {price.was !== null && (
              <s>
                <span className="sr-only">{t("product.oldPrice")}: </span>
                {formatAmount(price.was)}
              </s>
            )}
          </p>
          {card.orderLabel && <p className="shabnam-order">{card.orderLabel}</p>}
          {full?.description && <p className="shabnam-view-text">{full.description}</p>}
          {card.soldOut ? (
            <p className="shabnam-order">{t("product.soldOut")}</p>
          ) : card.price > 0 && !card.hasOptions ? (
            <Buy id={card.id} name={card.name} price={card.price} max={card.max} words={`${card.amount} ${card.suffix}`} />
          ) : card.price > 0 && full && choice.groups.length > 0 ? (
            <>
              <Choice choice={choice} />
              <Buy id={choice.id} name={card.name} price={price.value} max={choice.max} held={choice.held} options={choice.options} beforeAdd={choice.ready} words={`${price.amount} ${price.suffix}`} />
            </>
          ) : null}
          <Link href={href} className={`shabnam-view-more ${focus}`}>
            {t("shabnam.fullDetails")}
            <ChevronRightIcon className="h-4 w-4" strokeWidth={1.6} />
          </Link>
        </div>
        <div className="shabnam-view-photos">
          <div className="shabnam-view-photo">
            {photos.length > 0 ? (
              <img key={photos[at]} src={photos[at]} alt={card.name} onError={() => setFailed((list) => [...list, photos[at]])} />
            ) : (
              <span>{t("product.noPhoto")}</span>
            )}
            {photos.length > 1 && (
              <>
                <button type="button" aria-label={t("home.outfitPrev")} disabled={at === 0} onClick={() => show(at - 1)} className={focus}>
                  <ChevronLeftIcon className="h-4 w-4" strokeWidth={1.6} />
                </button>
                <button type="button" aria-label={t("home.outfitNext")} disabled={at === photos.length - 1} onClick={() => show(at + 1)} className={focus}>
                  <ChevronRightIcon className="h-4 w-4" strokeWidth={1.6} />
                </button>
              </>
            )}
          </div>
          {photos.length > 1 && (
            <ul aria-label={t("product.gallery")}>
              {photos.slice(0, 5).map((src, i) => (
                <li key={src}>
                  <button type="button" aria-label={t("product.photoN").replace("{n}", String(i + 1))} aria-current={i === at || undefined} onClick={() => show(i)} className={focus}>
                    <img src={src} alt="" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </dialog>
  );
}

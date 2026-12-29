"use client";
/* eslint-disable @next/next/no-img-element -- shop photos come from whatever host the shop's storage uses */

import Link from "@/app/components/ShopLink";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { usePreviewTheme } from "@/context/StoreThemeContext";
import { useProductPicks } from "@/hooks/useProductPicks";
import { useTranslations } from "@/hooks/useTranslations";
import { formatAmount } from "@/lib/format";
import { toProductView, type ProductViewProduct } from "@/lib/product-view";
import { fetchStoreProduct } from "@/lib/store-api";
import { getStoreSlugClient } from "@/lib/store-slug";
import { sampleProduct } from "@/lib/theme-preview";
import { useStoreInfo } from "@/lib/use-store-info";
import { focus } from "../parts";
import { closeQuick, useQuick, type QuickAsk } from "./qator-ask";
import { QatorBuy, useOffer } from "./qator-buy";
import { QatorSheet } from "./qator-sheet";

/**
 * The product beside the page, after the "+" of its card: the card's own name,
 * price and photos at once, then its choices and the button once the product
 * has been fetched. A product that cannot be fetched leaves the way to its page.
 */
export function QatorQuick() {
  const { t } = useTranslations();
  const path = usePathname();
  const quick = useQuick();
  const preview = usePreviewTheme();
  const [got, setGot] = useState<{ id: string; product: ProductViewProduct | null } | null>(null);
  const id = quick?.card.id ?? null;
  const open = quick?.path === path;

  // Asked anew each time it opens: the stock may have changed since.
  useEffect(() => {
    if (!id || !open) return;
    let live = true;
    const sample = preview ? sampleProduct(preview, id) : null;
    const job = sample ? Promise.resolve(sample) : fetchStoreProduct(id, getStoreSlugClient());
    void job
      .then((p) => (p ? toProductView(p) : null))
      .catch(() => null)
      .then((product) => live && setGot({ id, product }));
    return () => {
      live = false;
    };
  }, [id, open, preview]);

  if (!quick) return null;
  const known = got?.id === id ? got : null;
  return (
    <QatorSheet from="right" open={open} onClose={closeQuick} label={t("product.quickView")}>
      {known?.product ? <Known key={id} card={quick.card} product={known.product} /> : <Asked card={quick.card} failed={known !== null} />}
    </QatorSheet>
  );
}

function Face({ card, flag, price, was, photos, children }: { card: QuickAsk; flag: string | null; price: string; was: string | null; photos: string[]; children: React.ReactNode }) {
  const { t } = useTranslations();
  return (
    <div className="qator-quick">
      <p className="qator-flag">{flag}</p>
      <div className="qator-quick-name">
        <h2 className="break-words">{card.name}</h2>
        <p>
          {price}
          {was && <s>{was}</s>}
        </p>
      </div>
      {photos.length > 0 && (
        <ul className="qator-quick-photos no-scrollbar">
          {photos.map((src, i) => (
            <li key={src}>
              <img src={src} alt={i === 0 ? card.name : ""} decoding="async" draggable={false} />
            </li>
          ))}
        </ul>
      )}
      {children}
      <Link href={`/products/${card.id}`} onClick={closeQuick} className={`qator-button qator-button--line ${focus}`}>
        {t("product.details")}
      </Link>
    </div>
  );
}

function Asked({ card, failed }: { card: QuickAsk; failed: boolean }) {
  const { t } = useTranslations();
  return (
    <Face card={card} flag={null} price={`${card.amount} ${card.suffix}`.trim()} was={card.was ? formatAmount(card.was) : null} photos={card.photos}>
      {!failed && (
        <p role="status" className="qator-quick-wait">
          <span className="sr-only">{t("common.loading")}</span>
        </p>
      )}
    </Face>
  );
}

function Known({ card, product }: { card: QuickAsk; product: ProductViewProduct }) {
  const info = useStoreInfo();
  const picks = useProductPicks(product);
  const offer = useOffer(product, picks);
  const all = product.images?.length ? product.images : card.photos;
  const own = picks.size?.image;
  return (
    <Face card={card} flag={offer.flag} price={offer.price} was={offer.was} photos={own ? [own, ...all.filter((u) => u !== own)] : all}>
      {offer.stock && <p className="qator-stock">{offer.stock}</p>}
      <QatorBuy product={product} info={info} picks={picks} />
    </Face>
  );
}

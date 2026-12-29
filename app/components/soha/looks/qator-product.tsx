"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Link from "@/app/components/ShopLink";
import { useTelegram } from "@/context/TelegramContext";
import { useCategoryNames } from "@/hooks/useCategoryNames";
import { useProductPicks } from "@/hooks/useProductPicks";
import { useTranslations } from "@/hooks/useTranslations";
import { sellerChatHref } from "@/lib/store-contacts";
import { trackViewItem } from "@/lib/tracking";
import { BackButton, useBackFallback } from "../../BackButton";
import { PlatformCredit } from "../../PlatformCredit";
import { ProductCard } from "../../ProductCard";
import type { ProductViewProps } from "../../ProductView";
import { useDeliveryLine, useFulfilmentLines } from "../../shop-facts";
import { BoxIcon, ChevronRightIcon } from "../../icons/ShopIcons";
import { Filled } from "../Filled";
import { categoryHref, focus } from "../parts";
import { QatorAdd, QatorBuy, useOffer } from "./qator-buy";
import { perRow, photoRows } from "./qator-rows";
import { QatorSheet } from "./qator-sheet";

// Qator's product page, and Juft's in its own paint (lib/soha-looks `wall`): all the photos as a wall, the
// name, the choices and the button in a column that stays beside it. On a
// phone one tall photo to swipe, and the button with the price on it always
// under the thumb. A photo opens over the whole screen.

export function QatorProduct({ product, category: given, categoryId, related, info }: ProductViewProps) {
  const { t } = useTranslations();
  const { isTelegram } = useTelegram();
  const [category = null] = useCategoryNames(useMemo(() => (given ? [given] : []), [given]));
  const picks = useProductPicks(product);
  const offer = useOffer(product, picks);
  const delivery = useDeliveryLine(info);
  const handover = useFulfilmentLines(info);
  const chat = sellerChatHref(info);
  const back = categoryId ? categoryHref(categoryId) : "/catalog";
  useBackFallback(back);

  // Ad trackers (REKLAMA-KUZATUV.md §2): this product was viewed.
  useEffect(() => { trackViewItem({ id: product.id, name: product.name, price: product.price }); }, [product.id, product.name, product.price]);

  const all = product.images?.length ? product.images : product.image ? [product.image] : [];
  // A picked colour with a photo of its own shows that photo first.
  const own = picks.size?.image;
  const photos = own ? [own, ...all.filter((u) => u !== own)] : all;
  const description = product.description?.trim() || null;

  return (
    <>
      <div className="qator-item">
        <div className="qator-item-photos">
          <Photos key={photos.join("|")} photos={photos} name={product.name} soldOut={picks.soldOut} />
          {!isTelegram && <BackButton fallback={back} variant="float" className="qator-back" />}
        </div>

        <div className="qator-item-words">
          {offer.flag && <p className="qator-flag">{offer.flag}</p>}
          <h1 className="break-words">{product.name}</h1>
          <p className="qator-item-price">
            {offer.price}
            {offer.was && (
              <s>
                <span className="sr-only">{t("product.oldPrice")}: </span>
                {offer.was}
              </s>
            )}
          </p>
          {offer.stock && <p className="qator-stock">{offer.stock}</p>}
          <QatorBuy product={product} info={info} picks={picks} phoneBar />
          {delivery && <p className="qator-band">{delivery}</p>}
          {description && (
            <Fold title={t("productOptions.description")} open>
              <p className="whitespace-pre-line break-words">{description}</p>
            </Fold>
          )}
          {handover.length > 0 && (
            <Fold title={t("home.fulfilmentAria")}>
              <ul>
                {handover.map((l) => (
                  <li key={l.key} className="break-words">
                    {l.label}
                    {l.detail && `: ${l.detail}`}
                  </li>
                ))}
              </ul>
            </Fold>
          )}
          {/* With no price the main button already asks the seller. */}
          {chat && !offer.priceless && (
            <a href={chat} target="_blank" rel="noopener noreferrer" className={`qator-fold-row ${focus}`}>
              {t("product.askSeller")}
              <ChevronRightIcon className="h-4 w-4" strokeWidth={1.4} />
            </a>
          )}
        </div>

        {/* A phone's one action, always in reach. */}
        <div className="qator-bar-buy">
          <QatorAdd product={product} info={info} picks={picks} aside={offer.price} />
        </div>
      </div>

      {related && related.products.length > 0 && (
        <section aria-labelledby="related-title" className="qator-part">
          <div className="qator-head">
            <h2 id="related-title" className="font-head">
              {related.kind === "category" ? t("product.sameCategory") : t("product.moreProducts")}
            </h2>
            <Link href={related.kind === "category" ? back : "/catalog"} aria-label={related.kind === "category" && category ? `${t("home.seeAll")}: ${category.name}` : t("home.allProducts")} className={focus}>
              <span className="qator-line">{t("home.seeAll")}</span>
              <ChevronRightIcon className="h-4 w-4" strokeWidth={1.4} />
            </Link>
          </div>
          <ul className="qator-five no-scrollbar" data-n={Math.min(related.products.length, 5)}>
            {related.products.map((p) => (
              <li key={p.id}>
                <ProductCard {...p} variant="row" />
              </li>
            ))}
          </ul>
        </section>
      )}
      <PlatformCredit store={info} phone />
    </>
  );
}

function Fold({ title, open: first = false, children }: { title: string; open?: boolean; children: ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(first);
  return (
    <section className="qator-fold" data-open={open || undefined}>
      <h2>
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls={id} className={`qator-fold-row ${focus}`}>
          {title}
          <i aria-hidden className="qator-cross" />
        </button>
      </h2>
      <div id={id} inert={!open} className="qator-fold-body">
        <div>{children}</div>
      </div>
    </section>
  );
}

function Photos({ photos, name, soldOut }: { photos: string[]; name: string; soldOut: boolean }) {
  const { t } = useTranslations();
  const [at, setAt] = useState(0);
  const [zoomed, setZoomed] = useState<number | null>(null);
  // Most clothes are shot 3:4; the first photo says its own shape once it is here.
  const [ratio, setRatio] = useState(0.75);
  const shape = useCallback((r: number) => setRatio(r), []);
  const across = perRow(photoRows(photos.length));
  if (photos.length === 0) {
    return (
      <div className="qator-photos" data-n={0}>
        <span className="qator-none">
          <BoxIcon className="h-16 w-16" strokeWidth={0.8} />
          <span className="sr-only">{t("product.noPhoto")}</span>
        </span>
      </div>
    );
  }
  return (
    <>
      <ul
        aria-label={t("product.gallery")}
        className="qator-photos no-scrollbar"
        data-n={photos.length}
        data-sold={soldOut || undefined}
        // A square or wide one stands whole on a phone, an upright one may lose a fifth.
        style={{ "--ratio": ratio > 0.95 ? ratio * 1.25 : ratio } as CSSProperties}
        onScroll={(e) => {
          const el = e.currentTarget;
          if (el.clientWidth > 0) setAt(Math.round(el.scrollLeft / el.clientWidth));
        }}
      >
        {photos.map((src, i) => (
          <li key={src} style={{ "--span": 12 / across[i] } as CSSProperties} data-first={i < 2 || undefined}>
            <button type="button" onClick={() => setZoomed(i)} aria-label={`${t("product.photoOpen")}: ${t("product.photoN").replace("{n}", String(i + 1))}`} className={focus}>
              <Filled src={src} alt={i === 0 ? name : ""} lazy={i > 1} onShape={i === 0 ? shape : undefined} />
            </button>
          </li>
        ))}
      </ul>
      {photos.length > 1 && (
        <span aria-hidden className="qator-dots qator-photos-dots">
          {photos.map((src, i) => (
            <i key={src} data-on={i === at || undefined} />
          ))}
        </span>
      )}
      <Zoom photos={photos} at={zoomed} onClose={() => setZoomed(null)} />
    </>
  );
}

/** The photos over the whole screen, whole; the arrows, the keys or a finger move them. */
function Zoom({ photos, at, onClose }: { photos: string[]; at: number | null; onClose: () => void }) {
  const { t } = useTranslations();
  const row = useRef<HTMLUListElement>(null);
  const [now, setNow] = useState(0);
  const open = at !== null;
  const last = photos.length - 1;
  const go = (i: number, smooth: boolean) => {
    const el = row.current;
    if (!el) return;
    const still = !smooth || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: Math.max(0, Math.min(last, i)) * el.clientWidth, behavior: still ? "instant" : "smooth" });
  };
  useEffect(() => {
    if (at === null) return;
    // After the dialog, whose width the row takes, has opened.
    const frame = requestAnimationFrame(() => {
      const el = row.current;
      el?.scrollTo({ left: at * el.clientWidth, behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [at]);
  return (
    <QatorSheet from="all" open={open} onClose={onClose} label={t("product.gallery")}>
      <div
        className="qator-zoom"
        onKeyDown={(e) => {
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
          e.preventDefault();
          go(now + (e.key === "ArrowRight" ? 1 : -1), true);
        }}
      >
        <ul
          ref={row}
          tabIndex={0}
          aria-label={t("product.gallery")}
          className="no-scrollbar"
          onScroll={(e) => {
            const el = e.currentTarget;
            if (el.clientWidth > 0) setNow(Math.round(el.scrollLeft / el.clientWidth));
          }}
        >
          {photos.map((src, i) => (
            <li key={src} onClick={(e) => e.target === e.currentTarget && onClose()}>
              
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {open && <img src={src} alt={t("product.photoN").replace("{n}", String(i + 1))} draggable={false} />}
            </li>
          ))}
        </ul>
        {photos.length > 1 && (
          <>
            <button type="button" data-to="prev" disabled={now === 0} onClick={() => go(now - 1, true)} aria-label={t("product.photoPrev")} className={`qator-arrow ${focus}`}>
              <ChevronRightIcon className="h-6 w-6" strokeWidth={1.1} />
            </button>
            <button type="button" data-to="next" disabled={now === last} onClick={() => go(now + 1, true)} aria-label={t("product.photoNext")} className={`qator-arrow ${focus}`}>
              <ChevronRightIcon className="h-6 w-6" strokeWidth={1.1} />
            </button>
            <span aria-hidden className="qator-dots">
              {photos.map((src, i) => (
                <i key={src} data-on={i === now || undefined} />
              ))}
            </span>
          </>
        )}
      </div>
    </QatorSheet>
  );
}

"use client";

import Link from "@/app/components/ShopLink";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useTranslations } from "@/hooks/useTranslations";
import type { CatalogProduct } from "@/lib/catalog-pages";
import { freeDeliveryShortfall } from "@/lib/fulfillment";
import { stockOf } from "@/lib/stock";
import type { StoreInfo, StoreProduct } from "@/lib/store-api";
import { usePrice } from "@/hooks/usePrice";
import { ProductCard } from "../../ProductCard";
import type { ProductViewProduct } from "../../ProductView";
import { ChevronDownIcon } from "../../icons/ShopIcons";
import type { CheckoutFulfillment } from "../../checkout/useCheckoutFulfillment";
import { useFulfilmentLines } from "../../shop-facts";
import { ShopVideo } from "../ShopVideo";
import { productDetail } from "../motion";
import { categoryHref, focus, useShopFace } from "../parts";
import { Feature, pill, Running, sampleAt, Track, usePlaces, useRise } from "./dovon-blocks";
import { MoreGoods } from "./dovon-cart";
import { Figures, OwnFolds, PayWays, SharedFolds, sharedFolds, Shelves, StoryCards, StoryHalves, Together } from "./dovon-product";
import { Reviews } from "./dovon-sections";
import { useCategories } from "./javon-chrome";

// Dovon's pieces inside the shared pages: the way back over a product, the
// catalogue's tools, and other goods under the cart. Paint: app/soha/dovon.css.

export function DovonCrumbs({ category, name }: { category: { id: string; name: string } | null; name: string }) {
  const { t } = useTranslations();
  return (
    <nav aria-label={t("nav.catalog")} className="dovon-trail">
      <Link href="/" className={focus}>
        {t("nav.home")}
      </Link>
      <span aria-hidden>/</span>
      <Link href={category ? categoryHref(category.id) : "/catalog"} className={focus}>
        {category?.name ?? t("nav.catalog")}
      </Link>
      <span aria-hidden>/</span>
      <span aria-current="page">{name}</span>
    </nav>
  );
}

/** The product in the shop's words, then a row to open for each way an order is handed over. */
export function DovonDetails({ description, info, product }: { description: string | null; info: StoreInfo | null; product: ProductViewProduct }) {
  const { t } = useTranslations();
  const ways = useFulfilmentLines(info);
  const id = decodeURIComponent(usePathname().split("/").pop() ?? "");
  const folds = ways.length + (product.page?.folds.length ?? 0) + sharedFolds(info).items.length > 0;
  return (
    <>
      {description && (
        <section aria-label={t("productOptions.description")} className="dovon-about">
          <p>{description}</p>
        </section>
      )}
      {folds && (
        <div className="dovon-folds">
          <OwnFolds product={product} />
          {ways.map((w) =>
            w.detail ? (
              <details key={w.key}>
                <summary className={focus}>
                  {w.label}
                  <ChevronDownIcon className="h-5 w-5" />
                </summary>
                <p>{w.detail}</p>
              </details>
            ) : (
              <p key={w.key} className="dovon-fold-flat">
                {w.label}
              </p>
            )
          )}
          <SharedFolds info={info} />
        </div>
      )}
      <PayWays info={info} />
      <Together product={product} id={id} />
    </>
  );
}

// ── Pictures among the goods ───────────────────────────────────────────────

/** A listed product in full: undefined while it is on its way, null when it did not come. */
function useDetail(id: string | undefined): StoreProduct | null | undefined {
  const [held, setHeld] = useState<{ id: string; product: StoreProduct | null } | null>(null);
  useEffect(() => {
    if (!id) return;
    let live = true;
    void productDetail(id).then((product) => live && setHeld({ id, product }));
    return () => {
      live = false;
    };
  }, [id]);
  return held && held.id === id ? held.product : undefined;
}

/** Goods to show large: in stock and with a photo, the popular ones first. */
function pictured(products: CatalogProduct[]): CatalogProduct[] {
  const l = products.filter((p) => p.image && !stockOf(p.quantity, p.preorder).soldOut);
  return [...l.filter((p) => p.popular), ...l.filter((p) => !p.popular)];
}

/** The last photo of a gallery: shops put the goods on a plain ground first and in use after. Null with one photo. */
const inUse = (p: StoreProduct | null | undefined) => (p?.images && p.images.length > 1 ? p.images[p.images.length - 1] : null);

/** Two cells wide: a product in use from edge to edge, its name on it; its only photo whole where there is no other. */
function Wide({ product: p, place, photo }: { product: CatalogProduct; place: "a" | "b"; photo: string | null }) {
  const more = useDetail(p.id);
  const second = photo ?? inUse(more);
  return (
    <Link href={`/products/${p.id}`} className={`dovon-scene dovon-scene--${place} ${focus}`} data-whole={(more !== undefined && !second) || undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */}
      {more !== undefined && <img src={second ?? p.image} alt="" decoding="async" />}
      <span className="line-clamp-2 break-words">{p.name}</span>
    </Link>
  );
}

/** Wide pictures among the cards: one in the first row and, in a longer list, one in the third. */
export function DovonCatalogTile({ products }: { category: string; products: CatalogProduct[] }) {
  const [a, b] = pictured(products);
  const places = usePlaces(products);
  return (
    <>
      {a && <Wide product={a} place="a" photo={sampleAt(places, "wide-1")} />}
      {b && products.length >= 12 && <Wide product={b} place="b" photo={sampleAt(places, "wide-2")} />}
    </>
  );
}

/** Under the list: one product on a panel, and another in use beside the shop's words. */
export function DovonCatalogFoot({ category, products }: { category: string; products: CatalogProduct[] }) {
  const { t } = useTranslations();
  const { format } = usePrice();
  const rise = useRise();
  const goods = pictured(products);
  const [first, second] = products.length >= 7 ? [goods[2] ?? goods[0], goods[3]] : [undefined, undefined];
  const more = useDetail(second?.id);
  const names = useCategories();
  const places = usePlaces(products);
  if (!first) return null;
  return (
    <div ref={rise} className="dovon-foot">
      <Feature product={first} category={names.find((c) => c.id === (first.categoryId ?? category)) ?? null} photo={sampleAt(places, "feature-list")} />
      {second && (
        <section aria-labelledby="catalog-story" data-rise="" className="dovon-story">
          <Link href={`/products/${second.id}`} tabIndex={-1} aria-hidden className="dovon-story-photo">
            {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
            {more !== undefined && <img src={sampleAt(places, "story") ?? inUse(more) ?? second.image} alt="" decoding="async" />}
          </Link>
          <div>
            <h2 id="catalog-story" className="dovon-title line-clamp-3 break-words">
              {second.name}
            </h2>
            {more?.description && <p className="line-clamp-6">{more.description}</p>}
            {second.price > 0 && <p>{format(second.price, second.quantityType)}</p>}
            <Link href={`/products/${second.id}`} className={pill}>
              {t("home.viewProduct")}
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}

/**
 * Under a product: its figures, the departments running by, its stories or,
 * without any, its further photos, three beside each other; one photo across
 * the page with the shop's line on it; the other sizes and the extras.
 * A product with few photos shows only what they are enough for.
 */
export function DovonProductAfter({ product, info }: { product: ProductViewProduct; info: StoreInfo | null }) {
  const rise = useRise();
  const { tagline } = useShopFace(info);
  const names = useCategories().map((c) => c.name);
  const rest = (product.images ?? []).slice(1);
  const clip = product.more?.videos[0];
  const band = clip?.picture ?? sampleAt(info, "band") ?? (rest.length >= 4 ? rest[rest.length - 1] : null);
  const own = rest.length >= 3 ? rest.slice(rest.length >= 4 ? -4 : -3, rest.length >= 4 ? -1 : undefined) : [];
  const samples = ["after-1", "after-2", "after-3"].map((k) => sampleAt(info, k)).filter((s) => s !== null);
  const tales = (product.page?.stories.length ?? 0) > 0;
  const three = tales ? [] : samples.length === 3 ? samples : own;
  return (
    <div ref={rise} className="dovon-after">
      <Figures product={product} />
      <Reviews info={info} about={[product.id, ...(product.variants ?? []).map((v) => v.id)]} />
      {names.length > 1 && <Running names={names} star="✦" />}
      <StoryCards product={product} />
      {/* eslint-disable @next/next/no-img-element -- as above */}
      {three.length > 0 && (
        <div aria-hidden data-rise="" className="dovon-three">
          <Track>
            {three.map((src) => (
              <li key={src}>
                <img src={src} alt="" loading="lazy" decoding="async" />
              </li>
            ))}
          </Track>
        </div>
      )}
      {(band || clip?.video) && (
        <div data-rise="" className="dovon-band">
          {band && <img src={band} alt="" loading="lazy" decoding="async" />}
          <ShopVideo src={clip?.video} toggleClassName="bottom-5 right-5" />
          {tagline && <p>{tagline}</p>}
        </div>
      )}
      {/* eslint-enable @next/next/no-img-element */}
      <StoryHalves product={product} />
      <Shelves product={product} />
    </div>
  );
}

/** More of the same shelf, in a row to swipe. */
export function DovonRelated({ title, href, products }: { title: string; href: string; products: CatalogProduct[] }) {
  const { t } = useTranslations();
  return (
    <section aria-labelledby="dovon-related-title" className="dovon-related">
      <h2 id="dovon-related-title" className="dovon-title">
        {title}
      </h2>
      <Link href={href} aria-label={`${t("home.seeAll")}: ${title}`} className={`dovon-link ${focus}`}>
        {t("home.seeAll")}
      </Link>
      <Track>
        {products.map((p) => (
          <li key={p.id}>
            <ProductCard {...p} />
          </li>
        ))}
      </Track>
    </section>
  );
}

export function DovonCartTop() {
  const { t } = useTranslations();
  return (
    <div className="dovon-cart-top">
      <h1>{t("cart.title")}</h1>
      <Link href="/catalog" className={focus}>
        {t("cart.continueShopping")}
      </Link>
    </div>
  );
}

/** What the free delivery still wants, over the sum. */
export function DovonCartNote({ subtotal, model }: { subtotal: number; model: CheckoutFulfillment }) {
  const { t } = useTranslations();
  const { format } = usePrice();
  const f = model.fulfillment;
  const more = f?.deliveryEnabled ? freeDeliveryShortfall(f, subtotal) : 0;
  if (more <= 0) return null;
  return <p className="dovon-short">{t("cart.freeDeliveryHint").replace("{amount}", format(more))}</p>;
}

export function DovonCartAfter() {
  return <MoreGoods />;
}

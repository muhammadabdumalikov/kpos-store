// What a page says about itself outside the shop: the tab, search results and
// link previews. Shared by our own pages and by a shop's own UI (lib/own-ui),
// so a link to a product looks the same in Telegram whichever of them opens.

import uz from "../i18n/messages/uz.json";
import { formatPrice, toAmount } from "./format";
import type { StoreInfo, StoreProduct } from "./store-api";

export const FALLBACK_TITLE = "KPOS — Do‘kon";
export const FALLBACK_DESCRIPTION = "Mahsulotlar va xizmatlar";

/** The shop's name, its line or a plain one in its place, and its picture. */
export function shopWords(info: StoreInfo): { name: string; description: string; image: string | null } {
  const name = info.name?.trim() || FALLBACK_TITLE;
  const description =
    info.tagline?.trim() ||
    (info.mode === "menu"
      ? `${name} — menyu: taomlar, narxlar va kaloriya.`
      : `${name} — onlayn do‘kon: mahsulotlar, narxlar va buyurtma.`);
  return { name, description, image: info.cover || info.logo || null };
}

/** A product's share title, line under it, photo and its one address. */
export function productWords(product: StoreProduct, shop: string | null) {
  // Server-side there is no shopper locale yet; the shop's default language.
  // No price (kept in the shop's DMs): the card's own words instead of "0".
  const amount = toAmount(product.priceOut);
  const price =
    amount > 0
      ? formatPrice(amount, uz.common.currency, product.quantityType === "kg" ? uz.common.unitKg : null)
      : uz.product.priceOnRequest;
  // Search results show about 155 characters: the price first, then the
  // shop's own words about the product when it has any.
  const about = product.description?.replace(/\s+/g, " ").trim();
  return {
    shareTitle: shop ? `${product.name} · ${shop}` : product.name,
    description: about ? clip(`${price}. ${about}`, 155) : price,
    image: product.image || null,
    // Every size's link opens this one page: its first size's address stands
    // for the product, as in the shop's own lists.
    canonical: `/products/${encodeURIComponent(product.variants?.[0]?.id ?? product.id)}`,
  };
}

/** Cut to `max` characters on a word boundary, with an ellipsis. */
function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s.,;:–-]+$/, "")}…`;
}

/**
 * schema.org Product for search engines: name, photos, price in so'm and
 * whether it can be bought now, sold out or taken to order. Only what the
 * shop really has — no ratings or reviews.
 */
export function productJsonLd(product: StoreProduct, origin: string | null, shop: string | null, category: string | null) {
  const url = origin ? `${origin}/products/${encodeURIComponent(product.id)}` : undefined;
  const images = (product.images?.length ? product.images : product.image ? [product.image] : []).slice(0, 8);
  const availability = product.quantity >= 1
    ? "https://schema.org/InStock"
    : product.preorder
      ? "https://schema.org/PreOrder"
      : "https://schema.org/OutOfStock";
  // No price: an offer without one is invalid, so the product goes without it.
  const amount = toAmount(product.priceOut);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.id,
    ...(images.length ? { image: images } : {}),
    ...(product.description?.trim() ? { description: product.description.trim().slice(0, 1000) } : {}),
    ...(category ? { category } : {}),
    ...(amount > 0
      ? {
          offers: {
            "@type": "Offer",
            price: String(amount),
            priceCurrency: "UZS",
            availability,
            itemCondition: "https://schema.org/NewCondition",
            ...(url ? { url } : {}),
            ...(shop ? { seller: { "@type": "Organization", name: shop } } : {}),
          },
        }
      : {}),
  };
}

/**
 * A string made safe to sit inside `<script type="application/ld+json">`:
 * JSON.stringify leaves `<`, which could close the script tag early.
 */
export function jsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

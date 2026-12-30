// The sample shop of a theme: what its owner sees in the dashboard's preview
// where their own shop is still empty. The lists are in lib/theme-samples/<theme>;
// every picture in them is our own (public/theme-media) and written by its address.
//
// For a preview only, never for shoppers: the goods are nobody's, and a shop's
// own cover, banner, category or product always stands before a sample. Nothing
// here is saved anywhere. Ask for it with `getThemePreview()` on the server,
// and in the browser through `import()`: a shopper never downloads the lists.

import type { StoreBanner, StoreCategory, StoreInfo, StoreProduct } from "./store-api";
import { SAMPLES } from "./theme-samples/all";
import { sampleProducts } from "./theme-preview";

export type ThemeSample = {
  cover?: string;
  coverPhone?: string;
  /** `banner` and `about`: the head of the category's own page. */
  categories?: { name: string; photo?: string; banner?: string; about?: string }[];
  products?: SampleItem[];
  banners?: { photo: string; photoPhone?: string; title?: string; text?: string; button?: string }[];
  /** Pictures of single places in the look, by a name the look knows (lib/sample-place). */
  places?: Record<string, string>;
  /** Sample content of the look's sections (lib/theme-sections), in the shop's own shape:
   *  a product is "sample-N", a category "sample-cN" (N from 1). */
  sections?: Record<string, object>;
};

export type SampleItem = {
  name: string;
  price: number;
  /** Its category: the place in `categories`, from 0. */
  in: number;
  photos: string[];
  old?: number;
  isNew?: boolean;
  popular?: boolean;
  brand?: string;
  tags?: string[];
  /** Sold out. */
  out?: boolean;
  sizes?: string[];
  colours?: string[];
  /** One photo per colour, in the same order: each colour is then a product of its own (`variants`). */
  colourPhotos?: string[];
  /** Any other choice ("Teri turi"). */
  options?: { name: string; values: string[] }[];
  about?: string;
  /** Its page content (lib/product-page). */
  page?: Record<string, unknown>;
};

export const isSampleId = (id: string) => id.startsWith("sample-");
const categoryId = (i: number) => `sample-c${i + 1}`;

/** The theme's sample goods; a theme without its own shows lib/theme-preview's plain cards. */
export function goodsOf(theme: string): StoreProduct[] {
  const own = SAMPLES[theme]?.products;
  if (!own?.length) return sampleProducts(theme);
  return own.map((p, i) => ({
    id: `sample-${i + 1}`,
    name: p.name,
    priceOut: String(p.price),
    image: p.photos[0] ?? null,
    images: p.photos,
    categoryId: categoryId(p.in),
    quantity: p.out ? 0 : 5,
    quantityType: null,
    options: [
      ...(p.colours ? [{ name: "Rang", values: p.colours }] : []),
      ...(p.sizes ? [{ name: "Oʻlcham", values: p.sizes }] : []),
      ...(p.options ?? []),
    ],
    ...(p.colourPhotos && p.colours
      ? {
          variants: p.colours.map((value, k) => ({
            id: k === 0 ? `sample-${i + 1}` : `sample-${i + 1}-${k + 1}`,
            options: [{ name: "Rang", value }],
            priceOut: String(p.price),
            oldPrice: p.old ? String(p.old) : null,
            quantity: p.out ? 0 : 5,
            image: p.colourPhotos?.[k] ?? null,
          })),
        }
      : {}),
    description: p.about ?? null,
    oldPrice: p.old ? String(p.old) : null,
    isNew: p.isNew === true,
    popular: p.popular === true,
    brand: p.brand ?? null,
    tags: p.tags ?? null,
    page: p.page,
  }));
}

const APOSTROPHES = /['ʻʼ‘’`´]/g;
const plain = (text: string) => text.replace(APOSTROPHES, "").toLowerCase();

/**
 * The sample goods a search finds, by the backend's own rule for a real shop
 * (kpos-backend common/name-like): the name holds the term, whatever the case
 * and however either of them writes the apostrophe.
 */
export function searchGoods(theme: string, query: string): StoreProduct[] {
  const term = query.trim();
  const bare = plain(term);
  return goodsOf(theme).filter((p) => (bare ? plain(p.name).includes(bare) : p.name.includes(term)));
}

export function goodOf(theme: string, id: string): StoreProduct | null {
  if (!isSampleId(id)) return null;
  const found = goodsOf(theme).find((p) => p.id === id || p.variants?.some((x) => x.id === id));
  // A colour opens its product with that colour picked, as the backend's answer does.
  return found ? { ...found, id } : null;
}

export function categoriesOf(theme: string): StoreCategory[] {
  return (SAMPLES[theme]?.categories ?? []).map((c, i) => ({ id: categoryId(i), name: c.name, image: c.photo ?? null, banner: c.banner ?? null, description: c.about ?? null }));
}

export function bannersOf(theme: string): StoreBanner[] {
  return (SAMPLES[theme]?.banners ?? []).map((b, i) => ({
    id: `sample-b${i + 1}`,
    image: b.photo,
    imagePhone: b.photoPhone ?? null,
    title: b.title ?? null,
    subtitle: b.text ?? null,
    buttonLabel: b.button ?? null,
    link: { type: "category", value: categoryId(i) },
  }));
}

/**
 * The shop as the preview draws it, with `sections` the owner's own for this
 * theme (getStoreSections; null = not known): the theme's cover where it has
 * neither a cover nor a banner, and the pictures of the look's own places.
 * `empty`: the shop has nothing on sale, so the whole page is the sample.
 */
export function dressInfo(info: StoreInfo, theme: string, empty: boolean, hasBanners = false, sections: Record<string, object> | null = null): StoreInfo {
  // What is saved for the shop's current theme is not for another one.
  const own = sections ?? (info.theme === theme ? info.sections : null);
  const s = SAMPLES[theme];
  if (!s) return { ...info, sections: own };
  return {
    ...info,
    sections: own,
    ...(s.cover && !info.cover && !hasBanners ? { cover: s.cover, coverPhone: s.coverPhone ?? null } : {}),
    samples: { empty, places: s.places ?? {}, sections: s.sections ?? {} },
  };
}

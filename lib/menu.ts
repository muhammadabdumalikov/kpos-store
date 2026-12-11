import { toAmount } from "./format";
import { getStoreProducts, type StoreCategory, type StoreInfo, type StoreProduct } from "./store-api";

// A kitchen's address is its menu (the page the QR code on the table opens):
// dishes by category with photo, price and calories, to read. No cart and no
// orders — the backend lists only what the till sells and refuses checkout.

/** Whether this address is a kitchen's menu, not a shop. */
export function isMenu(info: StoreInfo | null | undefined): boolean {
  return info?.mode === "menu";
}

/** The backend's page size cap for /store/products. */
const PAGE = 100;
/** A kitchen's plan holds 300 cards; this leaves room and still ends. */
const MAX_PAGES = 6;

/**
 * The whole menu. A menu is read top to bottom, so every dish is on the page
 * at once; the first page failing is the caller's "could not open", a later
 * one only shortens the list.
 */
export async function getMenuProducts(slug: string | null): Promise<StoreProduct[]> {
  const first = await getStoreProducts({ slug, limit: PAGE, page: 1 });
  const pages = Math.min(MAX_PAGES, Math.ceil(first.total / PAGE));
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, pages - 1) }, (_, i) =>
      getStoreProducts({ slug, limit: PAGE, page: i + 2 }).then(
        (r) => r.products,
        () => [] as StoreProduct[],
      ),
    ),
  );
  return [...first.products, ...rest.flat()];
}

export type MenuDish = {
  id: string;
  name: string;
  /** Whole so'm; 0 when the kitchen gave no price. */
  price: number;
  quantityType: string | null;
  image: string | null;
  description: string | null;
  /** Kilocalories in one portion; null when not given. */
  kcal: number | null;
  popular: boolean;
};

export type MenuSection = {
  /** The category's id; "other" for dishes without one. */
  id: string;
  /** Null for the "other" section: the view names it in the reader's language. */
  name: string | null;
  /**
   * The picture on the section's chip: the category's own when the kitchen
   * gave one, otherwise its first dish that has a photo. Null when neither.
   */
  image: string | null;
  dishes: MenuDish[];
};

export const OTHER_SECTION = "other";

function toDish(p: StoreProduct): MenuDish {
  const kcal = typeof p.kcal === "number" && Number.isFinite(p.kcal) && p.kcal >= 0 ? Math.round(p.kcal) : null;
  return {
    id: p.id,
    name: p.name,
    price: toAmount(p.priceOut),
    quantityType: p.quantityType,
    image: p.image?.trim() || null,
    description: p.description?.trim() || null,
    kcal,
    popular: p.popular === true,
  };
}

const firstPhoto = (dishes: MenuDish[]): string | null => dishes.find((d) => d.image)?.image ?? null;

/**
 * The menu as it is read: one section per category, in the kitchen's own
 * category order, each in the order the backend sent (by name). Categories
 * with nothing in them are left out; dishes with no category close the page.
 */
export function menuSections(products: StoreProduct[], categories: StoreCategory[]): MenuSection[] {
  const known = new Set(categories.map((c) => c.id));
  const byCategory = new Map<string, MenuDish[]>();
  for (const p of products) {
    const key = p.categoryId && known.has(p.categoryId) ? p.categoryId : OTHER_SECTION;
    const list = byCategory.get(key);
    if (list) list.push(toDish(p));
    else byCategory.set(key, [toDish(p)]);
  }
  const sections: MenuSection[] = [];
  for (const c of categories) {
    const dishes = byCategory.get(c.id);
    if (dishes?.length) sections.push({ id: c.id, name: c.name, image: c.image?.trim() || firstPhoto(dishes), dishes });
  }
  const other = byCategory.get(OTHER_SECTION);
  if (other?.length) sections.push({ id: OTHER_SECTION, name: null, image: firstPhoto(other), dishes: other });
  return sections;
}

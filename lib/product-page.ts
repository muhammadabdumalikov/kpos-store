// Plain module: the server page cleans a product's own page content with it.
// The shop types it per product; an ordinary product has none.

/** A heading with its text; line breaks are kept. */
export type PageText = { title: string; text: string };
export type PageStory = PageText & { picture: string };

/** A row of goods under a heading; without its own heading the theme names it. */
export type PageShelf = { title: string; text: string; products: string[] };

export type ProductPage = {
  /** Folding sections beside the photos ("Afzalliklari", "Tarkibi"). */
  folds: PageText[];
  /** Folding facts in two columns under the product. */
  facts: PageText[];
  /** A picture and a text side by side, turn about. */
  stories: PageStory[];
  /** Ids of the products that go with this one, in the owner's order. */
  together: string[];
  /** The same model in other sizes. */
  family: PageShelf | null;
  /** What can be added to it. */
  addons: PageShelf | null;
};

const MAX = { folds: 6, facts: 12, stories: 4, together: 5, family: 6, addons: 12, title: 60, text: 1000 };

const words = (raw: unknown, max: number) => (typeof raw === "string" ? raw.trim().slice(0, max) : "");
const rows = (raw: unknown) => (Array.isArray(raw) ? raw.filter((r): r is Record<string, unknown> => typeof r === "object" && r !== null) : []);

/** The products of a list of `{ product }` rows, each once. */
const ids = (raw: unknown, max: number) => [...new Set(rows(raw).map((p) => p.product).filter((p): p is string => typeof p === "string" && p !== ""))].slice(0, max);

const shelf = (title: unknown, text: unknown, list: unknown, max: number): PageShelf | null => {
  const products = ids(list, max);
  return products.length > 0 ? { title: words(title, MAX.title), text: words(text, MAX.text), products } : null;
};

/** Rows with both a heading and a text; anything else is left out. */
export const pageTexts = (raw: unknown, max: number): PageText[] =>
  rows(raw)
    .map((r) => ({ title: words(r.title, MAX.title), text: words(r.text, MAX.text) }))
    .filter((r) => r.title && r.text)
    .slice(0, max);

/** The content as the page can use it; null when nothing of it can be shown. */
export function productPage(raw: unknown): ProductPage | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const page: ProductPage = {
    folds: pageTexts(r.folds, MAX.folds),
    facts: pageTexts(r.facts, MAX.facts),
    stories: rows(r.stories)
      .flatMap((s) => {
        const [text] = pageTexts([s], 1);
        return text && typeof s.picture === "string" && s.picture ? [{ ...text, picture: s.picture }] : [];
      })
      .slice(0, MAX.stories),
    together: ids(r.together, MAX.together),
    family: shelf(r.familyTitle, r.familyText, r.family, MAX.family),
    addons: shelf(r.addonsTitle, r.addonsText, r.addons, MAX.addons),
  };
  return Object.values(page).some((part) => (Array.isArray(part) ? part.length > 0 : part !== null)) ? page : null;
}

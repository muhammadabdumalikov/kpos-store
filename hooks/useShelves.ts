"use client";

import { useEffect, useState } from "react";
import { usePreviewTheme } from "@/context/StoreThemeContext";
import { toCatalogProduct, type CatalogProduct } from "@/lib/catalog-pages";
import { getStoreProducts, type StoreProduct } from "@/lib/store-api";
import { getStoreSlugClient } from "@/lib/store-slug";
import { withDemoPictures } from "@/lib/theme-preview";

/** The API's largest page: a shop with no more goods than this is read in one request. */
const PAGE = 100;
/** Of one category in a larger shop: its count and the first few are enough. */
const FEW = 4;
const FRESH_MS = 5 * 60 * 1000;

export type ShelfItem = { product: CatalogProduct; tags: string[] };
/** `total` as the category's own page counts it; `items` in stock first, then the newest. */
export type Shelf = { total: number; items: ShelfItem[] };

const kept = new Map<string, { at: number; job: Promise<Shelf> }>();

function keep(key: string, read: () => Promise<Shelf>): Promise<Shelf> {
  const old = kept.get(key);
  if (old && Date.now() - old.at < FRESH_MS) return old.job;
  const job = read();
  kept.set(key, { at: Date.now(), job });
  job.catch(() => kept.delete(key));
  return job;
}

const toItem = (p: StoreProduct): ShelfItem => ({ product: toCatalogProduct(p), tags: (p.tags ?? []).map((t) => t.trim()).filter(Boolean) });

async function read(preview: string | null, category: string, limit: number): Promise<Shelf> {
  const { products, total } = await getStoreProducts({ category: category || undefined, limit, slug: getStoreSlugClient() });
  // The owner trying the theme on a shop with nothing on sale sees the sample shop.
  if (preview && !category && total === 0) {
    const all = (await import("@/lib/theme-samples")).goodsOf(preview);
    return { total: all.length, items: all.map(toItem) };
  }
  return { total, items: (preview ? withDemoPictures(products, preview) : products).map(toItem) };
}

/**
 * The shop's goods (at most its first hundred) and, for the categories named,
 * each one's count and first goods. Null until it is `wanted` and read; what
 * could not be read stays null.
 */
export function useShelves(categories: string[], wanted: boolean): { whole: Shelf | null; of: (category: string) => Shelf | null } {
  const preview = usePreviewTheme();
  const base = JSON.stringify([getStoreSlugClient() ?? "", preview]);
  const ids = categories.join("\n");
  const [whole, setWhole] = useState<Shelf | null>(null);
  const [parts, setParts] = useState<Record<string, Shelf>>({});

  useEffect(() => {
    if (!wanted) return;
    let live = true;
    keep(base, () => read(preview, "", PAGE)).then(
      (shelf) => {
        if (!live) return;
        setWhole(shelf);
        if (shelf.total <= shelf.items.length) return;
        for (const id of ids ? ids.split("\n") : []) {
          keep(`${base}${id}`, () => read(preview, id, FEW)).then(
            (part) => live && setParts((old) => ({ ...old, [id]: part })),
            () => {},
          );
        }
      },
      () => {},
    );
    return () => {
      live = false;
    };
  }, [wanted, base, preview, ids]);

  return {
    whole,
    of: (category) => {
      if (!whole) return null;
      if (whole.total > whole.items.length) return parts[category] ?? null;
      const items = whole.items.filter((i) => i.product.categoryId === category);
      return { total: items.length, items };
    },
  };
}

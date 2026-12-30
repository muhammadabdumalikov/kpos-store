"use client";

import { useEffect, useState } from "react";
import { usePreviewTheme } from "@/context/StoreThemeContext";
import type { CatalogProduct } from "@/lib/catalog-pages";
import { toFilterItem, type FilterItem } from "@/lib/catalog-filters";
import { getStoreProducts, type StoreProduct } from "@/lib/store-api";
import { getStoreSlugClient } from "@/lib/store-slug";
import { withDemoPictures } from "@/lib/theme-preview";

/** The API's largest page, and how many of them a shopper's phone may be asked to read. */
const PAGE = 100;
const MOST_PAGES = 5;
/** A longer list is not filtered in the browser: that needs the backend. */
export const MOST_FILTERED = PAGE * MOST_PAGES;
const FRESH_MS = 5 * 60 * 1000;

const kept = new Map<string, { at: number; job: Promise<FilterItem[]> }>();

async function readAll(category: string, query: string): Promise<StoreProduct[]> {
  const ask = (page: number) => getStoreProducts({ category: category || undefined, search: query || undefined, page, limit: PAGE, slug: getStoreSlugClient() });
  const first = await ask(1);
  const pages = Math.min(MOST_PAGES, Math.ceil(first.total / PAGE));
  const rest = await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, (_, i) => ask(i + 2)));
  // A product added meanwhile can stand on two pages.
  return [...new Map([first, ...rest].flatMap((r) => r.products).map((p) => [p.id, p])).values()];
}

/**
 * Every product of one catalogue list as the filters read it, newest first;
 * null until it is `wanted` and read. Asked for once and kept for five minutes.
 */
export function useCatalogItems({ wanted, category, query, listed }: { wanted: boolean; category: string; query: string; listed: CatalogProduct[] }) {
  const preview = usePreviewTheme();
  const sampled = preview !== null && listed[0]?.id.startsWith("sample-") === true;
  const key = JSON.stringify([getStoreSlugClient() ?? "", preview, sampled, category, query]);
  const [state, setState] = useState<{ key: string; items: FilterItem[] | null; failed: boolean }>({ key: "", items: null, failed: false });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!wanted) return;
    let live = true;
    let entry = kept.get(key);
    if (!entry || Date.now() - entry.at > FRESH_MS) {
      const read = sampled
        ? // The sample shop comes to the page whole; its lists are only in the owner's preview.
          import("@/lib/theme-samples").then((m) => m.goodsOf(preview!).filter((p) => (!category || p.categoryId === category) && (!query || listed.some((x) => x.id === p.id))))
        : readAll(category, query).then((all) => (preview ? withDemoPictures(all, preview) : all));
      entry = { at: Date.now(), job: read.then((all) => all.map(toFilterItem)) };
      kept.set(key, entry);
    }
    const { job } = entry;
    job.then(
      (items) => live && setState({ key, items, failed: false }),
      () => {
        kept.delete(key);
        if (live) setState({ key, items: null, failed: true });
      }
    );
    return () => {
      live = false;
    };
    // `listed` only says which samples a search found; it changes with the query.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted, key, attempt]);

  const mine = state.key === key;
  return { items: mine ? state.items : null, failed: mine && state.failed, retry: () => setAttempt((n) => n + 1) };
}

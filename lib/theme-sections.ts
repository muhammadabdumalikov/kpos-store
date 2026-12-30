import type { StoreInfo } from "./store-api";

// What the owner put in the sections of the theme (dashboard, Settings → Online
// store → Sections; the list of sections and fields is the backend's
// src/common/theme-sections.ts). An empty field is absent, never "" or null.

export type SectionLink = { type: "product" | "category" | "url"; value: string };

/**
 * One section of the look: the shop's own; else, in the owner's preview, the
 * theme's sample (`sample: true`, so a look can say so); else null, and the
 * page is as it is for a shop that filled in nothing.
 */
export function sectionOf<T extends object>(
  info: Pick<StoreInfo, "sections" | "samples"> | null | undefined,
  key: string,
): (T & { sample?: boolean }) | null {
  const own = info?.sections?.[key];
  if (own) return own as T;
  const sample = info?.samples?.sections?.[key];
  return sample ? { ...(sample as T), sample: true } : null;
}

/** The categories the owner put behind the home page's tabs, in order, each once: the page loads their goods. */
export function tabCategories(info: Pick<StoreInfo, "sections" | "samples"> | null | undefined): string[] {
  const tabs = sectionOf<{ tabs?: { category: string }[] }>(info, "favourites")?.tabs ?? [];
  return [...new Set(tabs.map((tab) => tab.category))];
}

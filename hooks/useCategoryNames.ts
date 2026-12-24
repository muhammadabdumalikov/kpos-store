"use client";

import { useEffect, useMemo, useState } from "react";
import type { Locale } from "@/i18n";
import { defaultLocale } from "@/i18n/config";
import { apiBase, type StoreCategory } from "@/lib/store-api";
import { getStoreSlugClient } from "@/lib/store-slug";
import { useTranslations } from "./useTranslations";

// Pages are rendered once for everybody, in Uzbek, so a ready-made category
// arrives under its Uzbek name. The backend knows it in every language; this
// asks for the shopper's. A category the shop named itself has one name.

/** One request per language for the whole visit. */
const jobs = new Map<Locale, Promise<Map<string, string>>>();

function namesIn(locale: Locale): Promise<Map<string, string>> {
  let job = jobs.get(locale);
  if (!job) {
    const params = new URLSearchParams({ locale });
    const slug = getStoreSlugClient();
    if (slug) params.set("store", slug);
    job = fetch(`${apiBase()}/store/categories?${params}`)
      .then((r) => (r.ok ? (r.json() as Promise<StoreCategory[]>) : Promise.reject(new Error("categories"))))
      .then((all) => new Map(all.map((c) => [c.id, c.name])));
    // A failed one is asked for again next time.
    job.catch(() => jobs.delete(locale));
    jobs.set(locale, job);
  }
  return job;
}

/** The same categories (or sections named after them) in the shopper's language; as given until the names arrive. */
export function useCategoryNames<T extends { id: string; name: string | null }>(list: T[]): T[] {
  const { locale } = useTranslations();
  const [known, setKnown] = useState<{ locale: Locale; names: Map<string, string> } | null>(null);
  const wanted = locale !== defaultLocale && list.length > 0;
  useEffect(() => {
    if (!wanted) return;
    let live = true;
    namesIn(locale).then(
      (names) => {
        if (live) setKnown({ locale, names });
      },
      () => {},
    );
    return () => {
      live = false;
    };
  }, [locale, wanted]);
  const names = wanted && known?.locale === locale ? known.names : null;
  return useMemo(() => (names ? list.map((c) => ({ ...c, name: names.get(c.id) || c.name })) : list), [list, names]);
}

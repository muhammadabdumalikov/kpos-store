"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import Link from "@/app/components/ShopLink";
import { MOST_FILTERED } from "@/hooks/useCatalogItems";
import { useShelves } from "@/hooks/useShelves";
import { useTranslations } from "@/hooks/useTranslations";
import { toCatalogProduct, type CatalogProduct } from "@/lib/catalog-pages";
import { tagHref } from "@/lib/catalog-traits";
import type { StoreInfo } from "@/lib/store-api";
import { sectionOf } from "@/lib/theme-sections";
import { ProductCard } from "../../ProductCard";
import { ChevronRightIcon } from "../../icons/ShopIcons";
import { productDetail } from "../motion";
import { categoryHref, focus } from "../parts";
import { useCategories } from "./javon-chrome";

// Dovon's menu on a wide screen, after the Taiga demo: the groups in the panel
// from the left, and what the open one holds in a column of its own beside it.
// The groups are the owner's (section "catalogMenu", the same fields as
// Shabnam's); without them they are the shop's departments and its new and
// marked-down goods. A group with nothing in it is not there. A phone keeps the
// plain list of dovon-chrome.tsx. Paint: app/soha/dovon-filtr.css.

/** One line of the owner's list; lines with the same `group` stand together. Needs a category, a tag or a product. */
type MenuItem = { group: string; category?: string; tag?: string; product?: string; title?: string };
export type MenuSection = { items?: MenuItem[] };

type Way = { key: string; name: string; href: string };
/** `whole`: the way to all the goods stands at its foot. */
type Group = { key: string; name: string; ways: Way[]; goods: CatalogProduct[]; whole?: boolean; sale?: boolean };

const WORDS = {
  uz: { fresh: "Yangi", sale: "Chegirmada", back: "Orqaga" },
  ru: { fresh: "Новинки", sale: "Со скидкой", back: "Назад" },
  en: { fresh: "New", sale: "On sale", back: "Back" },
};

/** Cards in one group: more would be a catalogue of its own. */
const MOST_GOODS = 6;

const same = (v: string) => v.trim().toLocaleLowerCase("uz").replace(/[ʻʼ‘’`´']/g, "'");

const WIDE = "(min-width: 760px)";
/** Whether both columns fit; a narrower screen keeps the plain list. */
export const useWideMenu = () =>
  useSyncExternalStore(
    (tell) => {
      const query = window.matchMedia(WIDE);
      query.addEventListener("change", tell);
      return () => query.removeEventListener("change", tell);
    },
    () => window.matchMedia(WIDE).matches,
    () => false
  );

/** Goods the owner named; one that is gone is left out. */
function useNamed(ids: string[]): Map<string, CatalogProduct> {
  const [found, setFound] = useState(() => new Map<string, CatalogProduct>());
  const key = ids.join("\n");
  useEffect(() => {
    if (!key) return;
    let live = true;
    void Promise.all(key.split("\n").map(productDetail)).then((all) => {
      if (live) setFound(new Map(all.flatMap((p) => (p ? [[p.id, toCatalogProduct(p)] as const] : []))));
    });
    return () => {
      live = false;
    };
  }, [key]);
  return found;
}

function useGroups(info: StoreInfo | null): Group[] {
  const { t, locale } = useTranslations();
  const w = WORDS[locale];
  const categories = useCategories();
  const { whole } = useShelves([], true);
  const items = sectionOf<MenuSection>(info, "catalogMenu")?.items ?? [];
  const named = useNamed([...new Set(items.flatMap((i) => (i.product ? [i.product] : [])))]);

  const wayOf = (i: MenuItem): Way | null => {
    if (i.category) {
      const c = categories.find((x) => x.id === i.category);
      return c ? { key: c.id, name: i.title || c.name, href: categoryHref(c.id) } : null;
    }
    // A tag leads to the catalogue filtered by it: only where goods carry it and the list is short enough to filter.
    const tag = i.tag;
    if (!tag || !whole || whole.total > MOST_FILTERED || !whole.items.some((x) => x.tags.some((v) => same(v) === same(tag)))) return null;
    return { key: `tag-${tag}`, name: i.title || tag, href: tagHref(tag) };
  };
  const own = [...new Set(items.map((i) => i.group))]
    .map((name): Group => {
      const mine = items.filter((i) => i.group === name);
      return {
        key: `own-${name}`,
        name,
        ways: mine.flatMap((i) => (i.product ? [] : (wayOf(i) ?? []))),
        goods: mine.flatMap((i) => {
          const p = i.product && named.get(i.product);
          return p ? [i.title ? { ...p, name: i.title } : p] : [];
        }),
      };
    })
    .filter((g) => g.ways.length + g.goods.length > 0);
  // The owner's own menu, even while its goods and tags are on their way.
  if (items.length > 0 && (own.length > 0 || items.some((i) => i.product || i.tag))) return own;

  const goods = (whole?.items ?? []).map((i) => i.product);
  return [
    { key: "catalog", name: t("nav.catalog"), ways: categories.map((c) => ({ key: c.id, name: c.name, href: categoryHref(c.id) })), goods: [], whole: true },
    { key: "new", name: w.fresh, ways: [], goods: goods.filter((p) => p.isNew).slice(0, MOST_GOODS) },
    { key: "sale", name: w.sale, ways: [], goods: goods.filter((p) => p.oldPrice).slice(0, MOST_GOODS), sale: true },
  ].filter((g) => g.ways.length + g.goods.length > 0);
}

/** `start`: opened from the word in the bar, so its first group is open too. */
export function DovonMenu({ info, start, leave }: { info: StoreInfo | null; start: boolean; leave: () => void }) {
  const { t, locale } = useTranslations();
  const id = useId();
  const groups = useGroups(info);
  const [picked, setPicked] = useState<string | null>(null);
  const [first, setFirst] = useState(start);
  const root = useRef<HTMLDivElement>(null);
  const open = first ? groups[0] : groups.find((g) => g.key === picked);
  const openKey = open?.key;

  const into = () => root.current?.querySelector<HTMLElement>(".dovon-sub-body a")?.focus({ preventScroll: true });

  // The keys go on inside the column they opened; the panel itself takes the focus first.
  const enter = useRef(start);
  useEffect(() => {
    if (!openKey || !enter.current) return;
    enter.current = false;
    const frame = requestAnimationFrame(into);
    return () => cancelAnimationFrame(frame);
  }, [openKey]);

  const show = (key: string, byKeys: boolean) => {
    if (key === openKey) return into();
    enter.current = byKeys;
    setFirst(false);
    setPicked(key);
  };
  const shut = () => {
    // The column goes, and what was pressed in it: back to the group's own button.
    root.current?.querySelector<HTMLElement>('[aria-expanded="true"]')?.focus({ preventScroll: true });
    setFirst(false);
    setPicked(null);
  };
  const keys = (e: KeyboardEvent) => {
    const inside = (e.target as HTMLElement).closest(".dovon-sub") !== null;
    if (open && (e.key === "Escape" || (e.key === "ArrowLeft" && inside))) {
      // One step back; the next Escape closes the panel.
      e.preventDefault();
      e.stopPropagation();
      shut();
    }
  };

  return (
    <div ref={root} onKeyDown={keys} className="dovon-wide-menu">
      <nav aria-label={t("nav.menu")} className="dovon-menu dovon-ways">
        {groups.map((g) => (
          <button
            key={g.key}
            type="button"
            id={`${id}-${g.key}`}
            aria-expanded={g === open}
            aria-controls={g === open ? `${id}-sub` : undefined}
            className={focus}
            onClick={(e) => (g === open ? shut() : show(g.key, e.detail === 0))}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") show(g.key, true);
            }}
          >
            <span data-sale={g.sale || undefined} className="min-w-0 break-words">
              {g.name}
            </span>
            <ChevronRightIcon className="h-5 w-5" strokeWidth={1.3} />
          </button>
        ))}
        {!groups.some((g) => g.whole) && (
          <Link href="/catalog" onClick={leave} className={focus}>
            {t("home.allProducts")}
          </Link>
        )}
        <hr />
        <Link href="/orders" onClick={leave} className={focus}>
          {t("nav.orders")}
        </Link>
        <Link href="/cart" onClick={leave} className={focus}>
          {t("nav.cart")}
        </Link>
      </nav>
      {open && (
        <div key={open.key} id={`${id}-sub`} role="group" aria-labelledby={`${id}-${open.key}`} className="dovon-sub">
          <div className="dovon-sub-head">
            <span aria-hidden className="min-w-0 truncate">
              {open.name}
            </span>
            <button type="button" aria-label={WORDS[locale].back} onClick={shut} className={`dovon-icon ${focus}`}>
              <ChevronRightIcon className="h-6 w-6 rotate-180" strokeWidth={1.4} />
            </button>
          </div>
          <div
            className="dovon-sub-body"
            onClick={(e) => {
              if ((e.target as HTMLElement).closest("a")) leave();
            }}
          >
            {open.ways.map((way) => (
              <Link key={way.key} href={way.href} className={`dovon-sub-way ${focus}`}>
                <span className="min-w-0 break-words">{way.name}</span>
              </Link>
            ))}
            {open.whole && (
              <>
                <hr />
                <Link href="/catalog" className={`dovon-sub-way ${focus}`}>
                  {t("home.allProducts")}
                </Link>
              </>
            )}
            {open.goods.length > 0 && (
              <ul>
                {open.goods.map((p) => (
                  <li key={p.id}>
                    <ProductCard {...p} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

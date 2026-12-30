"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import Link from "@/app/components/ShopLink";
import { usePreviewTheme } from "@/context/StoreThemeContext";
import { MOST_FILTERED } from "@/hooks/useCatalogItems";
import { useShelves, type ShelfItem } from "@/hooks/useShelves";
import { useTranslations } from "@/hooks/useTranslations";
import { toCatalogProduct, type CatalogProduct } from "@/lib/catalog-pages";
import { fetchStoreProduct, type StoreCategory, type StoreInfo } from "@/lib/store-api";
import { getStoreSlugClient } from "@/lib/store-slug";
import { sectionOf } from "@/lib/theme-sections";
import { ChevronDownIcon, ChevronRightIcon } from "../../icons/ShopIcons";
import { CategoryPhoto, categoryHref, focus } from "../parts";
import { useCategories } from "./javon-chrome";

// The way into Shabnam's catalogue, after the "Collections" menu and page of
// the Eurus demo: a panel under the bar whose groups change what stands beside
// them, and the categories as square pictures with their counts.
// The groups are the owner's (section "catalogMenu"); without them they are
// the shop's categories and its popular, new and marked-down goods. Every
// count, picture and name is the shop's own; what it has none of is not there.
// Paint: app/soha/shabnam-katalog.css.

/** One line of the owner's list; lines with the same `group` stand together. Needs a category, a tag or a product. */
type MenuItem = { group: string; category?: string; tag?: string; product?: string; title?: string; picture?: string };
export type MenuSection = { items?: MenuItem[] };
/** The categories on the Katalog page: these, in this order; none = all of them. */
export type CardsSection = { items?: { category: string; title?: string; picture?: string }[]; counts?: "show" | "hide" };

type Column = { key: string; name: string; href: string; picture: string | null; goods: CatalogProduct[] };
type Group = { key: string; name: string; columns: Column[]; more: StoreCategory[] };

const WORDS = {
  uz: { open: "Katalog boʼlimlari", popular: "Ommabop", fresh: "Yangi", sale: "Chegirmada", all: "Barcha kategoriyalar" },
  ru: { open: "Разделы каталога", popular: "Популярное", fresh: "Новинки", sale: "Со скидкой", all: "Все категории" },
  en: { open: "Catalogue sections", popular: "Popular", fresh: "New", sale: "On sale", all: "All categories" },
};

/** Pictures in a group; past ROW of them the goods' names under each are left out, so the panel fits the screen. */
const MOST = 8;
const ROW = 4;
const LINKS = 4;

const same = (v: string) => v.trim().toLocaleLowerCase("uz").replace(/[ʻʼ‘’`´']/g, "'");
const first = (items: ShelfItem[] | undefined) => items?.find((i) => i.product.image)?.product.image ?? null;
const goodsColumn = (p: CatalogProduct, title?: string, picture?: string): Column => ({
  key: p.id,
  name: title || p.name,
  href: `/products/${encodeURIComponent(p.id)}`,
  picture: picture || p.image || null,
  goods: [],
});

/** The owner's groups; in the preview the sample's, also on pages that read the shop's info themselves. */
function useMenuItems(info: StoreInfo | null, wanted: boolean): MenuItem[] {
  const preview = usePreviewTheme();
  const given = sectionOf<MenuSection>(info, "catalogMenu")?.items;
  const [sample, setSample] = useState<MenuItem[]>([]);
  const ask = wanted && preview !== null && !given && info !== null && !info.samples;
  useEffect(() => {
    if (!ask) return;
    let live = true;
    import("@/lib/theme-samples").then((m) => {
      if (live) setSample(sectionOf<MenuSection>(m.dressInfo(info, preview, true), "catalogMenu")?.items ?? []);
    }, () => {});
    return () => {
      live = false;
    };
  }, [ask, info, preview]);
  return given ?? sample;
}

/** Goods the owner named that are not among the first hundred. */
function useNamed(ids: string[]): Map<string, CatalogProduct> {
  const [found, setFound] = useState(new Map<string, CatalogProduct>());
  const key = ids.join("\n");
  useEffect(() => {
    if (!key) return;
    let live = true;
    for (const id of key.split("\n")) {
      fetchStoreProduct(id, getStoreSlugClient()).then(
        (p) => p && live && setFound((old) => new Map(old).set(id, toCatalogProduct(p))),
        () => {},
      );
    }
    return () => {
      live = false;
    };
  }, [key]);
  return found;
}

function useGroups(info: StoreInfo | null, categories: StoreCategory[], wanted: boolean): Group[] {
  const { t, locale } = useTranslations();
  const w = WORDS[locale];
  const items = useMenuItems(info, wanted);
  const asked = items.length > 0 ? items.flatMap((i) => (i.category ? [i.category] : [])) : categories.slice(0, MOST).map((c) => c.id);
  const { whole, of } = useShelves([...new Set(asked)].filter((id) => categories.some((c) => c.id === id)), wanted);
  const listed = new Map((whole?.items ?? []).map((i) => [i.product.id, i.product]));
  // A sample's own ids are never asked of the shop.
  const named = useNamed(wanted && whole ? items.flatMap((i) => (i.product && !i.product.startsWith("sample-") && !listed.has(i.product) ? [i.product] : [])) : []);

  const ofCategory = (c: StoreCategory, title?: string, picture?: string): Column => {
    const shelf = of(c.id);
    return { key: c.id, name: title || c.name, href: categoryHref(c.id), picture: picture || c.image || first(shelf?.items), goods: (shelf?.items ?? []).slice(0, LINKS).map((i) => i.product) };
  };
  const columnOf = (item: MenuItem): Column | null => {
    if (item.product) {
      const p = listed.get(item.product) ?? named.get(item.product);
      return p ? goodsColumn(p, item.title, item.picture) : null;
    }
    if (item.category) {
      const c = categories.find((x) => x.id === item.category);
      return c ? ofCategory(c, item.title, item.picture) : null;
    }
    // A tag leads to the catalogue filtered by it: only where goods carry it and the list is short enough to filter.
    const tag = item.tag;
    if (!tag || !whole || whole.total > MOST_FILTERED) return null;
    const goods = whole.items.filter((i) => i.tags.some((x) => same(x) === same(tag)));
    return goods.length > 0
      ? { key: `tag-${tag}`, name: item.title || tag, href: `/catalog?${new URLSearchParams({ tag })}`, picture: item.picture || first(goods), goods: goods.slice(0, LINKS).map((i) => i.product) }
      : null;
  };

  const own: Group[] = [...new Set(items.map((i) => i.group))]
    .map((name) => ({ key: `own-${name}`, name, columns: items.filter((i) => i.group === name).flatMap((i) => columnOf(i) ?? []).slice(0, MOST), more: [] }))
    .filter((g) => g.columns.length > 0);
  if (own.length > 0) return own;

  const goodsGroup = (key: string, name: string, pick: (p: CatalogProduct) => boolean): Group => ({
    key,
    name,
    columns: [...listed.values()].filter(pick).slice(0, MOST).map((p) => goodsColumn(p)),
    more: [],
  });
  return [
    { key: "categories", name: t("home.categories"), columns: categories.slice(0, MOST).map((c) => ofCategory(c)), more: categories.slice(MOST) },
    goodsGroup("popular", w.popular, (p) => p.popular === true),
    goodsGroup("new", w.fresh, (p) => p.isNew === true),
    goodsGroup("sale", w.sale, (p) => Boolean(p.oldPrice)),
  ].filter((g) => g.columns.length > 0);
}

const mouse = (e: PointerEvent) => e.pointerType === "mouse";

/**
 * "Katalog" in the bar and its panel. A mouse opens it by resting on the word;
 * keys and touch by the arrow beside it. The word itself stays a link.
 */
export function CatalogMenu({ info, open, onOpen }: { info: StoreInfo | null; open: boolean; onOpen: (open: boolean) => void }) {
  const { t, locale } = useTranslations();
  const w = WORDS[locale];
  const id = useId();
  const categories = useCategories();
  const [near, setNear] = useState(false);
  const groups = useGroups(info, categories, near || open);
  const [picked, setPicked] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const timer = useRef(0);
  const hovered = useRef(false);
  const group = groups.find((g) => g.key === picked) ?? groups[0];

  const later = (ms: number, run: () => void) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(run, ms);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (!open) return;
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (root.current?.contains(document.activeElement)) toggle.current?.focus();
      onOpen(false);
    };
    const press = (e: globalThis.PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) onOpen(false);
    };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", press);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", press);
    };
  }, [open, onOpen]);

  const word = (
    <Link href="/catalog" className={focus} onClick={() => onOpen(false)}>
      {t("nav.catalog")}
    </Link>
  );
  if (categories.length === 0) return word;

  const turn = (e: KeyboardEvent) => {
    const at = groups.findIndex((g) => g.key === group?.key);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: groups.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = (to + groups.length) % groups.length;
    setPicked(groups[next].key);
    root.current?.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus();
  };

  return (
    <div
      ref={root}
      className="shabnam-mega-item"
      data-open={open || undefined}
      onPointerEnter={(e) => {
        if (!mouse(e)) return;
        setNear(true);
        later(80, () => {
          hovered.current = true;
          onOpen(true);
        });
      }}
      onPointerLeave={(e) => {
        if (mouse(e)) later(220, () => onOpen(false));
      }}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) onOpen(false);
      }}
    >
      {word}
      <button
        ref={toggle}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        aria-label={w.open}
        className={`shabnam-mega-toggle ${focus}`}
        onFocus={() => setNear(true)}
        onClick={(e) => {
          // A mouse has opened it on its way here; its click must not shut it again.
          if (open && hovered.current && e.detail > 0) return;
          hovered.current = false;
          window.clearTimeout(timer.current);
          onOpen(!open);
        }}
      >
        <ChevronDownIcon className="h-3.5 w-3.5" strokeWidth={1.6} />
      </button>
      <div id={id} className="shabnam-mega" hidden={!open}>
        {open && group && (
          <div className="shabnam-mega-in">
            <div className="shabnam-mega-side">
              <div role="tablist" aria-orientation="vertical" aria-label={w.open} onKeyDown={turn}>
                {groups.map((g) => (
                  <button
                    key={g.key}
                    type="button"
                    role="tab"
                    id={`${id}-${g.key}`}
                    aria-selected={g === group}
                    aria-controls={`${id}-panel`}
                    tabIndex={g === group ? 0 : -1}
                    className={focus}
                    onPointerEnter={(e) => {
                      if (mouse(e)) later(90, () => setPicked(g.key));
                    }}
                    onClick={() => setPicked(g.key)}
                  >
                    <span>{g.name}</span>
                    <ChevronRightIcon className="h-4 w-4" strokeWidth={1.4} />
                  </button>
                ))}
              </div>
              <Link href="/catalog" onClick={() => onOpen(false)} className={`shabnam-mega-whole ${focus}`}>
                {t("home.wholeCatalog")}
              </Link>
            </div>
            <div
              key={group.key}
              role="tabpanel"
              id={`${id}-panel`}
              aria-labelledby={`${id}-${group.key}`}
              className="shabnam-mega-body"
              onClick={(e) => {
                if ((e.target as HTMLElement).closest("a")) onOpen(false);
              }}
            >
              <ul>
                {group.columns.map((c) => (
                  <li key={c.key}>
                    <Link href={c.href} className={`shabnam-mega-head ${focus}`}>
                      <b className="line-clamp-2 break-words">{c.name}</b>
                      <span className="shabnam-mega-photo">
                        <CategoryPhoto key={c.picture} src={c.picture} className="shabnam-picture-img" />
                      </span>
                    </Link>
                    {group.columns.length <= ROW &&
                      c.goods.map((p) => (
                        <Link key={p.id} href={`/products/${encodeURIComponent(p.id)}`} className={`shabnam-mega-link ${focus}`}>
                          <span className="line-clamp-2 break-words">{p.name}</span>
                        </Link>
                      ))}
                  </li>
                ))}
              </ul>
              {group.more.length > 0 && (
                <p className="shabnam-mega-more">
                  {group.more.map((c) => (
                    <Link key={c.id} href={categoryHref(c.id)} className={`shabnam-mega-link ${focus}`}>
                      <span className="line-clamp-2 break-words">{c.name}</span>
                    </Link>
                  ))}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** The Katalog page's categories: a square picture, the name and how many products. The rest open under a button. */
export function CatalogCards({ info, categories }: { info?: StoreInfo | null; categories: { id: string; name: string }[] }) {
  const { t, locale } = useTranslations();
  const known = useCategories();
  const [all, setAll] = useState(false);
  const [calm, setCalm] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const settings = sectionOf<CardsSection>(info, "catalogCards");
  // The names stand from the first paint; pictures and counts come in under them.
  const shop: StoreCategory[] = known.length > 0 ? known : categories.map((c) => ({ ...c, image: null }));
  const chosen = (settings?.items ?? []).flatMap((i) => {
    const c = shop.find((x) => x.id === i.category);
    return c ? [{ ...c, name: i.title || c.name, image: i.picture || c.image }] : [];
  });
  const cards = chosen.length > 0 ? chosen : shop;
  useEffect(() => {
    const id = window.setTimeout(() => setCalm(true), 200);
    return () => window.clearTimeout(id);
  }, []);
  const { of } = useShelves((all ? cards : cards.slice(0, MOST)).map((c) => c.id), calm);

  return (
    <div className="shabnam-cards" data-all={all || undefined}>
      <ul ref={list} aria-label={t("home.categories")}>
        {cards.map((c) => {
          const shelf = of(c.id);
          const picture = c.image || first(shelf?.items);
          return (
            <li key={c.id}>
              <Link href={categoryHref(c.id)} className={focus}>
                <span className="shabnam-card-photo">{(picture || shelf) && <CategoryPhoto key={picture} src={picture} className="shabnam-picture-img" />}</span>
                <b className="line-clamp-2 break-words">{c.name}</b>
                {settings?.counts !== "hide" && <small>{shelf ? t("catalog.count").replace("{count}", String(shelf.total)) : "\u00a0"}</small>}
              </Link>
            </li>
          );
        })}
      </ul>
      {!all && cards.length > ROW && (
        <button
          type="button"
          data-wide={cards.length > MOST || undefined}
          className={`shabnam-btn shabnam-cards-all ${focus}`}
          onClick={() => {
            const wide = window.matchMedia("(min-width: 640px)").matches;
            const next = list.current?.children[wide ? MOST : ROW]?.querySelector("a");
            setAll(true);
            // The button is gone: the keys go on from the first card it brought.
            requestAnimationFrame(() => next?.focus({ preventScroll: true }));
          }}
        >
          {WORDS[locale].all} ({cards.length})
        </button>
      )}
    </div>
  );
}

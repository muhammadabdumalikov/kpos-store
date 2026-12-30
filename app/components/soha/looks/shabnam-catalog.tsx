"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */

import dynamic from "next/dynamic";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useContext, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "@/app/components/ShopLink";
import { useSohaLook } from "@/context/StoreThemeContext";
import { useCatalogItems, MOST_FILTERED } from "@/hooks/useCatalogItems";
import { useTranslations } from "@/hooks/useTranslations";
import { applyFilters, clearFilters, facetsOf, isFiltered, readFilters, sortItems, writeFilters, type FilterItem, type FilterState } from "@/lib/catalog-filters";
import { toCatalogProduct, type CatalogProduct } from "@/lib/catalog-pages";
import { DEFAULT_SORT, type SortValue } from "@/lib/catalog-sort";
import type { StoreCategory, StoreInfo } from "@/lib/store-api";
import { sectionOf, type SectionLink } from "@/lib/theme-sections";
import { useStoreInfo } from "@/lib/use-store-info";
import { SortMenu } from "../../CatalogToolbar";
import { IgnoredFiltersNote, LongListNote } from "../../LongListNotes";
import { ProductCard } from "../../ProductCard";
import { StatePanel, pillSecondary } from "../../StatePanel";
import { ArrowRightIcon, CloseIcon, SearchIcon } from "../../icons/ShopIcons";
import { sohaGrid } from "../classes";
import { productDetail } from "../motion";
import { CategoryPhoto, categoryHref, focus, useShopFace } from "../parts";
import type { SohaPages } from "./chrome";
import { useCategories } from "./javon-chrome";
import { Rise, Title } from "./shabnam-bits";
import { useCatalogWords } from "./shabnam-catalog-words";
import { Chips, FilterPanel, LookPictures, type FiltersSection } from "./shabnam-filters";
import { CatalogCards } from "./shabnam-katalog";
import { CatalogContext } from "./shabnam-list-text";

// Shabnam's catalogue, after the collection pages of the Eurus demo: the
// category's own picture with its name on it, its words, the other categories
// in a row of pictures; filters beside the products; under them a large
// picture with six products and three of the shop's strong points. A part
// without its own data is not there. Its ratings are left out: a KPOS shop has
// no data for them. The filters' own parts: shabnam-filters.tsx.
// Paint: app/soha/shabnam.css and shabnam-catalog.css.

const ShabnamTale = dynamic(() => import("./shabnam-tale"));

type Slot<K extends keyof SohaPages> = NonNullable<SohaPages[K]> extends React.ComponentType<infer P> ? P : never;

/** The sage band from edge to edge with the way back in its middle. */
export function Band({ trail }: { trail: { href?: string; name: string }[] }) {
  const { t } = useTranslations();
  const all = [{ href: "/", name: t("nav.home") }, ...trail];
  return (
    <nav aria-label={t("nav.catalog")} className="shabnam-band shabnam-bleed">
      <ol>
        {all.map((step, i) => (
          <li key={i}>
            {step.href ? (
              <Link href={step.href} className={focus}>
                {step.name}
              </Link>
            ) : (
              <span aria-current="page">{step.name}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Which slide of a sideways scroller is in view, and the way to another. */
export function useSlides<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [at, setAt] = useState(0);
  const step = () => {
    const el = ref.current;
    const [a, b] = [el?.children[0], el?.children[1]] as (HTMLElement | undefined)[];
    return a && b ? b.offsetLeft - a.offsetLeft : (el?.clientWidth ?? 1);
  };
  return {
    ref,
    at,
    onScroll: () => {
      if (ref.current) setAt(Math.round(ref.current.scrollLeft / Math.max(1, step())));
    },
    go: (to: number) => {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      ref.current?.scrollTo({ left: to * step(), behavior: calm ? "auto" : "smooth" });
    },
  };
}

/* ── Catalogue ───────────────────────────────────────────────────────────── */

/** The categories' pictures, a white pill low on each; as a `row` lower, with bare names. A phone turns them one by one. */
function CategoryPictures({ list, row = false }: { list: StoreCategory[]; row?: boolean }) {
  const { t } = useTranslations();
  const { ref, at, onScroll } = useSlides<HTMLUListElement>();
  return (
    <div className="shabnam-cats" data-row={row || undefined}>
      <ul ref={ref} onScroll={onScroll} aria-label={t("home.categories")} className="no-scrollbar">
        {list.map((c) => (
          <li key={c.id}>
            <Link href={categoryHref(c.id)} className={`shabnam-cat ${focus}`}>
              <CategoryPhoto src={c.image} className="shabnam-picture-img" />
              <span className="shabnam-pill">
                <span className="truncate">{c.name}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {list.length > 1 && (
        <p aria-hidden className="shabnam-dots">
          {list.map((c, i) => (
            <i key={c.id} data-on={i === at || undefined} />
          ))}
        </p>
      )}
    </div>
  );
}

const MOST_IN_ROW = 5;

function CatalogTop({ heading, categories, category, query, about, info }: Slot<"CatalogTop">) {
  const { t } = useTranslations();
  const pictures = useCategories();
  const [broken, setBroken] = useState<string | null>(null);
  const withPhoto = pictures.filter((c) => c.image);
  // The names stand from the first paint; the photos come in under them.
  const list: StoreCategory[] = (pictures.length > 0 ? withPhoto : categories.map((c) => ({ ...c, image: null }))).filter((c) => c.id !== category?.id);
  const whole = !category && !query;
  const own = category && !query ? about : null;
  const banner = own?.banner || own?.image || null;
  const text = own?.description?.trim();
  return (
    <div className="shabnam-cat-top">
      {banner && broken !== banner ? (
        <div className="shabnam-cat-banner shabnam-bleed">
          <img src={banner} alt="" fetchPriority="high" decoding="async" onError={() => setBroken(banner)} />
          <h1 className="line-clamp-2 break-words">{heading}</h1>
        </div>
      ) : (
        <h1 className="line-clamp-2 break-words">{heading}</h1>
      )}
      <Band trail={whole ? [{ name: t("catalog.title") }] : [{ href: "/catalog", name: t("catalog.title") }, { name: category?.name ?? heading }]} />
      {text && <p className="shabnam-cat-about">{text}</p>}
      {whole && categories.length > 1 && <CatalogCards info={info} categories={categories} />}
      {own && list.length > 1 && <CategoryPictures list={list.slice(0, MOST_IN_ROW)} row />}
    </div>
  );
}

/** How many filtered products stand on the page at first, and how many more each time. */
const STEP = 12;

/** The filtered list: the same cards in the same grid. */
function Filtered({ items, onClear }: { items: FilterItem[]; onClear: () => void }) {
  const w = useCatalogWords();
  const look = useSohaLook();
  const [shown, setShown] = useState(STEP);
  if (items.length === 0) {
    return (
      <StatePanel
        icon={<SearchIcon className="h-7 w-7" />}
        title={w.none}
        body={w.noneText}
        action={
          <button type="button" onClick={onClear} className={pillSecondary}>
            {w.clear}
          </button>
        }
      />
    );
  }
  return (
    <>
      <div data-part="grid" className={look ? sohaGrid(look) : ""}>
        {items.slice(0, shown).map(({ product }) => (
          <ProductCard key={product.id} {...product} optionValues={undefined} />
        ))}
      </div>
      {items.length > STEP && <CatalogMore shown={Math.min(shown, items.length)} total={items.length} loading={false} onMore={() => setShown((n) => n + STEP)} />}
    </>
  );
}

/** A phone's filters: a sheet over the page; what is picked works at once. */
function FilterSheet({ onClose, total, children }: { onClose: () => void; total: number; children: React.ReactNode }) {
  const w = useCatalogWords();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
  }, []);
  return (
    <dialog ref={ref} aria-label={w.filter} onClose={onClose} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()} className="shabnam-sheet">
      <div>
        <p className="shabnam-sheet-head">
          <b>{w.filter}</b>
          <button type="button" aria-label={w.close} onClick={() => ref.current?.close()} className={focus}>
            <CloseIcon className="h-5 w-5" strokeWidth={1.4} />
          </button>
        </p>
        <div className="shabnam-sheet-body">{children}</div>
        <p className="shabnam-sheet-foot">
          <button type="button" onClick={() => ref.current?.close()} className={`shabnam-btn shabnam-btn--ink ${focus}`}>
            {w.results.replace("{n}", String(total))}
          </button>
        </p>
      </div>
    </dialog>
  );
}

const wide = () => window.matchMedia("(min-width: 1024px)").matches;

function CatalogBody({ categories, category, requestCategory, sort, query, total, products, pending, info: given, children }: Slot<"CatalogBody">) {
  const { t } = useTranslations();
  const w = useCatalogWords();
  const info = useStoreInfo(given);
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [sorting, startSort] = useTransition();
  const [open, setOpen] = useState(true);
  const [sheet, setSheet] = useState(false);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [near, setNear] = useState(false);
  const results = useRef<HTMLDivElement>(null);

  const settings = sectionOf<FiltersSection>(info, "catalogFilters");
  const state = useMemo(() => readFilters(new URLSearchParams(params)), [params]);
  // A long list is left as it is: counting it takes the backend.
  const can = total > 1 && total <= MOST_FILTERED;
  const active = can && isFiltered(state);
  const pictures = settings?.pictures?.length ? settings.pictures : null;

  // A phone reads the list when its filters are opened; a wide screen, where they stand open, once the page is quiet.
  useEffect(() => {
    if (!can || near || (!wide() && !pictures)) return;
    const id = setTimeout(() => setNear(true), 300);
    return () => clearTimeout(id);
  }, [can, near, pictures]);

  const { items, failed, retry } = useCatalogItems({ wanted: can && (near || active || sheet || view === "list"), category: requestCategory, query, listed: products });
  const looks = useMemo(() => (pictures ?? []).map((p) => p.value).filter(Boolean), [pictures]);
  const facets = useMemo(() => (items ? facetsOf(items, state, looks) : null), [items, state, looks]);
  const found = useMemo(() => (active && items ? sortItems(applyFilters(items, state), sort) : null), [active, items, state, sort]);
  const texts = useMemo(() => new Map((view === "list" ? (items ?? []) : []).flatMap((i) => (i.description ? [[i.product.id, i.description] as const] : []))), [items, view]);
  const calm = category !== "" && sectionOf<FeatureSection>(info, "catalogFeature") !== null;
  const context = useMemo(() => ({ texts, calm }), [texts, calm]);

  // The filters live in the address, without asking the server for the page again; Back takes the last one off.
  const write = (next: URLSearchParams) => {
    const qs = next.toString();
    window.history.pushState(null, "", qs ? `${path}?${qs}` : path);
  };
  const now = () => new URLSearchParams(window.location.search);
  const change = (next: FilterState) => write(writeFilters(now(), next));
  const clear = () => {
    write(clearFilters(now()));
    results.current?.focus({ preventScroll: true });
  };
  const chip = (next: FilterState) => {
    change(next);
    // The pill that was pressed is gone.
    results.current?.focus({ preventScroll: true });
  };
  const sortBy = (value: SortValue) => {
    const next = now();
    if (value === DEFAULT_SORT) next.delete("sort");
    else next.set("sort", value);
    const qs = next.toString();
    startSort(() => router.push(qs ? `${path}?${qs}` : path, { scroll: false }));
  };

  const many = categories.length > 1;
  const panel = can || many;
  const busy = pending || sorting || (active && !found && !failed);
  const count = found ? found.length : total;
  const filters = (
    <>
    <FilterPanel
      facets={facets}
      failed={failed}
      onRetry={retry}
      state={state}
      onChange={change}
      settings={settings}
      categories={categories}
      category={category}
      categoriesOpen={!can}
      sample={settings?.sample === true}
    />
    <LongListNote total={total} />
    </>
  );
  return (
    <CatalogContext.Provider value={context}>
      <div data-part="tools" className="shabnam-ctl" data-view={view} data-pending={busy || undefined}>
        <div className="shabnam-ctl-bar">
          {panel && (
            <button
              type="button"
              aria-expanded={open}
              aria-controls="shabnam-filter"
              onClick={() => (wide() ? setOpen((o) => !o) : setSheet(true))}
              className={`shabnam-ctl-toggle ${focus}`}
            >
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.2} strokeLinecap="round" aria-hidden className="h-4 w-4">
                <path d="M2 6h9M15 6h3M2 14h3M9 14h9" />
                <circle cx="13" cy="6" r="2" />
                <circle cx="7" cy="14" r="2" />
              </svg>
              <span className="lg:hidden">{w.filter}</span>
              <span className="hidden lg:inline">{open ? w.hide : w.show}</span>
            </button>
          )}
          <p aria-live="polite">{t("catalog.count").replace("{count}", String(count))}</p>
          <div className="shabnam-ctl-views">
            {(["list", "grid"] as const).map((v) => (
              <button key={v} type="button" aria-pressed={view === v} aria-label={t(v === "list" ? "shabnam.listView" : "shabnam.gridView")} onClick={() => setView(v)} className={focus}>
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.3} aria-hidden className="h-5 w-5">
                  {v === "list" ? <path d="M3 3.5h4v4H3zM3 12.5h4v4H3zM10 5.5h7M10 14.5h7" /> : <path d="M3 3h5.5v5.5H3zM11.5 3H17v5.5h-5.5zM3 11.5h5.5V17H3zM11.5 11.5H17V17h-5.5z" />}
                </svg>
              </button>
            ))}
          </div>
          <div className="shabnam-ctl-sort">
            <span aria-hidden>{t("catalog.sortLabel")}</span>
            <SortMenu current={sort} onSelect={sortBy} />
          </div>
        </div>
      </div>
      {can && settings && <LookPictures settings={settings} facets={facets} state={state} onChange={change} />}
      <div className="shabnam-cols" data-open={(panel && open) || undefined}>
        {panel && (
          <aside id="shabnam-filter" aria-label={w.filter} hidden={!open}>
            <p className="shabnam-cols-title">{w.filter}</p>
            {filters}
          </aside>
        )}
        <div ref={results} tabIndex={-1} className="min-w-0 outline-none" aria-busy={busy || undefined}>
          {active && <Chips state={state} settings={settings} onChange={chip} onClear={clear} />}
          <IgnoredFiltersNote total={total} departments={many} />
          {found ? <Filtered key={params.toString()} items={found} onClear={clear} /> : <div className={busy ? "opacity-50" : undefined}>{children}</div>}
        </div>
      </div>
      {sheet && (
        <FilterSheet total={count} onClose={() => setSheet(false)}>
          {filters}
        </FilterSheet>
      )}
    </CatalogContext.Provider>
  );
}

/** A category's picture two cells wide among the products. */
function CatalogTile({ category }: Slot<"CatalogTile">) {
  const { t } = useTranslations();
  const { calm } = useContext(CatalogContext);
  const all = useCategories();
  const at = all.findIndex((c) => c.id === category);
  // On the whole list the last one: the first four stand above it.
  const next = at < 0 ? all.filter((c) => c.image).at(-1) : [...all.slice(at + 1), ...all.slice(0, at)].find((c) => c.image);
  if (!next || calm) return null;
  return (
    <Link href={categoryHref(next.id)} aria-label={`${t("home.viewProduct")}: ${next.name}`} className={`shabnam-promo ${focus}`}>
      <CategoryPhoto src={next.image} className="shabnam-picture-img" />
      <span className="shabnam-promo-words">
        <b className="line-clamp-2 break-words">{next.name}</b>
        <span className="shabnam-pill">{t("home.viewProduct")}</span>
      </span>
    </Link>
  );
}

/** How many are on the page, and the button for more. */
function CatalogMore({ shown, total, loading, onMore }: Slot<"CatalogMore">) {
  const { t } = useTranslations();
  return (
    <div className="shabnam-load">
      <p aria-live="polite">{t("shabnam.showing").replace("{shown}", String(shown)).replace("{total}", String(total))}</p>
      {shown < total && (
        <button type="button" aria-disabled={loading || undefined} onClick={() => !loading && onMore()} className={`shabnam-btn ${focus}`}>
          {loading ? t("common.loading") : t("shabnam.loadMore")}
        </button>
      )}
    </div>
  );
}

/** Square pictures of the other categories, the name and a round arrow under each. */
function OtherCategories({ list }: { list: StoreCategory[] }) {
  return (
    <ul className="shabnam-others no-scrollbar">
      {list.map((c) => (
        <li key={c.id}>
          <Link href={categoryHref(c.id)} className={focus}>
            <span className="shabnam-others-photo">
              <CategoryPhoto src={c.image} className="shabnam-picture-img" />
            </span>
            <span className="shabnam-others-name">
              <span className="line-clamp-2 break-words">{c.name}</span>
              <i aria-hidden>
                <ArrowRightIcon className="h-5 w-5" />
              </i>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The shop's own terms in ruled cells on sage. */
function Facts({ info }: { info: StoreInfo | null }) {
  const { t } = useTranslations();
  const { facts } = useShopFace(info);
  if (facts.length === 0) return null;
  return (
    <section aria-label={t("home.about")} className="shabnam-facts shabnam-bleed">
      <ul>
        {facts.map((f) => (
          <li key={f.key}>
            <span aria-hidden>{f.icon}</span>
            <b>{f.label}</b>
            {f.detail && <p>{f.detail}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ── After the list ──────────────────────────────────────────────────────── */

/** Section `catalogFeature`: a large picture beside up to six products. */
export type FeatureSection = { title?: string; text?: string; picture?: string; link?: SectionLink; products?: { product?: string }[] };
/** Section `catalogPerks`: three strong points on sage, in place of the shop's terms. */
export type PerksSection = { title?: string; items?: { icon?: string; title: string; text?: string }[] };

const MOST_FEATURED = 6;

function hrefOf(link: SectionLink | undefined): string | null {
  const value = link?.value?.trim();
  if (!link || !value) return null;
  if (link.type === "product") return `/products/${encodeURIComponent(value)}`;
  if (link.type === "category") return categoryHref(value);
  return /^(https?:\/\/|\/(?!\/))/i.test(value) ? value : null;
}

/** The products a section names, in its order; one that is gone is left out. */
function useGoods(ids: string[]): CatalogProduct[] {
  const key = ids.join("|");
  const [goods, setGoods] = useState<{ key: string; list: CatalogProduct[] }>({ key: "", list: [] });
  useEffect(() => {
    if (!key) return;
    let live = true;
    void Promise.all(key.split("|").map(productDetail)).then((all) => live && setGoods({ key, list: all.flatMap((p) => (p ? [toCatalogProduct(p)] : [])) }));
    return () => {
      live = false;
    };
  }, [key]);
  return goods.key === key ? goods.list : [];
}

function Feature({ info, products }: { info: StoreInfo | null; products: CatalogProduct[] }) {
  const w = useCatalogWords();
  const s = sectionOf<FeatureSection>(info, "catalogFeature");
  // In the preview of a shop with goods of its own, those stand beside the sample picture.
  const ownGoods = s?.sample === true && !info?.samples?.empty;
  const ids = ownGoods ? [] : (s?.products ?? []).flatMap((p) => (p.product ? [p.product] : [])).slice(0, MOST_FEATURED);
  const named = useGoods(ids);
  if (!s?.picture) return null;
  const goods = ids.length > 0 ? named : products.slice(0, MOST_FEATURED);
  const href = ownGoods ? null : hrefOf(s.link);
  const title = s.title?.trim() || w.feature;
  const picture = <img src={s.picture} alt="" loading="lazy" decoding="async" />;
  return (
    <section aria-labelledby="shabnam-feature" className="shabnam-after shabnam-feature">
      <Rise>
        <h2 id="shabnam-feature" className="shabnam-h2">
          <Title text={title} />
        </h2>
        {s.text?.trim() && <p className="shabnam-feature-text">{s.text}</p>}
        {s.sample && <p className="shabnam-cat-demo">{w.sample}</p>}
      </Rise>
      <ul className="no-scrollbar" data-few={goods.length < 4 || undefined}>
        <li className="shabnam-feature-photo">
          {href ? (
            <Link href={href} aria-label={title} className={focus}>
              {picture}
            </Link>
          ) : (
            picture
          )}
        </li>
        {goods.map((p) => (
          <li key={p.id}>
            <ProductCard {...p} optionValues={undefined} variant="center" />
          </li>
        ))}
      </ul>
    </section>
  );
}

const ICONS: Record<string, string> = {
  leaf: "M5 27C5 12 14 5 28 5c0 14-7 22-20 22M5 27l13-13",
  drop: "M16 4c6 7 9 11.5 9 16a9 9 0 0 1-18 0c0-4.5 3-9 9-16zM12 21a4 4 0 0 0 4 4",
  flower: "M16 17v11M16 28c-6 0-9-3-9-8 5 0 9 3 9 8zM16 28c6 0 9-3 9-8-5 0-9 3-9 8zM9 5l3.5 3L16 4l3.5 4L23 5v6a7 7 0 0 1-14 0z",
  star: "M16 4l3.7 7.9 8.3 1.1-6.1 5.9 1.6 8.6L16 23.3l-7.5 4.2 1.6-8.6L4 13l8.3-1.1z",
  shield: "M16 4l10 4v8c0 6-4 10-10 12C10 26 6 22 6 16V8zM11.5 16l3.2 3.2 6-6.2",
  heart: "M16 27C8 21 4 17 4 12a6 6 0 0 1 12-2 6 6 0 0 1 12 2c0 5-4 9-12 15z",
  truck: "M3 8h16v14H3zM19 13h6l4 4.5V22H19M9 25a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM23 25a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  gift: "M5 13h22v14H5zM3 8h26v5H3zM16 8v19M16 8c-7 0-7-5-4-5s4 5 4 5zM16 8c7 0 7-5 4-5s-4 5-4 5z",
};

function Perks({ section }: { section: PerksSection & { sample?: boolean } }) {
  const w = useCatalogWords();
  const items = (section.items ?? []).filter((x) => x.title?.trim()).slice(0, 3);
  return (
    <section aria-label={section.title?.trim() || w.perks} className="shabnam-facts shabnam-bleed">
      {section.title?.trim() && (
        <h2 className="shabnam-h2">
          <Title text={section.title} />
        </h2>
      )}
      <ul>
        {items.map((x, i) => (
          <li key={i}>
            <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d={ICONS[x.icon ?? ""] ?? ICONS.star} />
            </svg>
            <b className="break-words">{x.title}</b>
            {x.text && <p className="whitespace-pre-line break-words">{x.text}</p>}
          </li>
        ))}
      </ul>
      {section.sample && <p className="shabnam-cat-demo">{w.sample}</p>}
    </section>
  );
}

function CatalogFoot({ category, products, info: given }: Slot<"CatalogFoot">) {
  const { t } = useTranslations();
  const info = useStoreInfo(given);
  const perks = sectionOf<PerksSection>(info, "catalogPerks");
  const others = useCategories()
    .filter((c) => c.image && c.id !== category)
    .slice(-4);
  return (
    <>
      <Feature info={info} products={products} />
      {/* A category's page has them over its list. */}
      {!category && others.length > 1 && (
        <section aria-labelledby="shabnam-others" className="shabnam-after">
          <h2 id="shabnam-others" className="shabnam-h2">
            <Title text={t("home.categories")} />
          </h2>
          <OtherCategories list={others} />
        </section>
      )}
      {perks?.items?.some((x) => x.title?.trim()) ? <Perks section={perks} /> : <Facts info={info} />}
      {sectionOf(info, "gallery") && <ShabnamTale info={info} galleryOnly />}
    </>
  );
}

export const shabnamCatalog = { CatalogTop, CatalogBody, CatalogTile, CatalogMore, CatalogFoot } satisfies SohaPages;

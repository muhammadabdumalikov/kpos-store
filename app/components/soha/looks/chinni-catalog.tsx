"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { useSohaLook } from "@/context/StoreThemeContext";
import { MOST_FILTERED, useCatalogItems } from "@/hooks/useCatalogItems";
import { useTranslations } from "@/hooks/useTranslations";
import { applyFilters, clearFilters, facetsOf, isFiltered, isPicked, readFilters, sortItems, toggle, toggleOption, writeFilters, type FacetValue, type Facets, type FilterItem, type FilterState } from "@/lib/catalog-filters";
import { DEFAULT_SORT, SORT_VALUES, type SortValue } from "@/lib/catalog-sort";
import { showCompare, useCompared } from "@/lib/compare";
import { sectionOf } from "@/lib/theme-sections";
import { useStoreInfo } from "@/lib/use-store-info";
import { IgnoredFiltersNote, LongListNote } from "../../LongListNotes";
import { ProductCard } from "../../ProductCard";
import { StatePanel, pillSecondary } from "../../StatePanel";
import { ChevronDownIcon, SearchIcon } from "../../icons/ShopIcons";
import { sohaGrid } from "../classes";
import { focus } from "../parts";
import type { CategoryAbout, SohaPages } from "./chrome";
import { dyesOf, Panel, Title } from "./chinni-bits";
import { CatalogContext } from "./chinni-catalog-card";
import { useChinniWords } from "./chinni-catalog-words";
import { ChinniCompare } from "./chinni-compare";
import { Drop, Pick } from "./chinni-pick";
import { useCatalogWords } from "./shabnam-catalog-words";
import { Chips, PriceRange, Ticks, type FiltersSection } from "./shabnam-filters";

// Chinni's catalogue, after Gathergoods' collection page: the category's words
// on a coloured band, filters as pills over the list (a drawer on a phone),
// what is picked in small pills, goods as cards or lines, up to four of them
// side by side. What is filtered and counted: lib/catalog-filters, shared with
// Shabnam. Paint: app/soha/chinni-catalog.css.

type Slot<K extends keyof SohaPages> = NonNullable<SohaPages[K]> extends React.ComponentType<infer P> ? P : never;

/** Settings of the shop's section `catalogFilters`; a part is there unless it is switched off. */
export type ChinniFiltersSection = FiltersSection & {
  compare?: boolean;
  /** What the shop calls its tags: "Mahsulot turi". */
  tagsName?: string;
};

/** Whether the category has something to say in a band of its own. */
export const hasBand = (about: CategoryAbout | null | undefined) => Boolean(about?.description?.trim() || about?.banner);

/** The category's name and words on a coloured band, or over its own wide picture. */
export function CategoryBand({ heading, about }: { heading: string; about: CategoryAbout }) {
  const [broken, setBroken] = useState<string | null>(null);
  const picture = about.banner && about.banner !== broken ? about.banner : null;
  const text = about.description?.trim();
  return (
    <div className="chinni-band" data-picture={picture ? "" : undefined}>
      {picture && <img src={picture} alt="" fetchPriority="high" decoding="async" onError={() => setBroken(picture)} />}
      <h1 className="break-words">
        <Title>{heading}</Title>
      </h1>
      {text && <p className="whitespace-pre-line break-words">{text}</p>}
    </div>
  );
}

const SORT_NAME: Record<SortValue, string> = { new: "catalog.sort.new", price_asc: "catalog.sort.priceAsc", price_desc: "catalog.sort.priceDesc" };

// The page is drawn anew for every category; the way the goods are laid out stays.
let laidOut: "grid" | "list" = "grid";

/** How many filtered products stand on the page at first, and how many more each time. */
const STEP = 24;

function Filtered({ items, onClear }: { items: FilterItem[]; onClear: () => void }) {
  const f = useCatalogWords();
  const w = useChinniWords();
  const look = useSohaLook();
  const [shown, setShown] = useState(STEP);
  if (items.length === 0) {
    return (
      <StatePanel
        icon={<SearchIcon className="h-7 w-7" />}
        title={f.none}
        body={f.noneText}
        action={
          <button type="button" onClick={onClear} className={pillSecondary}>
            {f.clear}
          </button>
        }
      />
    );
  }
  return (
    <>
      <div data-part="grid" className={look ? sohaGrid(look) : ""}>
        {items.slice(0, shown).map(({ product }) => (
          <ProductCard key={product.id} {...product} />
        ))}
      </div>
      {shown < items.length && (
        <p className="chinni-cat-more">
          <button type="button" onClick={() => setShown((n) => n + STEP)} className={`chinni-go ${focus}`}>
            {w.showMore}
          </button>
        </p>
      )}
    </>
  );
}

/** Values that are colours, each as a square of its dye. */
function Swatches({ values, picked, onPick }: { values: FacetValue[]; picked: string[]; onPick: (value: string) => void }) {
  return (
    <ul className="chinni-swatches">
      {values.map((v) => {
        const on = isPicked(picked, v.value);
        return (
          <li key={v.value}>
            <button type="button" aria-pressed={on} disabled={v.count === 0 && !on} onClick={() => onPick(v.value)} className={focus}>
              <i aria-hidden style={{ background: dyesOf([v.value])![0] }} />
              <span className="break-words">
                {v.value} ({v.count})
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

type Group = { key: string; title: string; marked: boolean; body: ReactNode };

function useGroups({ facets, failed, retry, state, change, settings }: { facets: Facets | null; failed: boolean; retry: () => void; state: FilterState; change: (next: FilterState) => void; settings: ChinniFiltersSection & { sample?: boolean } | null }): Group[] {
  const { t } = useTranslations();
  const f = useCatalogWords();
  const w = useChinniWords();
  const on = (key: "stock" | "price" | "brand" | "tags" | "options") => settings?.[key] !== false;
  const waiting = failed ? (
    <p role="alert" className="chinni-sift-wait">
      {f.failed}{" "}
      <button type="button" onClick={retry} className={`chinni-under ${focus}`}>
        {t("common.retry")}
      </button>
    </p>
  ) : (
    <p role="status" className="chinni-sift-wait">
      {w.loading}
    </p>
  );
  const groups: Group[] = [];
  if (on("stock"))
    groups.push({
      key: "stock",
      title: f.stock,
      marked: state.stock.length > 0,
      body: facets ? <Ticks values={facets.stock} picked={state.stock} onPick={(v) => change(toggle(state, "stock", v))} name={(v) => (v === "in" ? f.in : f.out)} /> : waiting,
    });
  if (on("price") && (!facets || facets.dearest > 0))
    groups.push({
      key: "price",
      title: f.price,
      marked: state.min !== null || state.max !== null,
      body: facets ? <PriceRange key={facets.dearest} dearest={facets.dearest} state={state} onChange={change} /> : waiting,
    });
  if (!facets) return groups;
  if (on("tags") && facets.tag.length > 0)
    groups.push({
      key: "tag",
      title: settings?.tagsName?.trim() || f.tag,
      marked: state.tag.length > 0,
      body: (
        <>
          <Ticks values={facets.tag} picked={state.tag} onPick={(v) => change(toggle(state, "tag", v))} />
          {settings?.sample && <p className="chinni-sift-wait">{f.sample}</p>}
        </>
      ),
    });
  if (on("brand") && facets.brand.length > 0) groups.push({ key: "brand", title: f.brand, marked: state.brand.length > 0, body: <Ticks values={facets.brand} picked={state.brand} onPick={(v) => change(toggle(state, "brand", v))} /> });
  if (on("options"))
    for (const g of facets.options) {
      const picked = state.options[g.name] ?? [];
      const pick = (v: string) => change(toggleOption(state, g.name, v));
      const dyed = dyesOf(g.values.map((v) => v.value)) !== null;
      groups.push({ key: `o.${g.name}`, title: g.name, marked: picked.length > 0, body: dyed ? <Swatches values={g.values} picked={picked} onPick={pick} /> : <Ticks values={g.values} picked={picked} onPick={pick} /> });
    }
  return groups;
}

const wide = () => window.matchMedia("(min-width: 1024px)").matches;

export function CatalogBody({ categories, category, requestCategory, sort, query, total, products, pending, info: given, children }: Slot<"CatalogBody">) {
  const { t } = useTranslations();
  const f = useCatalogWords();
  const w = useChinniWords();
  const info = useStoreInfo(given);
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [moving, startMove] = useTransition();
  const [drawer, setDrawer] = useState(false);
  const [view, setView] = useState(laidOut);
  const [near, setNear] = useState(false);
  const results = useRef<HTMLDivElement>(null);
  const compared = useCompared();

  const settings = sectionOf<ChinniFiltersSection>(info, "catalogFilters");
  const canCompare = settings?.compare !== false && total > 0;
  const comparing = canCompare && compared.on;
  const state = useMemo(() => readFilters(new URLSearchParams(params)), [params]);
  // A long list is left as it is: counting it takes the backend.
  const can = total > 1 && total <= MOST_FILTERED;
  const active = can && isFiltered(state);

  // A phone reads the list when its filters are opened; a wide screen, where their pills stand out, once the page is quiet.
  useEffect(() => {
    if (!can || near || !wide()) return;
    const id = setTimeout(() => setNear(true), 300);
    return () => clearTimeout(id);
  }, [can, near]);

  const lines = view === "list" && total > 0 && total <= MOST_FILTERED;
  const { items, failed, retry } = useCatalogItems({ wanted: (can && (near || active || drawer)) || lines, category: requestCategory, query, listed: products });
  const facets = useMemo(() => (items ? facetsOf(items, state, []) : null), [items, state]);
  const found = useMemo(() => (active && items ? sortItems(applyFilters(items, state), sort) : null), [active, items, state, sort]);
  const context = useMemo(
    () => ({ texts: view === "list" ? new Map((items ?? []).flatMap((i) => (i.description ? [[i.product.id, i.description] as const] : []))) : null, comparing }),
    [items, view, comparing]
  );
  const known = useMemo(() => new Map((items?.map((i) => i.product) ?? products).map((p) => [p.id, p])), [items, products]);

  // The filters live in the address, without asking the server for the page again; Back takes the last one off.
  const now = () => new URLSearchParams(window.location.search);
  const hrefOf = (next: URLSearchParams) => (next.size > 0 ? `${path}?${next}` : path);
  const change = (next: FilterState) => window.history.pushState(null, "", hrefOf(writeFilters(now(), next)));
  // The pill that was pressed goes: the focus stays with the list.
  const rest = () => results.current?.focus({ preventScroll: true });
  const clear = () => {
    window.history.pushState(null, "", hrefOf(clearFilters(now())));
    rest();
  };
  const move = (next: URLSearchParams) => startMove(() => router.push(hrefOf(next), { scroll: false }));
  const sortBy = (value: string) => {
    const next = now();
    if (value === DEFAULT_SORT) next.delete("sort");
    else next.set("sort", value);
    move(next);
  };
  // Another category has other goods: its filters start clean.
  const goTo = (id: string) => {
    const next = clearFilters(now());
    if (id) next.set("category", id);
    else next.delete("category");
    move(next);
  };
  const lay = (v: "grid" | "list") => {
    laidOut = v;
    setView(v);
  };

  const groups = useGroups({ facets, failed, retry, state, change, settings });
  const here = categories.find((c) => c.id === category);
  const kinds = categories.length > 0 ? [{ id: "", name: t("common.all") }, ...categories] : [];
  const busy = pending || moving || (active && !found && !failed);
  const count = t("catalog.count").replace("{count}", String(found ? found.length : total));
  return (
    <CatalogContext.Provider value={context}>
      <div className="chinni-cat" data-view={view} data-comparing={comparing || undefined}>
        <div data-part="tools" className="chinni-sift">
          <div className="chinni-sift-pills">
            {kinds.length > 0 && <Pick label={here?.name ?? t("home.categories")} title={t("catalog.selectCategory")} value={here?.id ?? ""} options={kinds} onPick={goTo} />}
            {can &&
              groups.map((g) => (
                <Drop key={g.key} label={g.title} title={g.title} marked={g.marked} onOpen={() => setNear(true)}>
                  {g.body}
                </Drop>
              ))}
          </div>
          {(can || kinds.length > 0) && (
            <button type="button" aria-haspopup="dialog" onClick={() => setDrawer(true)} className={`chinni-sift-open ${focus}`}>
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" aria-hidden>
                <path d="M2 6h9M15 6h3M2 14h3M9 14h9" />
                <circle cx="13" cy="6" r="2" />
                <circle cx="7" cy="14" r="2" />
              </svg>
              {w.filters}
            </button>
          )}
          <div className="chinni-sift-end">
          <p aria-live="polite" className="chinni-sift-count">
            {count}
          </p>
          <div className="chinni-sift-view">
            <button type="button" aria-pressed={view === "grid"} aria-label={t("chinni.viewGrid")} onClick={() => lay("grid")} className={focus}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
                <path d="M4 4h16v16H4zM12 4v16M4 12h16" />
              </svg>
            </button>
            <button type="button" aria-pressed={view === "list"} aria-label={t("chinni.viewList")} onClick={() => lay("list")} className={focus}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
                <path d="M3 6h18M3 12h18M3 18h18" />
              </svg>
            </button>
          </div>
          <Pick end label={t(SORT_NAME[sort])} title={t("catalog.sortAria")} value={sort} options={SORT_VALUES.map((v) => ({ id: v, name: t(SORT_NAME[v]) }))} onPick={sortBy} />
          {canCompare && (
            <label className="chinni-sift-compare">
              <input type="checkbox" checked={comparing} onChange={(e) => showCompare(e.target.checked)} className={focus} />
              {w.compare}
            </label>
          )}
          </div>
        </div>
        {kinds.length > 0 && <LongListNote total={total} className="hidden lg:block" />}
        <IgnoredFiltersNote total={total} departments={kinds.length > 0} />
        {active && (
          <Chips
            state={state}
            settings={settings}
            onChange={(next) => {
              change(next);
              rest();
            }}
            onClear={clear}
          />
        )}
        <div className="chinni-cat-cols">
          <div ref={results} tabIndex={-1} aria-busy={busy || undefined} className="min-w-0 outline-none">
            {found ? (
              <section aria-label={t("catalog.productsAria")}>
                <Filtered key={params.toString()} items={found} onClear={clear} />
              </section>
            ) : (
              <div className={busy ? "opacity-50" : undefined}>{children}</div>
            )}
          </div>
          {comparing && <ChinniCompare known={known} categories={categories} tagsName={settings?.tagsName?.trim() || f.tag} />}
        </div>
      </div>
      <Panel side="left" open={drawer} onClose={() => setDrawer(false)} title={w.filters}>
        <div className="chinni-drawer">
          <h2 className="chinni-h4">{w.filters}</h2>
          <div className="chinni-drawer-groups">
            {kinds.length > 0 && (
              <Fold title={w.category} open={!can}>
                <ul className="chinni-drawer-kinds">
                  {kinds.map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        aria-current={c.id === (here?.id ?? "") ? "true" : undefined}
                        onClick={() => {
                          setDrawer(false);
                          if (c.id !== (here?.id ?? "")) goTo(c.id);
                        }}
                        className={`break-words ${focus}`}
                      >
                        {c.name}
                      </button>
                    </li>
                  ))}
                </ul>
              </Fold>
            )}
            {kinds.length > 0 && <LongListNote total={total} />}
            {can &&
              groups.map((g) => (
                <Fold key={g.key} title={g.title} open>
                  {g.body}
                </Fold>
              ))}
          </div>
          <p className="chinni-drawer-foot">
            {active && (
              <button type="button" onClick={clear} className={`chinni-tray4-clear ${focus}`}>
                {f.clear}
              </button>
            )}
            <button type="button" onClick={() => setDrawer(false)} className={`chinni-go chinni-go--wide ${focus}`}>
              {count}
            </button>
          </p>
        </div>
      </Panel>
    </CatalogContext.Provider>
  );
}

function Fold({ title, open, children }: { title: string; open: boolean; children: ReactNode }) {
  return (
    <details open={open} className="chinni-sieve">
      <summary className={focus}>
        {title}
        <ChevronDownIcon className="h-4 w-4" strokeWidth={2} />
      </summary>
      {children}
    </details>
  );
}

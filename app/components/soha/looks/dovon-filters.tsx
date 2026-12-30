"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import Link from "@/app/components/ShopLink";
import { useSohaLook } from "@/context/StoreThemeContext";
import { MOST_FILTERED, useCatalogItems } from "@/hooks/useCatalogItems";
import { usePrice } from "@/hooks/usePrice";
import { useTranslations } from "@/hooks/useTranslations";
import { applyFilters, clearFilters, facetsOf, isFiltered, isPicked, readFilters, sortItems, toggle, toggleOption, writeFilters, type FacetValue, type Facets, type FilterItem, type FilterState } from "@/lib/catalog-filters";
import { DEFAULT_SORT, type SortValue } from "@/lib/catalog-sort";
import { colourOf, fitPicks, isColourGroup, withTraits } from "@/lib/catalog-traits";
import { sectionOf } from "@/lib/theme-sections";
import { useStoreInfo } from "@/lib/use-store-info";
import { SortMenu } from "../../CatalogToolbar";
import { IgnoredFiltersNote, LongListNote } from "../../LongListNotes";
import { ProductCard } from "../../ProductCard";
import { StatePanel, pillSecondary } from "../../StatePanel";
import { CheckLineIcon, ChevronDownIcon, CloseIcon, SearchIcon } from "../../icons/ShopIcons";
import { sohaGrid } from "../classes";
import { focus } from "../parts";
import type { SohaPages } from "./chrome";
import { Popular } from "./dovon-cart";
import { Drawer } from "./dovon-chrome";
import { useCatalogWords } from "./shabnam-catalog-words";
import { PriceRange, type FiltersSection } from "./shabnam-filters";

// Dovon's catalogue with the filters of the Taiga demo: a panel from the left
// with what is in stock, the colours with a dot of each, every other choice the
// goods have, and the departments; what is picked stands over the list as
// amber pills. The counting is the shared lib/catalog-filters, the groups are
// the goods' own choices and "name: value" tags (lib/catalog-traits); a group
// nobody filled in is not there. The owner switches groups off in the section
// "catalogFilters", the same one Shabnam has. Paint: app/soha/dovon-filtr.css.

type BodyProps = NonNullable<SohaPages["CatalogBody"]> extends React.ComponentType<infer P> ? P : never;

const WORDS = {
  uz: { apply: "Koʻrish", of: "{total} ta mahsulotdan {n} tasi" },
  ru: { apply: "Показать", of: "Показано {n} из {total}" },
  en: { apply: "Apply", of: "{n} of {total} products" },
};

/** Filtered goods on the page at first, and how many more each time. */
const STEP = 24;

function Group({ title, picked = 0, children }: { title: string; picked?: number; children: ReactNode }) {
  const w = useCatalogWords();
  return (
    <details open className="dovon-sift-group">
      <summary className={focus}>
        <span className="min-w-0 break-words">{title}</span>
        {picked > 0 && <span className="dovon-sift-picked">{w.picked.replace("{n}", String(picked))}</span>}
        <ChevronDownIcon className="h-5 w-5" strokeWidth={1.6} />
      </summary>
      {children}
    </details>
  );
}

function Ticks({ values, picked, onPick, name = (v) => v, colours = false }: { values: FacetValue[]; picked: string[]; onPick: (value: string) => void; name?: (value: string) => string; colours?: boolean }) {
  return (
    <ul>
      {values.map((v) => {
        const on = isPicked(picked, v.value);
        const none = v.count === 0 && !on;
        const paint = colours ? colourOf(v.value) : null;
        return (
          <li key={v.value}>
            <label className="dovon-tick" data-none={none || undefined} data-colour={paint ? "" : undefined}>
              <input type="checkbox" checked={on} disabled={none} onChange={() => onPick(v.value)} />
              {paint && <i aria-hidden style={{ background: paint }} />}
              <span aria-hidden className="dovon-pick-box">
                {on && <CheckLineIcon className="h-3 w-3" strokeWidth={3.4} />}
              </span>
              <span className="min-w-0 break-words">
                {name(v.value)} <small>({v.count})</small>
              </span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}

function Panel({ facets, state, settings, onChange }: { facets: Facets; state: FilterState; settings: (FiltersSection & { sample?: boolean }) | null; onChange: (next: FilterState) => void }) {
  const w = useCatalogWords();
  const on = (key: Exclude<keyof FiltersSection, "pictures">) => settings?.[key] !== false;
  // The colours first, as on the demo; the rest as the goods name them.
  const options = [...facets.options].sort((a, b) => Number(isColourGroup(b.name)) - Number(isColourGroup(a.name)));
  return (
    <>
      {on("stock") && (
        <Group title={w.stock} picked={state.stock.length}>
          <Ticks values={facets.stock} picked={state.stock} onPick={(v) => onChange(toggle(state, "stock", v))} name={(v) => (v === "in" ? w.in : w.out)} />
        </Group>
      )}
      {on("options") &&
        options.map((g) => (
          <Group key={g.name} title={g.name} picked={state.options[g.name]?.length}>
            <Ticks values={g.values} picked={state.options[g.name] ?? []} onPick={(v) => onChange(toggleOption(state, g.name, v))} colours={isColourGroup(g.name)} />
          </Group>
        ))}
      {on("brand") && facets.brand.length > 0 && (
        <Group title={w.brand} picked={state.brand.length}>
          <Ticks values={facets.brand} picked={state.brand} onPick={(v) => onChange(toggle(state, "brand", v))} />
        </Group>
      )}
      {on("tags") && facets.tag.length > 0 && (
        <Group title={w.tag} picked={state.tag.length}>
          <Ticks values={facets.tag} picked={state.tag} onPick={(v) => onChange(toggle(state, "tag", v))} />
        </Group>
      )}
      {on("price") && facets.dearest > 0 && (
        <Group title={w.price}>
          <PriceRange key={facets.dearest} dearest={facets.dearest} state={state} onChange={onChange} />
        </Group>
      )}
    </>
  );
}

/** What is picked, each with a cross that takes it off. */
function Pills({ state, onChange, onClear }: { state: FilterState; onChange: (next: FilterState) => void; onClear: () => void }) {
  const w = useCatalogWords();
  const { format } = usePrice();
  const list: { name: string; without: FilterState }[] = [
    ...state.stock.map((v) => ({ name: `${w.stock}: ${v === "in" ? w.in : w.out}`, without: toggle(state, "stock", v) })),
    ...Object.entries(state.options).flatMap(([name, values]) => values.map((v) => ({ name: `${name}: ${v}`, without: toggleOption(state, name, v) }))),
    ...state.brand.map((v) => ({ name: `${w.brand}: ${v}`, without: toggle(state, "brand", v) })),
    ...state.tag.map((v) => ({ name: v, without: toggle(state, "tag", v) })),
    ...state.look.map((v) => ({ name: v, without: toggle(state, "look", v) })),
  ];
  if (state.min !== null || state.max !== null) {
    const ends = [state.min !== null && `${w.from} ${format(state.min)}`, state.max !== null && `${w.to} ${format(state.max)}`].filter(Boolean).join(", ");
    list.push({ name: `${w.price}: ${ends}`, without: { ...state, min: null, max: null } });
  }
  return (
    <ul aria-label={w.active} className="dovon-pills">
      {list.map((c) => (
        <li key={c.name}>
          <button type="button" aria-label={w.remove.replace("{name}", c.name)} onClick={() => onChange(c.without)} className={focus}>
            <span className="truncate">{c.name}</span>
            <CloseIcon className="h-4 w-4" strokeWidth={2} />
          </button>
        </li>
      ))}
      {list.length > 1 && (
        <li>
          <button type="button" onClick={onClear} className={`dovon-pills-clear ${focus}`}>
            {w.clear}
          </button>
        </li>
      )}
    </ul>
  );
}

function Filtered({ items, onClear }: { items: FilterItem[]; onClear: () => void }) {
  const { t } = useTranslations();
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
    <section aria-label={t("catalog.productsAria")} className="mt-2">
      <div data-part="grid" className={look ? sohaGrid(look) : ""}>
        {items.slice(0, shown).map(({ product }) => (
          <ProductCard key={product.id} {...product} optionValues={undefined} />
        ))}
      </div>
      {shown < items.length && (
        <p className="dovon-sift-more">
          <button type="button" onClick={() => setShown((n) => n + STEP)} className={`dovon-btn dovon-btn--line ${focus}`}>
            {t("shabnam.loadMore")}
          </button>
        </p>
      )}
    </section>
  );
}

export function DovonCatalogBody({ categories, category, requestCategory, sort, query, total, products, pending, info: given, children }: BodyProps) {
  const { t, locale } = useTranslations();
  const w = useCatalogWords();
  const own = WORDS[locale];
  const info = useStoreInfo(given);
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [sorting, startSort] = useTransition();
  const [open, setOpen] = useState(false);
  const [near, setNear] = useState(false);
  const results = useRef<HTMLDivElement>(null);

  const settings = sectionOf<FiltersSection>(info, "catalogFilters");
  // A long list is left as it is: counting it takes the backend.
  const can = total > 1 && total <= MOST_FILTERED;
  const asked = useMemo(() => readFilters(new URLSearchParams(params)), [params]);
  const active = can && isFiltered(asked);
  const { items: read, failed, retry } = useCatalogItems({ wanted: can && (near || open || active), category: requestCategory, query, listed: products });
  const items = useMemo(() => (read ? withTraits(read) : null), [read]);
  const state = useMemo(() => (items ? fitPicks(asked, items) : asked), [asked, items]);
  const facets = useMemo(() => (items ? facetsOf(items, state, []) : null), [items, state]);
  const found = useMemo(() => (active && items ? sortItems(applyFilters(items, state), sort) : null), [active, items, state, sort]);

  // The picks live in the address, without asking the server for the page again; Back takes the last one off.
  const now = () => new URLSearchParams(window.location.search);
  const to = (next: URLSearchParams) => (next.size > 0 ? `${path}?${next}` : path);
  const write = (next: URLSearchParams) => window.history.pushState(null, "", to(next));
  const change = (next: FilterState) => write(writeFilters(now(), next));
  /** From over the list, where the button that was pressed is gone afterwards. */
  const leave = (next: URLSearchParams) => {
    write(next);
    results.current?.focus({ preventScroll: true });
  };
  const sortBy = (value: SortValue) => {
    const next = now();
    if (value === DEFAULT_SORT) next.delete("sort");
    else next.set("sort", value);
    startSort(() => router.push(to(next), { scroll: false }));
  };
  const shelf = (id: string) => {
    const next = new URLSearchParams({ ...(id && { category: id }), ...(sort !== DEFAULT_SORT && { sort }) });
    return next.size > 0 ? `/catalog?${next}` : "/catalog";
  };

  const busy = pending || sorting || (active && !found && !failed);
  const whole = t("catalog.count").replace("{count}", String(total));
  const amount = found ? own.of.replace("{n}", String(found.length)).replace("{total}", String(total)) : active && !failed ? t("common.loading") : whole;
  const alarm = failed && (
    <p role="alert" className="dovon-sift-failed">
      {w.failed}
      <button type="button" onClick={retry} className={focus}>
        {t("common.retry")}
      </button>
    </p>
  );
  return (
    <>
      {!query && !active && <Popular category={category} />}
      <div className="dovon-tools">
        {can || categories.length > 0 ? (
          <button type="button" onClick={() => setOpen(true)} onPointerEnter={() => setNear(true)} onFocus={() => setNear(true)} aria-haspopup="dialog" className={`dovon-tool ${focus}`}>
            {can ? w.filter : t("home.sections")}
            <span aria-hidden className="dovon-tool-dot">
              <ChevronDownIcon className="h-3.5 w-3.5" />
            </span>
          </button>
        ) : (
          <span />
        )}
        <p aria-live="polite">
          <span className="dovon-sift-long">{amount}</span>
          <span className="dovon-sift-brief">{found ? `${found.length} / ${total}` : amount}</span>
        </p>
        <SortMenu current={sort} onSelect={sortBy} />
      </div>
      <div ref={results} tabIndex={-1} aria-busy={busy || undefined} className="outline-none">
        <IgnoredFiltersNote total={total} departments={categories.length > 0} />
        {active && <Pills state={state} onChange={(next) => leave(writeFilters(now(), next))} onClear={() => leave(clearFilters(now()))} />}
        {active && alarm}
        {found ? <Filtered key={params.toString()} items={found} onClear={() => leave(clearFilters(now()))} /> : <div className={busy ? "opacity-50" : undefined}>{children}</div>}
      </div>
      <Drawer open={open} onClose={() => setOpen(false)} side="left" title={can ? w.filter : t("home.sections")}>
        <div className="dovon-sift">
          <div className="dovon-sift-groups">
            {can && alarm}
            {can && facets && <Panel facets={facets} state={state} settings={settings} onChange={change} />}
            {can && !facets && !failed && (
              <p role="status" className="dovon-sift-wait">
                {t("common.loading")}
              </p>
            )}
            {categories.length > 0 && (
              <Group title={t("home.sections")}>
                <ul>
                  {[{ id: "", name: t("common.all") }, ...categories].map((c) => (
                    <li key={c.id}>
                      <Link href={shelf(c.id)} onClick={() => setOpen(false)} aria-current={c.id === category ? "page" : undefined} className={`dovon-sift-way ${focus}`}>
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </Group>
            )}
            {categories.length > 0 && <LongListNote total={total} />}
            {settings?.sample && <p className="dovon-sift-wait">{w.sample}</p>}
          </div>
          {can && (
            <div className="dovon-sift-foot">
              <button type="button" disabled={!active} onClick={() => write(clearFilters(now()))} className={`dovon-btn dovon-btn--line ${focus}`}>
                {w.reset}
              </button>
              <button type="button" onClick={() => setOpen(false)} className={`dovon-btn ${focus}`}>
                {own.apply}
                <span aria-live="polite" className="dovon-sift-count">
                  <span className="dovon-sift-long">{t("catalog.count").replace("{count}", String(found ? found.length : total))}</span>
                  <span className="dovon-sift-brief">{found ? found.length : total}</span>
                </span>
              </button>
            </div>
          )}
        </div>
      </Drawer>
    </>
  );
}

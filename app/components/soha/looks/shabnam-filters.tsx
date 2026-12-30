"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "@/app/components/ShopLink";
import { usePrice } from "@/hooks/usePrice";
import { useTranslations } from "@/hooks/useTranslations";
import { isPicked, toggle, toggleOption, type FacetValue, type Facets, type FilterState } from "@/lib/catalog-filters";
import { formatAmount } from "@/lib/format";
import { ChevronDownIcon, CloseIcon } from "../../icons/ShopIcons";
import { categoryHref, focus } from "../parts";
import { useCatalogWords } from "./shabnam-catalog-words";

// The filters of Shabnam's catalogue, after the Eurus demo: folding groups
// with a tick and a count to each value, a price with two handles, round
// pictures over the list, and what is picked in small pills. What they count
// and list: lib/catalog-filters. Paint: app/soha/shabnam-catalog.css.

/** Settings of the shop's section `catalogFilters`; a group is there unless it is switched off. */
export type FiltersSection = {
  /** Round pictures over the list; `value` is a tag or an option's value of the goods. */
  pictures?: { value: string; title?: string; picture?: string }[];
  stock?: boolean;
  price?: boolean;
  brand?: boolean;
  tags?: boolean;
  options?: boolean;
};
export type Change = (next: FilterState) => void;

function Group({ title, picked, onReset, extra, open = true, children }: { title: string; picked?: number; onReset?: () => void; extra?: ReactNode; open?: boolean; children: ReactNode }) {
  const w = useCatalogWords();
  return (
    <details open={open} className="shabnam-sift-group">
      <summary className={focus}>
        {title}
        <ChevronDownIcon className="h-4 w-4" strokeWidth={1.4} />
      </summary>
      {onReset && (
        <div className="shabnam-sift-head">
          <span>{picked !== undefined && w.picked.replace("{n}", String(picked))}</span>
          <button type="button" aria-label={`${title}: ${w.reset}`} onClick={onReset} className={focus}>
            {w.reset}
          </button>
        </div>
      )}
      {extra}
      {children}
    </details>
  );
}

function Tick({ label, count, on, onChange }: { label: string; count?: number; on: boolean; onChange: () => void }) {
  return (
    <label className="shabnam-tick" data-none={(count === 0 && !on) || undefined}>
      <input type="checkbox" checked={on} disabled={count === 0 && !on} onChange={onChange} />
      <span className="break-words">
        {label}
        {count !== undefined && ` (${count})`}
      </span>
    </label>
  );
}

export function Ticks({ values, picked, onPick, name = (v) => v }: { values: FacetValue[]; picked: string[]; onPick: (value: string) => void; name?: (value: string) => string }) {
  return (
    <ul>
      {values.map((v) => (
        <li key={v.value}>
          <Tick label={name(v.value)} count={v.count} on={isPicked(picked, v.value)} onChange={() => onPick(v.value)} />
        </li>
      ))}
    </ul>
  );
}

/** Two handles on one line and the same two sums to type. Nothing is asked for until a handle is let go or a sum is left. */
export function PriceRange({ dearest, state, onChange }: { dearest: number; state: FilterState; onChange: Change }) {
  const w = useCatalogWords();
  const { format } = usePrice();
  const step = dearest > 2_000_000 ? 10_000 : dearest > 50_000 ? 1_000 : 1;
  const top = Math.ceil(dearest / step) * step;
  // What is shown is the address's own. A draft lives only while a handle is moved or a sum is typed,
  // and only over the address it began on: a pill, "clear all" or Back drops it.
  const [draft, setDraft] = useState<{ low: number; high: number; base: FilterState } | null>(null);
  const live = draft?.base === state ? draft : null;
  const low = live?.low ?? Math.min(state.min ?? 0, top);
  const high = live?.high ?? Math.min(state.max ?? top, top);
  const move = (key: string, n: number) => setDraft({ low, high, base: state, [key === "from" ? "low" : "high"]: n });
  // The arrow keys: once they rest, not at every step.
  const rest = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(rest.current), [state]);
  const done = () => {
    clearTimeout(rest.current);
    if (!live) return;
    const [from, to] = low <= high ? [low, high] : [high, low];
    const next = { ...state, min: from > 0 ? from : null, max: to < top ? to : null };
    if (next.min === state.min && next.max === state.max) return setDraft(null);
    setDraft({ low: from, high: to, base: state });
    onChange(next);
  };
  const type = (text: string) => Math.min(top, Number(text.replace(/\D/g, "").slice(0, 12)) || 0);
  const ends = [
    { key: "from", label: w.from, value: low },
    { key: "to", label: w.to, value: high },
  ];
  return (
    <div className="shabnam-range" style={{ "--from": low / top, "--to": high / top } as React.CSSProperties}>
      <div className="shabnam-range-line">
        {ends.map((e) => (
          <input
            key={e.key}
            type="range"
            min={0}
            max={top}
            step={step}
            value={e.value}
            aria-label={`${w.price}: ${e.label}`}
            aria-valuetext={format(e.value)}
            onChange={(x) => {
              const n = Number(x.target.value);
              move(e.key, e.key === "from" ? Math.min(n, high) : Math.max(n, low));
            }}
            onPointerUp={() => done()}
            onKeyUp={() => {
              clearTimeout(rest.current);
              rest.current = setTimeout(() => done(), 600);
            }}
            onBlur={() => done()}
          />
        ))}
      </div>
      <p aria-hidden>
        <span>{format(0)}</span>
        <span>{format(top)}</span>
      </p>
      <div className="shabnam-range-sums">
        {ends.map((e) => (
          <label key={e.key}>
            {e.label}
            <input
              inputMode="numeric"
              value={formatAmount(e.value)}
              onChange={(x) => move(e.key, type(x.target.value))}
              onBlur={() => done()}
              onKeyDown={(x) => x.key === "Enter" && done()}
            />
          </label>
        ))}
      </div>
    </div>
  );
}

/** Every group of the panel; the same in the column of a wide screen and on a phone's sheet. */
export function FilterPanel({
  facets,
  failed,
  onRetry,
  state,
  onChange,
  settings,
  categories,
  category,
  categoriesOpen,
  sample,
}: {
  /** Null while the list is read, or where it cannot be filtered. */
  facets: Facets | null;
  failed: boolean;
  onRetry: () => void;
  state: FilterState;
  onChange: Change;
  settings: FiltersSection | null;
  categories: { id: string; name: string }[];
  category: string;
  categoriesOpen: boolean;
  sample: boolean;
}) {
  const { t } = useTranslations();
  const w = useCatalogWords();
  const on = (key: Exclude<keyof FiltersSection, "pictures">) => settings?.[key] !== false;
  return (
    <div className="shabnam-sift">
      {categories.length > 1 && (
        <Group title={t("home.sections")} open={categoriesOpen}>
          <ul className="shabnam-sift-links">
            {[{ id: "", name: t("common.all") }, ...categories].map((c) => (
              <li key={c.id}>
                <Link href={c.id ? categoryHref(c.id) : "/catalog"} aria-current={c.id === category ? "page" : undefined} className={`break-words ${focus}`}>
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </Group>
      )}
      {failed && (
        <p role="alert" className="shabnam-sift-failed">
          {w.failed}
          <button type="button" onClick={onRetry} className={focus}>
            {t("common.retry")}
          </button>
        </p>
      )}
      {facets && (
        <>
          {on("stock") && (
            <Group title={w.stock} picked={state.stock.length} onReset={() => onChange({ ...state, stock: [] })}>
              <Ticks values={facets.stock} picked={state.stock} onPick={(v) => onChange(toggle(state, "stock", v))} name={(v) => (v === "in" ? w.in : w.out)} />
            </Group>
          )}
          {on("price") && facets.dearest > 0 && (
            <Group title={w.price} onReset={() => onChange({ ...state, min: null, max: null })}>
              <PriceRange key={facets.dearest} dearest={facets.dearest} state={state} onChange={onChange} />
            </Group>
          )}
          {on("tags") && facets.tag.length > 0 && (
            <Group
              title={w.tag}
              picked={state.tag.length}
              onReset={() => onChange({ ...state, tag: [], allTags: false })}
              extra={facets.tag.length > 1 && <Tick label={w.all} on={state.allTags} onChange={() => onChange({ ...state, allTags: !state.allTags })} />}
            >
              <Ticks values={facets.tag} picked={state.tag} onPick={(v) => onChange(toggle(state, "tag", v))} />
            </Group>
          )}
          {on("brand") && facets.brand.length > 0 && (
            <Group title={w.brand} picked={state.brand.length} onReset={() => onChange({ ...state, brand: [] })}>
              <Ticks values={facets.brand} picked={state.brand} onPick={(v) => onChange(toggle(state, "brand", v))} />
            </Group>
          )}
          {on("options") &&
            facets.options.map((g) => (
              <Group key={g.name} title={g.name} picked={state.options[g.name]?.length ?? 0} onReset={() => onChange({ ...state, options: { ...state.options, [g.name]: [] } })}>
                <Ticks values={g.values} picked={state.options[g.name] ?? []} onPick={(v) => onChange(toggleOption(state, g.name, v))} />
              </Group>
            ))}
          {sample && <p className="shabnam-cat-demo">{w.sample}</p>}
        </>
      )}
    </div>
  );
}

/** Round pictures over the list, a ring round the picked ones. */
export function LookPictures({ settings, facets, state, onChange }: { settings: FiltersSection; facets: Facets | null; state: FilterState; onChange: Change }) {
  const w = useCatalogWords();
  // One nobody's goods answer to is left out, once they are counted.
  const shown = (settings.pictures ?? []).slice(0, 8).filter((p) => p.value?.trim() && (!facets || isPicked(state.look, p.value) || facets.look.some((v) => v.value === p.value && v.count > 0)));
  if (shown.length === 0) return null;
  return (
    <ul aria-label={w.look} className="shabnam-looks no-scrollbar">
      {shown.map((p) => {
        const count = facets?.look.find((v) => v.value === p.value)?.count;
        return (
          <li key={p.value}>
            <button type="button" aria-pressed={isPicked(state.look, p.value)} onClick={() => onChange(toggle(state, "look", p.value))} className={focus}>
              <span className="shabnam-looks-photo">{p.picture && <img src={p.picture} alt="" loading="lazy" decoding="async" />}</span>
              <span className="line-clamp-3 break-words">
                {p.title?.trim() || p.value}
                {count !== undefined && ` (${count})`}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** What is picked, each with a cross, and one to drop them all. */
export function Chips({ state, settings, onChange, onClear }: { state: FilterState; settings: FiltersSection | null; onChange: Change; onClear: () => void }) {
  const w = useCatalogWords();
  const { format } = usePrice();
  const lookName = (v: string) => settings?.pictures?.find((p) => isPicked([v], p.value ?? ""))?.title?.trim() || v;
  const list: { key: string; name: string; without: FilterState }[] = [
    ...state.look.map((v) => ({ key: `look ${v}`, name: lookName(v), without: toggle(state, "look", v) })),
    ...state.stock.map((v) => ({ key: `stock ${v}`, name: v === "in" ? w.in : w.out, without: toggle(state, "stock", v) })),
    ...(state.min !== null || state.max !== null
      ? [
          {
            key: "price",
            name: [state.min !== null && `${w.from} ${format(state.min)}`, state.max !== null && `${w.to} ${format(state.max)}`].filter(Boolean).join(" · "),
            without: { ...state, min: null, max: null },
          },
        ]
      : []),
    ...state.tag.map((v) => ({ key: `tag ${v}`, name: v, without: toggle(state, "tag", v) })),
    ...state.brand.map((v) => ({ key: `brand ${v}`, name: v, without: toggle(state, "brand", v) })),
    ...Object.entries(state.options).flatMap(([name, values]) => values.map((v) => ({ key: `${name} ${v}`, name: `${name}: ${v}`, without: toggleOption(state, name, v) }))),
  ];
  if (list.length === 0) return null;
  return (
    <ul aria-label={w.active} className="shabnam-picks">
      {list.map((c) => (
        <li key={c.key}>
          <button type="button" aria-label={w.remove.replace("{name}", c.name)} onClick={() => onChange(c.without)} className={focus}>
            <span className="truncate">{c.name}</span>
            <CloseIcon className="h-3.5 w-3.5" strokeWidth={1.6} />
          </button>
        </li>
      ))}
      <li>
        <button type="button" onClick={onClear} className={`shabnam-picks-clear ${focus}`}>
          {w.clear}
        </button>
      </li>
    </ul>
  );
}

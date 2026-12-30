"use client";

import { useEffect, useRef, useState } from "react";
import { usePrice } from "@/hooks/usePrice";
import { isPicked, toggle, toggleOption, type FacetValue, type FilterState } from "@/lib/catalog-filters";
import { formatAmount } from "@/lib/format";
import { CloseIcon } from "../../icons/ShopIcons";
import { focus } from "../parts";
import { useFilterWords } from "./chinni-filter-words";

// The parts of Chinni's catalogue filters: a tick with a count to each value, a
// price with two handles, and what is picked in small pills. What they count and
// list: lib/catalog-filters. The panel itself: chinni-catalog.tsx. Paint:
// app/soha/chinni-catalog.css.

type Change = (next: FilterState) => void;

function Tick({ label, count, on, onChange }: { label: string; count?: number; on: boolean; onChange: () => void }) {
  return (
    <label className="chinni-tick" data-none={(count === 0 && !on) || undefined}>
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
  const w = useFilterWords();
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
    <div className="chinni-range" style={{ "--from": low / top, "--to": high / top } as React.CSSProperties}>
      <div className="chinni-range-line">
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
      <div className="chinni-range-sums">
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

/** What is picked, each with a cross, and one to drop them all. */
export function Chips({ state, onChange, onClear }: { state: FilterState; onChange: Change; onClear: () => void }) {
  const w = useFilterWords();
  const { format } = usePrice();
  const list: { key: string; name: string; without: FilterState }[] = [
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
    <ul aria-label={w.active} className="chinni-picks">
      {list.map((c) => (
        <li key={c.key}>
          <button type="button" aria-label={w.remove.replace("{name}", c.name)} onClick={() => onChange(c.without)} className={focus}>
            <span className="truncate">{c.name}</span>
            <CloseIcon className="h-3.5 w-3.5" strokeWidth={1.6} />
          </button>
        </li>
      ))}
      <li>
        <button type="button" onClick={onClear} className={`chinni-picks-clear ${focus}`}>
          {w.clear}
        </button>
      </li>
    </ul>
  );
}

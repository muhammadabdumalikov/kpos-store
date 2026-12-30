// Plain module: a catalogue list narrowed down by what its goods say about
// themselves. Everything is counted from the shop's own products; a group
// nobody filled in is not there. The picks live in the page's address, so a
// filtered list can be sent, reloaded and gone back to.

import { toCatalogProduct, type CatalogProduct } from "./catalog-pages";
import type { SortValue } from "./catalog-sort";
import { optionGroups, type OptionGroup } from "./product-options";
import { stockOf } from "./stock";
import type { StoreProduct } from "./store-api";

/** A product as the filters read it. */
export type FilterItem = {
  product: CatalogProduct;
  description: string | null;
  soldOut: boolean;
  brand: string | null;
  tags: string[];
  options: OptionGroup[];
};

export type FilterState = {
  stock: string[];
  min: number | null;
  max: number | null;
  brand: string[];
  tag: string[];
  /** Every picked tag at once instead of any of them. */
  allTags: boolean;
  /** Values picked by their pictures: a tag or an option's value. */
  look: string[];
  /** By the option group's name ("Hajmi"). */
  options: Record<string, string[]>;
};

export type FacetValue = { value: string; count: number };
export type Facets = {
  stock: FacetValue[];
  brand: FacetValue[];
  tag: FacetValue[];
  look: FacetValue[];
  options: { name: string; values: FacetValue[] }[];
  /** The dearest product of the unfiltered list; 0 when no product has a price. */
  dearest: number;
};

const OPTION = "o.";
const KEYS = ["stock", "min", "max", "brand", "tag", "alltags", "look"];
const MOST = 30;

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const same = (v: string) => v.trim().toLocaleLowerCase("uz").replace(/[ʻʼ‘’`´']/g, "'");
const has = (list: string[], v: string) => list.some((x) => same(x) === same(v));

export function toFilterItem(p: StoreProduct): FilterItem {
  return {
    product: toCatalogProduct(p),
    description: text(p.description) || null,
    soldOut: stockOf(p.quantity, p.preorder).soldOut,
    brand: text(p.brand) || null,
    tags: Array.isArray(p.tags) ? [...new Set(p.tags.map(text).filter(Boolean))] : [],
    options: optionGroups(p.options),
  };
}

export function readFilters(params: URLSearchParams): FilterState {
  const all = (key: string) => [...new Set(params.getAll(key).map((v) => v.trim()).filter(Boolean))].slice(0, MOST);
  const sum = (key: string) => {
    const raw = params.get(key);
    const n = Number(raw);
    return raw && Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
  };
  const options: Record<string, string[]> = {};
  for (const key of new Set(params.keys())) if (key.startsWith(OPTION) && key.length > OPTION.length) options[key.slice(OPTION.length)] = all(key);
  return {
    stock: all("stock").filter((v) => v === "in" || v === "out"),
    min: sum("min"),
    max: sum("max"),
    brand: all("brand"),
    tag: all("tag"),
    allTags: params.get("alltags") === "1",
    look: all("look"),
    options,
  };
}

/** The address's other parameters stay as they are. */
export function writeFilters(params: URLSearchParams, f: FilterState): URLSearchParams {
  const next = clearFilters(params);
  for (const v of f.stock) next.append("stock", v);
  if (f.min !== null) next.set("min", String(f.min));
  if (f.max !== null) next.set("max", String(f.max));
  for (const v of f.brand) next.append("brand", v);
  for (const v of f.tag) next.append("tag", v);
  if (f.allTags) next.set("alltags", "1");
  for (const v of f.look) next.append("look", v);
  for (const [name, values] of Object.entries(f.options)) for (const v of values) next.append(OPTION + name, v);
  return next;
}

export function clearFilters(params: URLSearchParams): URLSearchParams {
  const next = new URLSearchParams(params);
  for (const key of [...next.keys()]) if (KEYS.includes(key) || key.startsWith(OPTION)) next.delete(key);
  return next;
}

export const isFiltered = (f: FilterState): boolean =>
  f.stock.length + f.brand.length + f.tag.length + f.look.length > 0 || f.min !== null || f.max !== null || Object.values(f.options).some((v) => v.length > 0);

type Group = "stock" | "price" | "brand" | "tag" | "look" | `${typeof OPTION}${string}`;

const looksLike = (i: FilterItem, v: string) => has(i.tags, v) || i.options.some((g) => has(g.values, v));
const optionHas = (i: FilterItem, name: string, v: string) => i.options.some((g) => g.name === name && has(g.values, v));

/** Whether a product passes every group but `skip`. */
function passes(i: FilterItem, f: FilterState, skip?: Group): boolean {
  const price = i.product.price;
  return (
    (skip === "stock" || f.stock.length === 0 || f.stock.includes(i.soldOut ? "out" : "in")) &&
    // A product with its price on request has none to compare.
    (skip === "price" || ((f.min === null || (price > 0 && price >= f.min)) && (f.max === null || (price > 0 && price <= f.max)))) &&
    (skip === "brand" || f.brand.length === 0 || (i.brand !== null && has(f.brand, i.brand))) &&
    (skip === "tag" || f.tag.length === 0 || (f.allTags ? f.tag.every((v) => has(i.tags, v)) : f.tag.some((v) => has(i.tags, v)))) &&
    (skip === "look" || f.look.length === 0 || f.look.some((v) => looksLike(i, v))) &&
    Object.entries(f.options).every(([name, values]) => skip === `${OPTION}${name}` || values.length === 0 || values.some((v) => optionHas(i, name, v)))
  );
}

export const applyFilters = (items: FilterItem[], f: FilterState): FilterItem[] => items.filter((i) => passes(i, f));

/** As the backend orders a list: what can be bought first, then the chosen sort. `items` come newest first. */
export function sortItems(items: FilterItem[], sort: SortValue): FilterItem[] {
  const step = sort === "price_asc" ? 1 : sort === "price_desc" ? -1 : 0;
  return items
    .map((item, at) => ({ item, at }))
    .sort((a, b) => Number(a.item.soldOut) - Number(b.item.soldOut) || step * (a.item.product.price - b.item.product.price) || a.at - b.at)
    .map((x) => x.item);
}

/** Each value with how many products it would list beside the picks of the other groups. */
export function facetsOf(items: FilterItem[], f: FilterState, looks: string[]): Facets {
  const count = (skip: Group, fits: (i: FilterItem) => boolean) => items.filter((i) => passes(i, f, skip) && fits(i)).length;
  const names = (lists: string[][]) => {
    const found = new Map<string, string>();
    for (const v of lists.flat()) if (!found.has(same(v))) found.set(same(v), v);
    return [...found.values()].sort((a, b) => a.localeCompare(b, "uz", { numeric: true })).slice(0, MOST);
  };
  const groups = [...new Set(items.flatMap((i) => i.options.map((g) => g.name)))];
  return {
    stock: ["in", "out"].map((value) => ({ value, count: count("stock", (i) => i.soldOut === (value === "out")) })),
    brand: names(items.map((i) => (i.brand ? [i.brand] : []))).map((value) => ({ value, count: count("brand", (i) => i.brand !== null && same(i.brand) === same(value)) })),
    // With "all of them" a tag narrows the list the other tags leave.
    tag: names(items.map((i) => i.tags)).map((value) => ({
      value,
      count: count("tag", (i) => has(i.tags, value) && (!f.allTags || f.tag.every((v) => has(i.tags, v)))),
    })),
    look: looks.map((value) => ({ value, count: count("look", (i) => looksLike(i, value)) })),
    options: groups.map((name) => ({
      name,
      values: names(items.map((i) => i.options.filter((g) => g.name === name).flatMap((g) => g.values))).map((value) => ({
        value,
        count: count(`${OPTION}${name}`, (i) => optionHas(i, name, value)),
      })),
    })),
    dearest: items.reduce((n, i) => Math.max(n, i.product.price), 0),
  };
}

const flip = (list: string[], v: string) => (has(list, v) ? list.filter((x) => same(x) !== same(v)) : [...list, v]);

export function toggle(f: FilterState, group: "stock" | "brand" | "tag" | "look", value: string): FilterState {
  return { ...f, [group]: flip(f[group], value) };
}

export function toggleOption(f: FilterState, name: string, value: string): FilterState {
  const values = flip(f.options[name] ?? [], value);
  const options = { ...f.options, [name]: values };
  if (values.length === 0) delete options[name];
  return { ...f, options };
}

export const isPicked = (list: string[] | undefined, value: string): boolean => has(list ?? [], value);

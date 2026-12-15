// Plain module: the server page and the cart map variants with it, the product
// view picks with it. Stock per size and colour (OLCHAM-QOLDIQ.md).

import { toAmount } from "./format";
import type { OptionChoice, OptionGroup } from "./product-options";
import { stockOf } from "./stock";
import type { StoreProduct, StoreVariant } from "./store-api";

/** A size as the page uses it: prices as numbers. */
export type ProductVariant = {
  id: string;
  options: OptionChoice[];
  price: number;
  oldPrice: number | null;
  quantity: number;
  image: string | null;
};

/** The value picked in each group, by the group's name. */
export type Picked = Record<string, string>;

export function toVariants(raw: StoreVariant[] | null | undefined): ProductVariant[] | null {
  if (!raw?.length) return null;
  return raw.map((v) => ({
    id: v.id,
    options: v.options,
    price: Math.round(toAmount(v.priceOut)),
    oldPrice: v.oldPrice ? Math.round(toAmount(v.oldPrice)) || null : null,
    quantity: Number(v.quantity) || 0,
    image: v.image,
  }));
}

const has = (v: ProductVariant, group: string, value: string) =>
  v.options.some((o) => o.name === group && o.value === value);

/** The one size the picks name; null while a group is not picked. */
export function pickedVariant(variants: ProductVariant[], picked: Picked): ProductVariant | null {
  return variants.find((v) => v.options.every((o) => picked[o.name] === o.value)) ?? null;
}

/**
 * Whether a value can be picked: some size has it, fits the groups picked
 * BEFORE it, and can be bought. Only earlier groups count, so the first one
 * (the size) always shows every size the shop has, and no pair of picks can
 * lock the shopper out of both.
 */
export function canPick(
  variants: ProductVariant[],
  groups: OptionGroup[],
  picked: Picked,
  group: string,
  value: string,
  preorder: boolean
): boolean {
  const earlier = groups.slice(0, groups.findIndex((g) => g.name === group));
  return variants.some(
    (v) =>
      has(v, group, value) &&
      earlier.every((g) => !picked[g.name] || has(v, g.name, picked[g.name])) &&
      !stockOf(v.quantity, preorder).soldOut
  );
}

/** A pick, with the later picks it makes impossible taken back. */
export function pickValue(
  variants: ProductVariant[],
  groups: OptionGroup[],
  picked: Picked,
  group: string,
  value: string,
  preorder: boolean
): Picked {
  const next: Picked = { ...picked, [group]: value };
  for (const g of groups.slice(groups.findIndex((x) => x.name === group) + 1)) {
    if (next[g.name] && !canPick(variants, groups, next, g.name, next[g.name], preorder)) delete next[g.name];
  }
  return next;
}

/**
 * What is picked when the page opens: the size its link named (a cart line, a
 * shared link), unless it ran out. The first size stands for the product in
 * every list, so a link to it says nothing about a size. A group with one
 * value that can be bought needs no tap.
 */
export function initialPicks(
  variants: ProductVariant[],
  groups: OptionGroup[],
  openedId: string,
  preorder: boolean
): Picked {
  let picked: Picked = {};
  const named = variants.findIndex((v) => v.id === openedId);
  if (named > 0 && !stockOf(variants[named].quantity, preorder).soldOut) {
    picked = Object.fromEntries(variants[named].options.map((o) => [o.name, o.value]));
  }
  for (const g of groups) {
    if (picked[g.name]) continue;
    if (g.values.length === 1 && canPick(variants, groups, picked, g.name, g.values[0], preorder)) {
      picked[g.name] = g.values[0];
    }
  }
  return picked;
}

/** Whether its sizes sell at different prices: the card then says "dan". */
export function priceVaries(variants: { priceOut: string }[] | null | undefined): boolean {
  return (variants ?? []).some((v) => Number(v.priceOut) !== Number(variants![0].priceOut));
}

/** The first group's values that can be bought now, for a card that names them. */
export function valuesOnSale(product: StoreProduct, first: OptionGroup | undefined): string[] {
  if (!first) return [];
  const variants = toVariants(product.variants);
  if (!variants) return first.values;
  return first.values.filter((v) =>
    canPick(variants, [first], {}, first.name, v, product.preorder === true)
  );
}

/**
 * The size a cart line stands for. A line holds the size's own id; one filled
 * before the shop split the product into sizes holds the choices instead.
 * Null: the shop no longer has that size.
 */
export function cartVariant(
  product: StoreProduct,
  line: { id: string; options?: OptionChoice[] }
): ProductVariant | null {
  const variants = toVariants(product.variants) ?? [];
  if (line.options?.length) {
    return pickedVariant(variants, Object.fromEntries(line.options.map((o) => [o.name, o.value])));
  }
  return variants.find((v) => v.id === line.id) ?? null;
}

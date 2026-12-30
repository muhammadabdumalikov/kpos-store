// Plain module: a product's tag written as "Rang: Qora" is a trait, a value
// with a name, and the filters list it as a group of its own beside the
// choices the product is sold by. A plain tag ("Safar uchun") stays a tag.

import { readFilters, writeFilters, type FilterItem, type FilterState } from "./catalog-filters";

export type Trait = { name: string; value: string };

export function traitOf(tag: string): Trait | null {
  const at = tag.indexOf(":");
  const name = tag.slice(0, at).trim();
  const value = tag.slice(at + 1).trim();
  return at > 0 && name && value ? { name, value } : null;
}

const fold = (v: string) => v.trim().toLocaleLowerCase("uz").replace(/[ʻʼ‘’`´']/g, "'");

/** The same goods with their traits among the choices; "rang" and "Rang" are one group, named as it was first met. */
export function withTraits(items: FilterItem[]): FilterItem[] {
  const names = new Map<string, string>();
  const nameOf = (name: string) => {
    const key = fold(name);
    if (!names.has(key)) names.set(key, name);
    return names.get(key)!;
  };
  for (const i of items) for (const g of i.options) nameOf(g.name);
  return items.map((i) => {
    const traits = i.tags.flatMap((tag) => traitOf(tag) ?? []);
    const options = [...i.options.map((g) => ({ ...g, name: nameOf(g.name) })), ...traits.map((t) => ({ name: nameOf(t.name), values: [t.value] }))];
    return traits.length > 0 ? { ...i, tags: i.tags.filter((tag) => !traitOf(tag)), options } : { ...i, options };
  });
}

/** The catalogue filtered by one tag, whether it is a trait or a plain one. */
export function tagHref(tag: string): string {
  const trait = traitOf(tag);
  const none = readFilters(new URLSearchParams());
  const state: FilterState = trait ? { ...none, options: { [trait.name]: [trait.value] } } : { ...none, tag: [tag.trim()] };
  return `/catalog?${writeFilters(new URLSearchParams(), state)}`;
}

// ── Colours ────────────────────────────────────────────────────────────────

const COLOUR_GROUPS = ["rang", "rangi", "цвет", "color", "colour"];
export const isColourGroup = (name: string) => COLOUR_GROUPS.includes(fold(name));

/** Common colour words in the shops' three languages. One that is not here has no dot, only its name. */
const COLOURS: Record<string, string> = {
  "#000000": "qora|черный|чёрный|black",
  "#ffffff": "oq|белый|white",
  "#7d7d7d": "kulrang|серый|grey|gray",
  "#6b7048": "yashil|toʻq yashil|зеленый|зелёный|green",
  "#77794f": "zaytun|оливковый|olive|olive green",
  "#7b5a3a": "jigarrang|коричневый|brown",
  "#b99a6b": "qum|песочный|sand",
  "#e6d9bf": "bej|krem|бежевый|кремовый|beige|cream",
  "#c0271a": "qizil|красный|red",
  "#6d1f2c": "bordo|бордовый|burgundy",
  "#e8a0b0": "pushti|розовый|pink",
  "#e8761e": "toʻq sariq|apelsin|оранжевый|orange",
  "#f0c51f": "sariq|желтый|жёлтый|yellow",
  "#2456a8": "koʻk|синий|blue",
  "#86b8de": "havorang|голубой|light blue",
  "#1d2a44": "toʻq koʻk|темно-синий|тёмно-синий|navy",
  "#6f4a8e": "binafsha|фиолетовый|purple|violet",
  "#c9a24a": "tilla|oltin|золотой|gold",
  "#c4c7ca": "kumush|серебристый|silver",
  // A camouflage, in patches.
  "radial-gradient(circle at 30% 35%, #2f3a24 0 18%, transparent 19%), radial-gradient(circle at 72% 62%, #7b5a3a 0 20%, transparent 21%), radial-gradient(circle at 40% 80%, #8fa05a 0 16%, transparent 17%), #5f7040": "oʻrmon|kamuflyaj|камуфляж|camo|woodland",
};
const PAINT = new Map(Object.entries(COLOURS).flatMap(([paint, words]) => words.split("|").map((word) => [fold(word), paint] as const)));
export const colourOf = (value: string): string | null => PAINT.get(fold(value)) ?? null;

/** The address's picks by the list's own names: "o.rang" is its "Rang", and a trait asked for as a tag is a choice. */
export function fitPicks(state: FilterState, items: FilterItem[]): FilterState {
  const names = new Map(items.flatMap((i) => i.options.map((g) => [fold(g.name), g.name] as const)));
  const options: Record<string, string[]> = {};
  const add = (name: string, values: string[]) => {
    const own = names.get(fold(name)) ?? name;
    options[own] = [...new Set([...(options[own] ?? []), ...values])];
  };
  for (const [name, values] of Object.entries(state.options)) add(name, values);
  for (const tag of state.tag) {
    const trait = traitOf(tag);
    if (trait) add(trait.name, [trait.value]);
  }
  return { ...state, tag: state.tag.filter((tag) => !traitOf(tag)), options };
}

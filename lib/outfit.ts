// Which of a shop's goods can be worn together (Libos's outfit builder,
// app/components/soha/looks/libos-outfit.tsx). A shop's data has no "outfit"
// and no garment kind, so the kind is read from the product's own name, or
// from its category's. What is not plainly one kind is left out, and with no
// upper and lower garment to pair there is no outfit: nothing is guessed.

import { stockOf } from "./stock";

export type OutfitPart = "upper" | "lower" | "feet";
export const OUTFIT_PARTS: readonly OutfitPart[] = ["upper", "lower", "feet"];
export type Outfit<T> = Record<OutfitPart, T[]>;

/** At most this many garments to swipe through in one row. */
const ROW = 8;

// Beginnings of words, in Uzbek (both scripts), Russian and English, with the
// apostrophes taken out. `$` ends a word that is too short to be a beginning.
const KINDS: Record<OutfitPart, string[]> = {
  upper: [
    "koylak", "куйлак", "кўйлак", "bluz", "блуз", "futbolk", "футболк", "mayka", "майка", "майки", "svit", "свит", "jemper", "джемпер",
    "kofta", "кофт", "kardigan", "кардиган", "xudi", "hudi", "худи", "tolstovk", "толстовк", "rubashk", "рубаш", "pidjak", "пиджак",
    "jaket", "жакет", "kurtk", "куртк", "palto", "пальто", "trench", "тренч", "plash", "плащ", "jilet", "жилет", "polo$", "поло$",
    "top$", "toplar", "топ$", "топы$", "vodolazk", "водолазк", "longsliv", "лонгслив", "shirt", "tshirt", "blouse", "sweater",
    "hoodie", "jacket", "coat", "cardigan", "blazer",
  ],
  lower: [
    "shim$", "shimi$", "shimlar", "шим$", "шими$", "шимлар", "yubka", "юбк", "jinsi", "жинси", "джинс", "bryuk", "брюк", "shorti", "shortik", "шорт",
    "legins", "леггинс", "легинс", "losin", "лосин", "jogger", "djogger", "джоггер", "trouser", "pants", "jeans", "skirt", "shorts",
    "leggings",
  ],
  feet: [
    "poyabzal", "poyafzal", "пойабзал", "оёқ", "krossovk", "кроссов", "tufli", "туфл", "botink", "ботин", "etik$", "etiklar", "этик", "sapog",
    "сапог", "loafer", "лофер", "baletk", "балетк", "kedi$", "kedilar", "кеды", "sandal", "сандал", "shippak", "shoe", "sneaker",
    "boots", "обувь",
  ],
};

// "Koʻylak" is a shirt and a dress alike. One said to be long is a dress, which
// goes over nothing; a plain one stands after the garments that are surely tops.
const SHIRT_OR_DRESS = ["koylak", "куйлак", "кўйлак"];
const LONG = ["midi", "миди", "maxi", "maksi", "макси", "uzun$", "узун$", "kechki", "кечки", "oqshom", "bazm"];

/** Whose clothes: two garments named for different people are never paired. */
const WEARERS: Record<string, string[]> = {
  women: ["ayol", "аёл", "xotin", "женск", "женщин", "women", "ladies"],
  men: ["erkak", "эркак", "мужск", "мужчин", "men$", "mens$"],
  children: ["bola", "бола", "qiz$", "qizlar", "qizcha", "қиз$", "қизлар", "қизча", "ogil", "ўғил", "chaqaloq", "детск", "детей", "девоч", "мальчик", "kids", "girls", "boys", "baby"],
};

const words = (text: string) =>
  text
    .toLowerCase()
    .replace(/[ʻʼ'‘’`´]/g, "")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

const starts = (list: string[], stems: string[]) =>
  list.some((w) => stems.some((s) => (s.endsWith("$") ? w === s.slice(0, -1) : w.startsWith(s))));

/** The one kind a text names; null when it names none or several ("koʻylak va shim"). */
export function partOf(text: string): OutfitPart | null {
  const list = words(text);
  if (starts(list, SHIRT_OR_DRESS) && starts(list, LONG)) return null;
  const named = OUTFIT_PARTS.filter((part) => starts(list, KINDS[part]));
  return named.length === 1 ? named[0] : null;
}

function wearerOf(text: string): string {
  const list = words(text);
  return Object.keys(WEARERS).find((who) => starts(list, WEARERS[who])) ?? "";
}

type Wearable = {
  id: string;
  name: string;
  price: number;
  image?: string;
  quantity: number;
  quantityType: string | null;
  preorder?: boolean;
  categoryId?: string | null;
};

/**
 * The goods to pair, by kind, in the order given: each with a photo and a
 * price, and in stock. Goods named for one wearer stay together; of several
 * such groups the one with the most to pair is taken. Null without at least
 * one upper and one lower garment, and when there is only one pair to see.
 */
export function outfitOf<T extends Wearable>(products: T[], categories: { id: string; name: string }[]): Outfit<T> | null {
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));
  const groups = new Map<string, Outfit<T>>();
  const seen = new Set<string>();
  for (const p of products) {
    if (seen.has(p.id) || !p.image || p.price <= 0 || p.quantityType === "kg" || stockOf(p.quantity, p.preorder).soldOut) continue;
    seen.add(p.id);
    const shelf = (p.categoryId && categoryName.get(p.categoryId)) || "";
    // A name of several kinds ("koʻylak va shim") is a set already: its category does not decide.
    const part = partOf(p.name) ?? (OUTFIT_PARTS.some((k) => starts(words(p.name), KINDS[k])) ? null : partOf(shelf));
    if (!part) continue;
    const who = wearerOf(p.name) || wearerOf(shelf);
    const group = groups.get(who) ?? { upper: [], lower: [], feet: [] };
    groups.set(who, group);
    group[part].push(p);
  }
  const pairs = (o: Outfit<T>) => o.upper.length * o.lower.length;
  const best = [...groups.values()].sort((a, b) => pairs(b) - pairs(a))[0];
  if (!best || pairs(best) < 2) return null;
  const maybeDress = (p: T) => Number(starts(words(`${p.name} ${categoryName.get(p.categoryId ?? "") ?? ""}`), SHIRT_OR_DRESS));
  return {
    upper: best.upper.sort((a, b) => maybeDress(a) - maybeDress(b)).slice(0, ROW),
    lower: best.lower.slice(0, ROW),
    feet: best.feet.slice(0, ROW),
  };
}

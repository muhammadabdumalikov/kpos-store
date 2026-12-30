import type { SampleItem, ThemeSample } from "../theme-samples";

// The Katalog menu of the sample shop (the owner's preview only). The third
// group's tags are what the goods' own names say; the first group's tags and
// their pictures come from ./shabnam-catalog.

const IN_NAME: [RegExp, string][] = [
  [/argan/i, "Argan moyi"],
  [/\bshi moy/i, "Shi moyi"],
  [/qahrabo/i, "Qahrabo"],
];

const withNamed = (p: SampleItem): SampleItem => {
  const more = IN_NAME.flatMap(([test, tag]) => (test.test(p.name) ? [tag] : []));
  return more.length > 0 ? { ...p, tags: [...(p.tags ?? []), ...more] } : p;
};

const SKIN = "Teri turi boʻyicha";
const NEED = "Ehtiyoj boʻyicha";
const MADE_OF = "Tarkib boʻyicha";
const CHOSEN = "Tanlangan mahsulotlar";

export function dressMenu(shop: ThemeSample): ThemeSample {
  return {
    ...shop,
    products: shop.products?.map(withNamed),
    sections: {
      catalogMenu: {
        items: [
          { group: SKIN, tag: "Quruq teri", picture: "look-2.webp" },
          { group: SKIN, tag: "Yogʻli teri", picture: "look-3.webp" },
          { group: SKIN, tag: "Sezgir teri", picture: "look-1.webp" },
          ...["sample-c3", "sample-c1", "sample-c2", "sample-c5"].map((category) => ({ group: NEED, category })),
          ...IN_NAME.map(([, tag]) => ({ group: MADE_OF, tag })),
          ...[2, 14, 10, 102, 64, 74, 57, 32].map((n) => ({ group: CHOSEN, product: `sample-${n}` })),
        ],
      },
      ...shop.sections,
    },
  };
}

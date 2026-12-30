import type { SampleItem, ThemeSample } from "../theme-samples";

// What the catalogue shows beside the names and photos of ./chinni: a
// category's words, brands, tags, sizes, facts to compare. Invented for the
// owner's preview, so the words say what goes there and claim nothing about the
// goods. A sample that has its own is left as it is.

const BRANDS = ["Brend A", "Brend B", "Brend V"];
const KINDS = ["Qozon va tova", "Pishirish qolipi", "Texnika", "Idish", "Anjom", "Mato", "Qozon va tova", "Sovgʻa"];
const POTS = [0, 6];
/** The goods before this one stand on the home page: their cards stay as they are there. */
const HOME = 18;
const FACTS = [
  { title: "Plita turi", text: "Shu qatorda mahsulot qaysi plitaga mosligini yozasiz" },
  { title: "Yuvish", text: "Shu qatorda qanday yuvilishini yozasiz" },
];
const ABOUT = "Mahsulot tavsifi shu yerda chiqadi: u nima, nima uchun va nimadan yasalgan. Tavsifni mahsulot kartasida yozasiz; roʻyxat koʻrinishida uning birinchi uch qatori koʻrinadi.";

const dress = (p: SampleItem, i: number): SampleItem => ({
  about: ABOUT,
  brand: BRANDS[i % 3],
  tags: [p.name.startsWith("Tova") || p.name.endsWith("tova") ? "Tova" : KINDS[p.in]],
  ...(i >= HOME && POTS.includes(p.in) && i % 2 === 1 && !p.sizes ? { sizes: i % 4 === 1 ? ["20 sm", "24 sm"] : ["24 sm", "28 sm"] } : {}),
  ...(i === 20 || i === 30 ? { out: true } : {}),
  // Not everyone's are filled, as in a real shop.
  ...(i % 3 !== 1 ? { page: { facts: i % 2 === 0 ? FACTS : FACTS.slice(0, 1) } } : {}),
  ...p,
});

export function dressChinni(shop: ThemeSample): ThemeSample {
  return {
    ...shop,
    categories: shop.categories?.map((c) => ({ about: `«${c.name}» boʻlimining taʼrifi shu yerda chiqadi. Boʻlimda nima borligini bir-ikki gapda yozing.`, ...c })),
    products: shop.products?.map(dress),
    sections: { catalogFilters: { tagsName: "Mahsulot turi" }, ...shop.sections },
  };
}

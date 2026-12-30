import type { SampleItem, ThemeSample } from "../theme-samples";

// What the catalogue shows beside the names and photos of ./shabnam: brands,
// tags, sizes, descriptions, a category's words, the blocks under the list.
// Invented for the owner's preview, so the words say what goes there and claim
// nothing about the goods. A sample that has its own is left as it is.

const BRANDS = ["Brend A", "Brend B", "Brend V"];
const NEEDS = ["Sezgir teri", "Quruq teri", "Yogʻli teri"];
const TAGS = ["Kundalik", "Kechki", "Safar uchun", "Sovgʻaga"];
const ABOUT =
  "Mahsulot tavsifi shu yerda chiqadi: u nima, kimga moʻljallangan va qanday ishlatiladi.\nTavsifni mahsulot kartasida yozasiz; roʻyxat koʻrinishida uning birinchi uch qatori koʻrinadi, toʻliq matn esa mahsulot sahifasida turadi.";
const CLEANSING = 4;
/** The goods before this one stand on the home page: their cards stay as they are there. */
const HOME = 27;

function dress(p: SampleItem, i: number): SampleItem {
  const listed = p.in === CLEANSING && i >= HOME;
  return {
    about: ABOUT,
    brand: BRANDS[i % 3],
    tags: [NEEDS[(i + p.in) % 3], ...(i % 4 === 0 ? [NEEDS[(i + p.in + 1) % 3]] : []), TAGS[i % 4]],
    ...(listed && i % 2 === 0 && !p.sizes && !p.colours ? { options: [{ name: "Hajmi", values: i % 4 === 0 ? ["100 ml", "200 ml"] : ["50 ml", "100 ml", "200 ml"] }] } : {}),
    ...(listed && i % 10 === 0 ? { out: true } : {}),
    ...p,
  };
}

export function dressCatalog(shop: ThemeSample): ThemeSample {
  return {
    ...shop,
    categories: shop.categories?.map((c, i) => ({
      about: `«${c.name}» boʻlimining taʼrifi shu yerda chiqadi. Boʻlimda nima borligini va tanlashda nimaga eʼtibor berishni ikki-uch gapda yozing.`,
      ...(i === CLEANSING ? { banner: "cat-banner.webp" } : {}),
      ...c,
    })),
    products: shop.products?.map(dress),
    sections: {
      catalogFilters: { pictures: NEEDS.map((value, i) => ({ value, title: value, picture: `look-${i + 1}.webp` })) },
      catalogFeature: {
        title: "Siz uchun tanlandi",
        text: "Katta surat va yoniga oltitagacha mahsulotni oʻzingiz tanlaysiz.",
        picture: "c1.webp",
        link: { type: "category", value: "sample-c1" },
        products: ["sample-11", "sample-2", "sample-9", "sample-14", "sample-16", "sample-22"].map((product) => ({ product })),
      },
      catalogPerks: {
        items: [
          { icon: "leaf", title: "Birinchi afzallik", text: "Doʻkoningizning kuchli tomonini bir-ikki gapda yozing." },
          { icon: "drop", title: "Ikkinchi afzallik", text: "Faqat oʻzingiz tasdiqlay oladigan gapni yozing." },
          { icon: "flower", title: "Uchinchi afzallik", text: "Belgini roʻyxatdan tanlaysiz, matn oʻzingizniki." },
        ],
      },
      ...shop.sections,
    },
  };
}

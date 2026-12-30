import type { SampleItem, ThemeSample } from "../theme-samples";
import { chinniTale } from "./chinni-hikoya";
import { chinniKettle, chinniProductSections } from "./chinni-mahsulot";
import { house } from "./goods";

// Invented for the owner's preview, so the words say what goes there and claim nothing about the goods.
const BRANDS = ["Brend A", "Brend B", "Brend V"];
const FACTS = [
  { title: "Quvvati", text: "Shu qatorda mahsulotning quvvatini yozasiz" },
  { title: "Tozalash", text: "Shu qatorda qanday tozalanishini yozasiz" },
];
const ABOUT = "Mahsulot tavsifi shu yerda chiqadi: u nima, nima uchun va nimadan yasalgan. Tavsifni mahsulot kartasida yozasiz; roʻyxat koʻrinishida uning birinchi uch qatori koʻrinadi.";

const categories = [
  { name: "Oshxona texnikasi", photo: house("kitchen"), about: "«Oshxona texnikasi» boʻlimining taʼrifi shu yerda chiqadi. Boʻlimda nima borligini bir-ikki gapda yozing." },
  { name: "Uy tozaligi", photo: house("rug"), about: "«Uy tozaligi» boʻlimining taʼrifi shu yerda chiqadi." },
  { name: "Parvarish", photo: house("vanity"), about: "«Parvarish» boʻlimining taʼrifi shu yerda chiqadi." },
];

const goods: SampleItem[] = [
  { name: "Elektr choynak, toʻq yashil", price: 590_000, in: 0, photos: [house("item-kettle")], popular: true, ...chinniKettle },
  { name: "Avtomatik kofe mashinasi", price: 7_490_000, in: 0, photos: [house("item-coffee"), house("kitchen")], isNew: true },
  { name: "Robot changyutgich, oq", price: 2_890_000, old: 3_400_000, in: 1, photos: [house("item-robot"), house("rug")] },
  { name: "Simsiz changyutgich", price: 3_290_000, in: 1, photos: [house("item-stick"), house("parquet")] },
  { name: "Soch quritgich, bej", price: 890_000, old: 1_050_000, in: 2, photos: [house("item-dryer"), house("vanity")] },
  { name: "Havo tozalagich", price: 1_990_000, in: 1, photos: [house("item-air")] },
];

export const chinni: ThemeSample = {
  cover: house("kitchen"),
  categories,
  // Not everyone's facts are filled, as in a real shop.
  products: goods.map((p, i) => ({ about: ABOUT, brand: BRANDS[i % 3], tags: [categories[p.in].name], ...(i % 3 !== 1 ? { page: { facts: i % 2 === 0 ? FACTS : FACTS.slice(0, 1) } } : {}), ...p })),
  // What the owner would put in the look's sections (lib/theme-sections).
  sections: {
    catalogFilters: { tagsName: "Mahsulot turi" },
    ...chinniProductSections,
    ...chinniTale,
    // Without a date the sample counts to a made-up moment and says "Demo muddat".
    sale: {},
    // Per cent of the picture: the coffee machine.
    look: { picture: house("kitchen"), dots: [{ x: 67, y: 62, product: "sample-2" }] },
  },
  places: { "slide-2": house("vanity"), "slide-3": house("rug"), about: house("parquet") },
};

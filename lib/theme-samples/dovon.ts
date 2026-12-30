import type { SampleItem, ThemeSample } from "../theme-samples";
import { dovonPack, dovonPageSections } from "./dovon-mahsulot";
import { dovonSections } from "./dovon-sections";

const ABOUT = [
  "Mustahkam matodan tikilgan, uzoq yoʻlga moʻljallangan ryukzak. Yon tasmalariga qoʻshimcha choʻntak taqiladi.",
  "Safar va sport uchun keng sumka. Qoʻlda yoki yelkada koʻtariladi.",
  "Ryukzak va sumkalarga qoʻshimcha buyum.",
];

/** The colour and the size a sample's name ends in ("Ryukzak 20 l, yashil"), as the tags the catalogue filters by. */
const withTraits = (goods: SampleItem[]): SampleItem[] =>
  goods.map((p) => {
    const colour = p.name.match(/, (yashil|qora|jigarrang|oʻrmon)$/)?.[1];
    const size = p.name.match(/ (\d+ l)(,|$)/)?.[1];
    const tags = [colour && `Rang: ${colour[0].toUpperCase()}${colour.slice(1)}`, size && `Hajmi: ${size}`].filter((x) => typeof x === "string");
    return tags.length > 0 ? { ...p, tags } : p;
  });

export const dovon: ThemeSample = {
  cover: "cover.webp",
  coverVideo: "duffel.mp4",
  categories: [
    { name: "Ryukzaklar", photo: "c1.webp" },
    { name: "Sumkalar", photo: "c2.webp" },
    { name: "Oshxona", photo: "c3.webp" },
    { name: "Aksessuarlar", photo: "c4.webp" },
  ],
  products: withTraits([
    { name: "Ryukzak 20 l, yashil", price: 1_850_000, in: 0, photos: ["p1-1.webp", "p1-2.webp"], old: 2_313_000, about: ABOUT[0] },
    { name: "Ryukzak 30 l", price: 3_070_000, in: 0, photos: ["p2-1.webp", "p1-2.webp", "p2-3.webp", "p2-4.webp"], isNew: true, popular: true, about: ABOUT[0], ...dovonPack },
    { name: "Ryukzak 55 l, yashil", price: 4_920_000, in: 0, photos: ["p3-1.webp", "p3-2.webp"], about: ABOUT[0] },
    { name: "Ryukzak 70 l, yashil", price: 7_380_000, in: 0, photos: ["p4-1.webp", "p4-2.webp", "p4-3.webp", "p4-4.webp", "p4-5.webp", "p4-6.webp", "p4-7.webp"], popular: true, about: ABOUT[0] },
    { name: "Kunlik ryukzak, yashil", price: 860_000, in: 0, photos: ["p5-1.webp"], about: ABOUT[0] },
    { name: "Kunlik ryukzak, qora", price: 860_000, in: 0, photos: ["p6-1.webp"], isNew: true, about: ABOUT[0] },
    { name: "Kunlik ryukzak, oʻrmon", price: 860_000, in: 0, photos: ["p7-1.webp"], about: ABOUT[0] },
    { name: "Ryukzak 55 l, jigarrang", price: 4_920_000, in: 0, photos: ["p8-1.webp"], about: ABOUT[0] },
    { name: "Ryukzak 55 l, qora", price: 4_920_000, in: 0, photos: ["p9-1.webp", "p2-4.webp"], about: ABOUT[0] },
    { name: "Ryukzak 55 l, oʻrmon", price: 4_920_000, in: 0, photos: ["p10-1.webp"], about: ABOUT[0] },
    { name: "Ryukzak 30 l, jigarrang", price: 3_070_000, in: 0, photos: ["p11-1.webp"], about: ABOUT[0] },
    { name: "Ryukzak 30 l, qora", price: 3_070_000, in: 0, photos: ["p12-1.webp", "p2-3.webp"], about: ABOUT[0] },
    { name: "Ryukzak 30 l, oʻrmon", price: 3_070_000, in: 0, photos: ["p13-1.webp"], about: ABOUT[0] },
    { name: "Ryukzak 20 l, qora", price: 1_850_000, in: 0, photos: ["p14-1.webp"], old: 2_313_000, about: ABOUT[0] },
    { name: "Ryukzak 20 l, jigarrang", price: 1_850_000, in: 0, photos: ["p15-1.webp", "p1-2.webp"], old: 2_313_000, about: ABOUT[0] },
    { name: "Ryukzak 20 l, oʻrmon", price: 1_850_000, in: 0, photos: ["p16-1.webp"], old: 2_313_000, popular: true, about: ABOUT[0] },
    { name: "Sumka 30 l, qora", price: 2_220_000, in: 1, photos: ["p17-1.webp"], about: ABOUT[1] },
    { name: "Sumka 30 l, yashil", price: 2_220_000, in: 1, photos: ["p18-1.webp"], about: ABOUT[1] },
    { name: "Sumka 50 l, qora", price: 2_590_000, in: 1, photos: ["p19-1.webp"], about: ABOUT[1] },
    { name: "Sumka 50 l, yashil", price: 2_590_000, in: 1, photos: ["p20-1.webp"], about: ABOUT[1] },
    { name: "Sumka 80 l, qora", price: 3_080_000, in: 1, photos: ["p21-1.webp"], about: ABOUT[1] },
    { name: "Sumka 80 l, yashil", price: 3_080_000, in: 1, photos: ["p22-1.webp"], about: ABOUT[1] },
    { name: "Yelka tasmasi, qora", price: 500_000, in: 1, photos: ["p23-1.webp"], about: ABOUT[2] },
    { name: "Yelka tasmasi, yashil", price: 500_000, in: 1, photos: ["p24-1.webp"], about: ABOUT[2] },
    { name: "Yon choʻntak 4 l, qora", price: 500_000, in: 3, photos: ["p25-1.webp"], about: ABOUT[2] },
    { name: "Yon choʻntak 4 l, yashil", price: 500_000, in: 3, photos: ["p26-1.webp"], about: ABOUT[2] },
    { name: "Mayda buyum xaltasi", price: 230_000, in: 3, photos: ["p27-1.webp"], about: ABOUT[2] },
    { name: "Ryukzak yopqichi, S", price: 390_000, in: 3, photos: ["p28-1.webp"], about: ABOUT[2] },
    { name: "Suv idishi xaltasi", price: 420_000, in: 3, photos: ["p29-1.webp"], about: ABOUT[2] },
    { name: "Belkurak xaltasi", price: 360_000, in: 3, photos: ["p30-1.webp"], about: ABOUT[2] },
    { name: "Uyqu gilamchasi", price: 310_000, in: 3, photos: ["p31-1.webp"], about: ABOUT[2] },
    { name: "Yamoq, yashil", price: 90_000, in: 3, photos: ["p32-1.webp"], about: ABOUT[2] },
    { name: "Yotiq xalta S, yashil", price: 450_000, in: 3, photos: ["p33-1.webp"], about: ABOUT[2] },
    { name: "Kichik xalta, yashil", price: 330_000, in: 3, photos: ["p34-1.webp"], about: ABOUT[2] },
    { name: "Xalta S, qora", price: 400_000, in: 3, out: true, photos: ["p35-1.webp"], about: ABOUT[2] },
    { name: "Rezina tasma", price: 150_000, in: 3, out: true, photos: ["p36-1.webp"], about: ABOUT[2] },
    { name: "Bel kamari, XL", price: 980_000, in: 3, photos: ["p37-1.webp"], about: ABOUT[2] },
  ]),
  places: {
    "feature": "feature.webp",
    "look": "look.webp",
    "banner": "banner.webp",
    "wide-1": "wide-1.webp",
    "wide-2": "wide-2.webp",
    "feature-list": "feature-list.webp",
    "story": "story.webp",
    "after-1": "p4-6.webp",
    "after-2": "wide-2.webp",
    "after-3": "story.webp",
    "band": "p4-7.webp",
  },
  sections: { ...dovonSections, ...dovonPageSections },
};

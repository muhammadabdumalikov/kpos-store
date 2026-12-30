import type { SampleItem } from "../theme-samples";

// Sample content of Dovon's product page, for the owner's preview only; the
// page marks every block of it. The figures are those of the pictured
// backpack: its maker gives 30 litres. The demo it was taken from says 55 in
// one place, which is another model, so that figure is not here. Where the
// real thing would be a promise, the sample says what the shop writes there.

const goods = (...n: number[]) => n.map((i) => ({ product: `sample-${i}` }));

export const dovonPack: Pick<SampleItem, "colours" | "colourPhotos" | "page"> = {
  colours: ["Yashil", "Jigarrang", "Qora", "Oʻrmon"],
  colourPhotos: ["p2-1.webp", "p11-1.webp", "p12-1.webp", "p13-1.webp"],
  page: {
    folds: [
      { title: "Asosiy xususiyatlari", text: "Hajmi 30 litr\nYumshoq yelka tasmalari va koʻkrak tasmasi\nYumshoq bel tasmasi\nKoʻtariladigan qopqoq va yon tomondan ochiladigan zanjir\nQopqoq ichida zanjirli choʻntak\nSuv idishi uchun ichki boʻlim\nYon tomondan siqadigan tasmalar" },
      { title: "Texnik maʼlumot", text: "Vazni: 1,75 kg\nOʻlchami: 25 × 52 × 17 sm\nAsosiy mato: 1000D Cordura\nTasmalari: polyester" },
      { title: "Chidamliligi", text: "Bu yerda mato va tikuv haqida yozing. Faqat hujjat yoki sinov bilan isbotlay oladigan gaplarni kiriting." },
    ],
    facts: [
      { title: "Hajmi", text: "30 l\nAsosiy boʻlim va qopqoq choʻntagi bilan birga. Yon choʻntaklar taqilsa, joy koʻpayadi." },
      { title: "Vazni", text: "1,75 kg\nBoʻsh holatda, qoʻshimcha choʻntaklarsiz." },
      { title: "Oʻlchami", text: "25 × 52 × 17 sm\nEni, boʻyi va chuqurligi." },
      { title: "Matosi", text: "1000D Cordura\nTasmalari polyesterdan." },
    ],
    stories: [
      { title: "Suv idishi naychasi", text: "Naycha orqa boʻlimdan chiqib, yelka tasmasi boʻylab oʻtadi.", picture: "p4-6.webp" },
      { title: "Ixcham koʻrinish", text: "Yon tasmalar tortilsa, toʻlmagan ryukzak ham yigʻiq turadi.", picture: "wide-2.webp" },
      { title: "Qoʻshimcha joy", text: "Yon tasmalarga choʻntak, pastiga gilamcha taqiladi.", picture: "story.webp" },
      { title: "Oʻzingizga moslang", text: "Old va yon tasmalarga choʻntak va mayda buyumlar taqiladi. Bugungi yoʻlga keragini taqib, qolganini uyda qoldirsa boʻladi.\n\nBu yerda mahsulotingizning bitta qulayligini rasm bilan batafsil yozing.", picture: "p1-2.webp" },
    ],
    together: goods(26, 33, 27),
    familyTitle: "Hajmini tanlang",
    familyText: "Shu ryukzakning toʻrt xil hajmi bor: 20 litrdan 70 litrgacha.",
    family: goods(1, 2, 3, 4),
    addonsTitle: "Qoʻshimchalarni tanlang",
    addonsText: "Ryukzakka taqiladigan choʻntak va buyumlar.",
    addons: goods(26, 33, 27, 34, 28, 29, 30, 31, 35, 36, 37),
  },
};

/** The shop's own sections of the product page. */
export const dovonPageSections: Record<string, object> = {
  productFolds: { items: [{ title: "Yetkazish va qaytarish", text: "Bu yerda yetkazish muddati, narxi va qaytarish shartlaringizni yozing. Matn barcha mahsulotlarda koʻrinadi." }] },
};

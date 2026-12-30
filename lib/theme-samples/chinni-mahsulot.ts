import type { SampleItem } from "../theme-samples";

// The sample words of Chinni's product page. They say what to write there;
// nothing here is a promise, a review or a fact about the goods.

/** The yellow pan, whose page the owner opens first. */
export const chinniPan: Pick<SampleItem, "colours" | "about" | "page"> = {
  colours: ["Sariq", "Nofarmon", "Krem", "Yashil"],
  about:
    "Bu yerda mahsulotning qisqa taʼrifi turadi: u nima uchun kerak, nechta odamga yetadi va nimasi bilan ajralib turadi. Uch-toʻrt gap yetarli, uzunroq matnning qolgani «Koʻproq» tugmasi ortida ochiladi. Oʻlcham va material kabi aniq maʼlumotni pastdagi ochiladigan boʻlimlarga yozing.",
  page: {
    perks: [
      { icon: "fire", text: "Issiqqa chidamliligi" },
      { icon: "clean", text: "Yuvish usuli" },
      { icon: "shield", text: "Kafolat muddati" },
      { icon: "layers", text: "Materiali" },
    ],
    videos: [{ picture: "video-1.webp" }, { picture: "video-2.webp" }, { picture: "video-3.webp" }, { picture: "video-4.webp" }],
    folds: [
      { title: "Mahsulot xususiyatlari", text: "Materiali, qoplamasi, qaysi plitalarga mosligi va toʻplamga nimalar kirishini yozing." },
      { title: "Oʻlchami va sigʻimi", text: "Diametri, balandligi, hajmi va ogʻirligini raqam bilan yozing." },
      { title: "Parvarishi", text: "Yuvish, quritish va saqlash boʻyicha maslahatingizni yozing." },
    ],
    together: [{ product: "sample-20" }, { product: "sample-30" }, { product: "sample-22" }],
    storiesText: "Har bir rasmga bitta afzallikni bogʻlang: sarlavha qisqa, izoh bir-ikki gap boʻlsin.",
    stories: [
      { title: "Birinchi afzallik", text: "Mahsulot ishlatilayotgan rasmni qoʻying va nimasi qulayligini tushuntiring.", picture: "karta-1.webp" },
      { title: "Qopqogʻi haqida", text: "Yaqindan olingan rasm bilan bitta qismini koʻrsating.", picture: "karta-2.webp" },
      { title: "Pishirish jarayoni", text: "Qanday taomlarga mosligini oʻz tajribangizdan yozing.", picture: "karta-3.webp" },
      { title: "Dasturxonda", text: "Tayyor taom bilan dasturxondagi koʻrinishini koʻrsating.", picture: "karta-4.webp" },
    ],
    partsPicture: "qismlar.webp",
    parts: [
      { x: 28, y: 29, title: "Qopqoq", text: "Qopqoqning materiali va vazifasini yozing." },
      { x: 76.5, y: 35.5, title: "Qoshiq", text: "Toʻplamga kiradigan buyumni ayting." },
      { x: 62, y: 63.5, title: "Ichki yuzasi", text: "Qoplamasi va uni qanday yuvish kerakligini yozing." },
      { x: 35.5, y: 75.5, title: "Korpusi", text: "Nimadan yasalgani va qalinligini yozing." },
    ],
  },
};

/** What the shop writes once for every product (lib/theme-sections). */
export const chinniPanSections: Record<string, object> = {
  productPanel: { stock: true, terms: [{ icon: "back", text: "Qaytarish shartingizni shu yerga yozing" }] },
  cooking: {
    title: "Bitta idish, har xil pishirish usuli",
    items: [
      { picture: "usul-1.webp", name: "Dimlash", link: { type: "category", value: "sample-c1" } },
      { picture: "usul-2.webp", name: "Qovurish", link: { type: "category", value: "sample-c1" } },
      { picture: "usul-3.webp", name: "Qaynatish", link: { type: "category", value: "sample-c7" } },
      { picture: "usul-4.webp", name: "Aralashtirib qovurish", link: { type: "category", value: "sample-c1" } },
      { picture: "usul-5.webp", name: "Pechda pishirish", link: { type: "category", value: "sample-c2" } },
      { picture: "usul-6.webp", name: "Tovada tayyorlash", link: { type: "category", value: "sample-c1" } },
      { picture: "usul-7.webp", name: "Dasturxonga tortish", link: { type: "category", value: "sample-c4" } },
    ],
  },
  productBanner: {
    picture: "about.webp",
    title: "Idishlaringiz haqida bir gap",
    text: "Bu yerda doʻkoningizdagi barcha idishlarga xos fikrni yozasiz.",
    items: [
      { title: "Materiallar", text: "Birinchi satr: idishlar nimadan yasalgan.\nIkkinchi satr: har bir yangi satr alohida belgi bilan chiqadi." },
      { title: "Ishlatish", text: "Qaysi plitalarda va qanday haroratda ishlatish mumkinligini yozing." },
      { title: "Xizmat muddati", text: "Uzoq xizmat qilishi uchun nimalarga eʼtibor berish kerakligini yozing." },
    ],
  },
};

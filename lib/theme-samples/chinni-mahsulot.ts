import type { SampleItem } from "../theme-samples";
import { house } from "./goods";

// The sample words of Chinni's product page. They say what to write there;
// nothing here is a promise, a review or a fact about the goods.

/** The kettle, the one with a page of its own content. */
export const chinniKettle: Pick<SampleItem, "about" | "page"> = {
  about:
    "Bu yerda mahsulotning qisqa taʼrifi turadi: u nima uchun kerak, nechta odamga yetadi va nimasi bilan ajralib turadi. Uch-toʻrt gap yetarli, uzunroq matnning qolgani «Koʻproq» tugmasi ortida ochiladi. Oʻlcham va material kabi aniq maʼlumotni pastdagi ochiladigan boʻlimlarga yozing.",
  page: {
    perks: [
      { icon: "fire", text: "Quvvati" },
      { icon: "clean", text: "Yuvish usuli" },
      { icon: "shield", text: "Kafolat muddati" },
      { icon: "layers", text: "Materiali" },
    ],
    folds: [
      { title: "Mahsulot xususiyatlari", text: "Materiali, quvvati va toʻplamga nimalar kirishini yozing." },
      { title: "Oʻlchami va sigʻimi", text: "Balandligi, hajmi va ogʻirligini raqam bilan yozing." },
      { title: "Parvarishi", text: "Yuvish, quritish va saqlash boʻyicha maslahatingizni yozing." },
    ],
    together: [{ product: "sample-2" }, { product: "sample-6" }],
    storiesText: "Har bir rasmga bitta afzallikni bogʻlang: sarlavha qisqa, izoh bir-ikki gap boʻlsin.",
    stories: [
      { title: "Birinchi afzallik", text: "Mahsulot ishlatilayotgan rasmni qoʻying va nimasi qulayligini tushuntiring.", picture: house("item-kettle") },
      { title: "Oshxonangizda", text: "Oshxonadagi koʻrinishini koʻrsating.", picture: house("kitchen") },
    ],
    partsPicture: house("item-kettle"),
    // Per cent of the picture.
    parts: [
      { x: 50, y: 24, title: "Qopqoq", text: "Qopqoqning materiali va qanday ochilishini yozing." },
      { x: 13, y: 35, title: "Jumrak", text: "Suv qanday quyilishini yozing." },
      { x: 86, y: 47, title: "Dasta", text: "Dasta nimadan yasalganini yozing." },
      { x: 49, y: 81, title: "Taglik", text: "Choynak taglikda qanday isitilishini yozing." },
    ],
  },
};

/** What the shop writes once for every product (lib/theme-sections). */
export const chinniProductSections: Record<string, object> = {
  productPanel: { stock: true, terms: [{ icon: "back", text: "Qaytarish shartingizni shu yerga yozing" }] },
  productBanner: {
    picture: house("parquet"),
    title: "Mahsulotlaringiz haqida bir gap",
    text: "Bu yerda doʻkoningizdagi barcha mahsulotlarga xos fikrni yozasiz.",
    items: [
      { title: "Materiallar", text: "Birinchi satr: mahsulotlar nimadan yasalgan.\nIkkinchi satr: har bir yangi satr alohida belgi bilan chiqadi." },
      { title: "Ishlatish", text: "Qanday sharoitda ishlatish mumkinligini yozing." },
      { title: "Xizmat muddati", text: "Uzoq xizmat qilishi uchun nimalarga eʼtibor berish kerakligini yozing." },
    ],
  },
};

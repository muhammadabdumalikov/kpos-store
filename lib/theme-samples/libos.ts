import type { ThemeSample } from "../theme-samples";
import { shoe, SHOE_CATEGORIES, SHOES } from "./goods";
import { libosNumbers } from "./libos-numbers";
import { libosReviews, libosStores } from "./libos-stores";

export const libos: ThemeSample = {
  cover: shoe("steps"),
  categories: SHOE_CATEGORIES,
  products: SHOES,
  banners: [{ photo: shoe("court"), title: "Kuzgi kolleksiya", text: "Har kungi yurish uchun yengil juftliklar.", button: "Koʻrish" }],
  // Nobody's facts or promises: shown under a note, until the shop writes its own.
  sections: {
    // Per cent of the picture: the raised shoe, in the middle, so that no crop loses it.
    feature: { picture: shoe("steps"), dots: [{ x: 71, y: 47, product: "sample-1" }] },
    numbers: libosNumbers,
    stores: { items: libosStores },
    reviews: { items: libosReviews },
    signup: { percent: 11, image: shoe("court") },
    productBanner: {
      picture: shoe("court"),
      title: "Yuqori sifat. Kam chiqindi",
      text: "Moda madaniyatni aks ettiradi va unga yoʻl koʻrsatadi. Bu yerda doʻkoningiz sifat haqida nima vaʼda qilishini bir-ikki gapda yozasiz.",
    },
    productFacts: {
      title: "Jamiyat va tabiat oldidagi masʼuliyat",
      text: "Moda sanoati jamiyat va tabiatga eng koʻp taʼsir qiladigan sohalardan biri.",
      items: [
        { title: "Odamlar uchun", text: "Bu yerda kiyimni kim tikishi va ularning ish sharoiti haqida yozasiz. Hozircha bu faqat joy koʻrsatuvchi matn." },
        { title: "Mahsulot uchun", text: "Bu yerda matoning tarkibi, qayerdan kelishi va kiyim qanday parvarish qilinishi haqida yozasiz. Hozircha bu faqat joy koʻrsatuvchi matn." },
        { title: "Tabiat uchun", text: "Bu yerda qadoq, qoldiq mato va chiqindini qanday kamaytirishingiz haqida yozasiz. Hozircha bu faqat joy koʻrsatuvchi matn." },
      ],
    },
    catalogBanner: {
      picture: shoe("steps"),
      title: "Modaning yangi davriga tayyorlaning",
      text: "Kam, lekin yaxshi kiyim: bu yerda doʻkoningizning asosiy fikrini bir-ikki gapda yozasiz. Katalogning har bir sahifasi ostida turadi.",
    },
    catalogPerks: {
      items: [
        { icon: "globe", title: "Yetkazib berish", text: "Qayerga va necha kunda yetkazishingizni shu yerda yozasiz" },
        { icon: "receipt", title: "Toʻlov usullari", text: "Naqd, karta yoki boʻlib toʻlash haqida shu yerda yozasiz" },
        { icon: "shield", title: "Qaytarish", text: "Almashtirish va qaytarish shartingizni shu yerda yozasiz" },
        { icon: "smile", title: "Yordam", text: "Oʻlcham tanlashda kim va qanday yordam berishini shu yerda yozasiz" },
      ],
    },
  },
};

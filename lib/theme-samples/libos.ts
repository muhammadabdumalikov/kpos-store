import type { ThemeSample } from "../theme-samples";
import { libosNumbers } from "./libos-numbers";
import { libosReviews, libosStores } from "./libos-stores";

const SIZES = ["XS", "S", "M", "L", "XL"];

// In the order of the sample's home page. The garments stand among the first
// goods, so that the outfit builder finds all seven.
export const libos: ThemeSample = {
  cover: "cover.webp",
  coverPhone: "cover-phone.webp",
  coverVideo: "cover.mp4",
  categories: [
    { name: "Liboslar", photo: "c1.webp", about: "Har kuni va bayram uchun liboslar: yengil matolar, sokin ranglar va qomatga yarashadigan bichimlar." },
    { name: "Toʻplamlar", photo: "c2.webp", about: "Birga kiyiladigan ikki qismli toʻplamlar: rangi va matosi bir-biriga mos, tanlashga vaqt ketmaydi." },
    { name: "Ustki kiyimlar", photo: "c3.webp", about: "Salqin kunlar uchun bomber va yengil ustki kiyimlar." },
    { name: "Kostyumlar", photo: "c4.webp", about: "Ish va uchrashuvlar uchun sodda, aniq bichimli kostyumlar." },
    { name: "Bluzkalar", photo: "c5.webp", about: "Bantli, tugmali va yoʻl-yoʻl bluzkalar: yubka bilan ham, shim bilan ham yarashadi." },
    { name: "Yubka va shimlar", photo: "c6.webp", about: "Mini, taxlamali va uzun yubkalar, keng va klassik shimlar." },
  ],
  products: [
    { name: "Mini libos, kulrang", price: 365_000, in: 0, photos: ["p1-1.webp", "p1-2.webp"], sizes: SIZES },
    { name: "Midi libos, moviy", price: 420_000, in: 0, photos: ["p2-1.webp", "p2-2.webp"], sizes: SIZES },
    { name: "Midi libos, oq", price: 390_000, in: 0, photos: ["p3-1.webp", "p3-2.webp"], sizes: SIZES },
    { name: "Mini libos, moviy", price: 455_000, in: 0, photos: ["p4-1.webp", "p4-2.webp"], sizes: SIZES },
    { name: "Bantli bluzka, oq", price: 265_000, in: 4, photos: ["u1.webp", "s5.webp"], sizes: SIZES },
    { name: "Tugmali bluzka, sutrang", price: 285_000, in: 4, photos: ["u2.webp"], sizes: SIZES },
    { name: "Yoʻl-yoʻl bluzka, toʻq koʻk", price: 320_000, in: 4, photos: ["u3.webp"], sizes: SIZES },
    { name: "Mini yubka, koʻmir rang", price: 265_000, in: 5, photos: ["l1.webp", "s2.webp"], sizes: SIZES },
    { name: "Taxlamali yubka, toʻq koʻk", price: 289_000, in: 5, photos: ["l2.webp"], sizes: SIZES },
    { name: "Uzun yubka, sutrang", price: 345_000, in: 5, photos: ["l3.webp"], sizes: SIZES },
    { name: "Klassik shim, bej", price: 375_000, in: 5, photos: ["l4.webp"], sizes: SIZES },
    { name: "Yelkasi bantli libos, moviy", price: 420_000, in: 0, photos: ["p5-1.webp", "p5-2.webp"], sizes: SIZES },
    { name: "Yengi hajmli libos, moviy", price: 435_000, in: 0, photos: ["p6-1.webp", "p6-2.webp"], sizes: SIZES },
    { name: "Och rang toʻplam", price: 540_000, old: 640_000, in: 1, photos: ["c3.webp"], sizes: SIZES },
    { name: "Yozgi trikotaj toʻplam", price: 480_000, old: 560_000, in: 1, photos: ["s2.webp"], sizes: SIZES },
    { name: "Toʻq koʻk toʻplam", price: 590_000, old: 690_000, in: 1, photos: ["s3.webp"], sizes: SIZES },
    { name: "Kulrang toʻplam", price: 520_000, old: 610_000, in: 1, photos: ["s4.webp"], sizes: SIZES },
    { name: "Oq bantli toʻplam", price: 560_000, old: 660_000, in: 1, photos: ["s5.webp"], sizes: SIZES },
    { name: "Koʻmir rang toʻplam", price: 530_000, in: 3, photos: ["s8.webp"], sizes: SIZES },
    { name: "Sutrang bomber", price: 900_000, in: 2, photos: ["k1-1.webp", "k1-2.webp"], sizes: SIZES, isNew: true },
    { name: "Tugmali toʻplam, moviy", price: 470_000, in: 3, photos: ["s7.webp"], sizes: SIZES },
    { name: "Yozgi toʻplam, oq", price: 550_000, in: 1, photos: ["s9.webp"], sizes: SIZES },
    // On the wide picture beside one product (looks/libos-spots.tsx).
    { name: "Marvarid sirgʻa", price: 340_000, in: 0, photos: ["e1.webp"] },
  ],
  banners: [
    { photo: "banner.webp", photoPhone: "banner-phone.webp", title: "Kuzgi kolleksiya", text: "Yengil matolar va sokin ranglar.", button: "Koʻrish" },
    { photo: "look-1.webp", title: "Yozgi lukbuk", text: "Mavsum obrazlari: yengil matolar, ochiq ranglar va har kungi sodda bichimlar.", button: "Koʻrish" },
  ],
  places: { model: "model.webp", look: "look-2.webp", feature: "c6.webp", signupCatalog: "signup-catalog.webp" },
  // Nobody's facts or promises: shown under a note, until the shop writes its own.
  sections: {
    feature: {
      picture: "c6.webp",
      dots: [
        { x: 19, y: 30, product: "sample-12" },
        { x: 49, y: 24, product: "sample-23" },
        { x: 91, y: 33, product: "sample-13" },
      ],
    },
    numbers: libosNumbers,
    stores: { items: libosStores },
    reviews: { items: libosReviews },
    signup: { percent: 11, image: "signup.webp" },
    productBanner: {
      picture: "product-banner.webp",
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
      picture: "catalog-banner.webp",
      picturePhone: "catalog-banner-phone.webp",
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

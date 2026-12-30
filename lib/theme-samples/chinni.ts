import type { ThemeSample } from "../theme-samples";
import { dressChinni } from "./chinni-catalog";
import { chinniPan, chinniPanSections } from "./chinni-mahsulot";
import { chinniTale } from "./chinni-hikoya";

export const chinni: ThemeSample = dressChinni({
  cover: "cooking.webp",
  coverPhone: "cooking-phone.webp",
  categories: [
    { name: "Qozon va tovalar", photo: "c1.webp", about: "Qaynatish, dimlash va qovurish uchun katta-kichik qozon hamda tovalar." },
    { name: "Pishirish idishlari", photo: "c2.webp", about: "Pirog, non va gʻazna uchun qolip va patnislar." },
    { name: "Oshxona texnikasi", photo: "c3.webp", about: "Toster, pech va aerogril: har kungi nonushta va kechki ovqat uchun." },
    { name: "Idish-tovoq", photo: "c4.webp", about: "Kundalik dasturxon va mehmon kutish uchun likopcha, lagan va tarelkalar." },
    { name: "Oshxona anjomlari", photo: "c5.webp", about: "Pichoq, qaychi va qoshiqlar: qoʻl ostida turadigan mayda buyumlar." },
    { name: "Sochiq va dasturxon", photo: "c6.webp", about: "Oshxona va stol uchun sochiq, salfetka va dasturxonlar." },
    { name: "Choʻyan idishlar", photo: "c7.webp", about: "Sekin pishadigan taomlar uchun ogʻir, qalin devorli idishlar." },
    { name: "Sovgʻalar", photo: "c8.webp", about: "Uy bekasiga va yangi uyga olib boriladigan buyumlar." },
  ],
  products: [
    { name: "Yassi kastryul, sariq", price: 1_600_000, in: 0, photos: ["p1-1.webp", "p1-2.webp"], ...chinniPan },
    { name: "Retro pech", price: 4_700_000, in: 2, photos: ["p2-1.webp", "p2-2.webp"], colours: ["Yashil", "Krem", "Pushti"] },
    { name: "Bugʻda pishirish savati", price: 2_100_000, in: 0, photos: ["p3-1.webp"] },
    { name: "Klassik qozon", price: 2_800_000, in: 6, photos: ["p4-1.webp", "p4-2.webp"], colours: ["Siyohrang", "Koʻk", "Krem"] },
    { name: "Likopchalar toʻplami", price: 1_400_000, in: 3, photos: ["p5-1.webp", "p5-2.webp"], isNew: true, about: "Bir-birining ichiga taxlanadigan sayoz likopchalar. Meva, non va gazak uchun." },
    { name: "Koʻk laganlar toʻplami", price: 1_900_000, in: 3, photos: ["p6-1.webp", "p6-2.webp"], about: "Toʻrt xil oʻlchamdagi koʻk lagan. Osh, salat va shirinlik uchun bir uslubda." },
    { name: "Dumaloq qozon", price: 2_200_000, in: 0, photos: ["p7-1.webp", "p7-2.webp", "p7-3.webp", "p7-4.webp", "p7-5.webp", "p7-6.webp", "p7-7.webp", "p7-8.webp"], colours: ["Olov", "Koʻk", "Qizil", "Krem", "Yashil"], old: 2_500_000, popular: true, about: "Qopqoqli dumaloq qozon. Shoʻrva, dimlama va non yopish uchun." },
    { name: "Aerogril", price: 4_080_000, in: 2, photos: ["p8-1.webp"], old: 5_100_000 },
    { name: "Kastryul, qopqoqli", price: 2_200_000, in: 0, photos: ["p9-1.webp", "p9-2.webp"], colours: ["Qizil", "Koʻk", "Olov"], old: 2_500_000, about: "Keng va sayoz kastryul, qopqogʻi bilan. Pechdan toʻgʻri dasturxonga qoʻyiladi." },
    { name: "Patnis, koʻk", price: 1_800_000, in: 1, photos: ["p10-1.webp", "p10-2.webp"], colours: ["Sariq", "Koʻk", "Yashil", "Krem"], isNew: true },
    { name: "Dumaloq qolip, qizil", price: 2_200_000, in: 1, photos: ["p11-1.webp"] },
    { name: "Keramik koʻza", price: 1_450_000, in: 7, photos: ["p12-1.webp", "p12-2.webp"] },
    { name: "Tarelka, chiziqli", price: 980_000, in: 3, photos: ["p13-1.webp"] },
    { name: "Toster", price: 1_950_000, in: 2, photos: ["p14-1.webp"] },
    { name: "Oshxona qaychisi", price: 300_000, in: 4, photos: ["p15-1.webp", "p15-2.webp"], isNew: true },
    { name: "Qoshiqlar toʻplami", price: 450_000, in: 4, photos: ["p16-1.webp", "p16-2.webp"] },
    { name: "Pichoqlar toʻplami", price: 400_000, in: 4, photos: ["p17-1.webp", "p17-2.webp"] },
    { name: "Oshxona sochigʻi", price: 180_000, in: 5, photos: ["p18-1.webp", "p18-2.webp"] },
    { name: "Chuqur qozon", price: 3_200_000, in: 6, photos: ["p19-1.webp", "p19-2.webp"] },
    { name: "Tova, qopqoqli", price: 1_900_000, in: 0, photos: ["p20-1.webp", "p20-2.webp"] },
    { name: "Tova, krem", price: 2_100_000, in: 0, photos: ["p21-1.webp"] },
    { name: "Dastali kastryul", price: 1_700_000, in: 6, photos: ["p22-1.webp"] },
    { name: "Poʻlat tova", price: 2_700_000, in: 0, photos: ["p23-1.webp", "p23-2.webp"], old: 2_950_000 },
    { name: "Poʻlat idishlar toʻplami", price: 3_200_000, in: 0, photos: ["p24-1.webp", "p24-2.webp"], old: 3_500_000 },
    { name: "Idishlar toʻplami, siyohrang", price: 1_700_000, in: 7, photos: ["p25-1.webp", "p25-2.webp"], colours: ["Siyohrang", "Olov", "Sariq"] },
    { name: "Tova, yashil, qopqoqli", price: 2_100_000, in: 0, photos: ["p26-1.webp", "p26-2.webp"], colours: ["Yashil", "Siyohrang", "Sariq", "Olov"] },
    { name: "Pishirish patnisi", price: 1_600_000, in: 1, photos: ["p27-1.webp", "p27-2.webp"], colours: ["Yashil", "Siyohrang", "Pushti", "Jigarrang"] },
    { name: "Keramik guldon", price: 2_200_000, in: 7, photos: ["p28-1.webp", "p28-2.webp"], colours: ["Havorang", "Yashil", "Pushti", "Olov"], isNew: true },
    { name: "Yassi tarelka", price: 1_800_000, in: 3, photos: ["p29-1.webp", "p29-2.webp"] },
    { name: "Qovurish tovasi", price: 2_300_000, in: 6, photos: ["p30-1.webp", "p30-2.webp"] },
    { name: "Kichik tova", price: 1_500_000, in: 0, photos: ["p31-1.webp", "p31-2.webp"] },
  ],
  // What the owner would put in the look's sections (lib/theme-sections).
  sections: { ...chinniPanSections,
    ...chinniTale,
    // Without a date the sample counts to a made-up moment and says "Demo muddat".
    sale: {},
    // Per cent of c1.webp: the casserole, the blue plate, the pale dish.
    look: {
      picture: "c1.webp",
      dots: [
        { x: 53, y: 60, product: "sample-9" },
        { x: 36.5, y: 82, product: "sample-6" },
        { x: 16.5, y: 66.5, product: "sample-5" },
      ],
    },
  },
  // Slides 2 and 3 of the slideshow, wide and for phones, and the picture behind "about the shop".
  places: {
    "slide-2": "fryer.webp",
    "slide-2-phone": "fryer-phone.webp",
    "slide-3": "table.webp",
    "slide-3-phone": "table-phone.webp",
    about: "about.webp",
  },
});

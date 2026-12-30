import type { ThemeSample } from "../theme-samples";

const SIZES = ["S", "M", "L"];

export const lavha: ThemeSample = {
  cover: "cover.webp",
  coverPhone: "cover-phone.webp",
  // The sample's own film, "Impulse home" on YouTube, over the wide collection.
  coverVideo: "youtube:kAaV5gfdsG0",
  categories: [
    { name: "Koʻylaklar", photo: "c1.webp" },
    { name: "Ustki kiyimlar", photo: "c2.webp" },
    { name: "Bluzka va toʻplamlar", photo: "c3.webp" },
    { name: "Yubka va shortilar", photo: "c4.webp" },
    { name: "Zigʻir liboslar", photo: "c5.webp" },
    { name: "Sokin ranglar", photo: "c6.webp" },
    { name: "Kundalik koʻylaklar", photo: "c7.webp" },
    { name: "Qavatma-qavat", photo: "c8.webp" },
    { name: "Tayyor obrazlar", photo: "c9.webp" },
    { name: "Mavsum tanlovi", photo: "c10.webp" },
  ],
  products: [
    { name: "Zigʻir shorti", price: 1_200_000, in: 3, photos: ["p1-1.webp", "p1-2.webp"], sizes: SIZES, old: 1_500_000 },
    { name: "Zigʻir ust koʻylak", price: 1_650_000, in: 2, photos: ["p2-1.webp", "p2-2.webp"], sizes: SIZES },
    { name: "Zigʻir midi yubka", price: 1_400_000, in: 3, photos: ["p3-1.webp", "p3-2.webp"], sizes: SIZES, isNew: true },
    { name: "Zigʻir toʻplam", price: 2_675_000, in: 2, photos: ["p4-1.webp", "p4-2.webp"], sizes: SIZES },
    { name: "Yoqasiz zigʻir koʻylak", price: 1_475_000, in: 2, photos: ["p5-1.webp", "p5-2.webp"], sizes: SIZES, old: 1_625_000 },
    { name: "Kalta palto", price: 3_575_000, in: 1, photos: ["p6-1.webp", "p6-2.webp"], sizes: SIZES },
    { name: "Yoʻgʻon toʻqilgan jemper", price: 1_850_000, in: 1, photos: ["p7-1.webp", "p7-2.webp"], sizes: SIZES },
    { name: "Paxta ust koʻylak", price: 2_050_000, in: 1, photos: ["p8-1.webp", "p8-2.webp"], sizes: SIZES },
    { name: "Keng jaket", price: 2_550_000, in: 1, photos: ["p9-1.webp", "p9-2.webp"], sizes: SIZES },
    { name: "Uzun kardigan", price: 2_350_000, in: 1, photos: ["p10-1.webp", "p10-2.webp"], sizes: SIZES },
    { name: "Trikotaj koʻylak", price: 2_050_000, in: 0, photos: ["p11-1.webp", "p11-2.webp", "p11-3.webp", "p11-4.webp"], sizes: SIZES },
    { name: "Koʻylak-xalat", price: 1_975_000, in: 0, photos: ["p12-1.webp", "p12-2.webp", "p12-3.webp", "p12-4.webp"], sizes: SIZES },
    { name: "Midi koʻylak", price: 2_100_000, in: 0, photos: ["p13-1.webp", "p13-2.webp", "p13-3.webp"], sizes: SIZES },
  ],
  banners: [{ photo: "banner.webp", title: "Yangi mavsum", text: "Kundalik kiyish uchun yumshoq bichimlar", button: "Koʻrish" }],
  places: {
    "promo-1": "promo-1.webp",
    "promo-2": "promo-2.webp",
    "journal-1": "journal-1.webp",
    "journal-2": "journal-2.webp",
  },
};

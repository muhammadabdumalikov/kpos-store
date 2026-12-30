// Sample stores and customers for Libos's last sections (looks/libos-stores.tsx),
// after the sample theme's. Nothing here is a fact: the names, addresses and
// words say themselves that they stand in for the shop's own, and they show in
// the owner's preview only, under a note, until the shop fills in the sections
// "stores" and "reviews".

export type LibosStore = {
  name: string;
  address: string;
  photo?: string;
  phone?: string;
  /** One line per day: "Dushanba: 09:00 – 20:00". */
  hours?: string;
  map?: { type: "product" | "category" | "url"; value: string };
};

export type LibosReview = { name: string; place?: string; text: string; photo?: string };

const hours = [
  "Dushanba: 09:00 – 20:00",
  "Seshanba: 09:00 – 20:00",
  "Chorshanba: 09:00 – 22:00",
  "Payshanba: 09:00 – 20:00",
  "Juma: 09:00 – 20:00",
  "Shanba: 09:00 – 22:00",
  "Yakshanba: dam olish kuni",
].join("\n");

export const libosStores: LibosStore[] = [
  { name: "Birinchi doʻkon", address: "Namuna manzil, 1-uy", photo: "store-1.webp", hours },
  { name: "Ikkinchi doʻkon", address: "Namuna manzil, 2-uy", photo: "store-2.webp", hours },
  { name: "Uchinchi doʻkon", address: "Namuna manzil, 3-uy", photo: "store-3.webp", hours },
  { name: "Toʻrtinchi doʻkon", address: "Namuna manzil, 4-uy", photo: "store-4.webp", hours },
];

export const libosReviews: LibosReview[] = [
  {
    name: "Birinchi mijoz",
    place: "Shahar nomi",
    photo: "client-1.webp",
    text: "Bu yerda mijozingizning oʻz soʻzlari turadi: buyurtma qanday kelgani, oʻlchami mos tushgani va xizmatingiz haqida yozgan ikki-uch gapi. Hozircha bu faqat joy koʻrsatuvchi matn.",
  },
  {
    name: "Ikkinchi mijoz",
    place: "Shahar nomi",
    photo: "client-2.webp",
    text: "Bu yerda mijozingizning kiyim sifati haqidagi fikri turadi: matosi, tikilishi va yuvilgandan keyingi holati. Hozircha bu faqat joy koʻrsatuvchi matn.",
  },
  {
    name: "Uchinchi mijoz",
    place: "Shahar nomi",
    photo: "client-3.webp",
    text: "Bu yerda mijozingizning rasm va haqiqiy kiyim bir xil chiqqani haqidagi fikri turadi. Hozircha bu faqat joy koʻrsatuvchi matn.",
  },
  {
    name: "Toʻrtinchi mijoz",
    place: "Shahar nomi",
    photo: "client-4.webp",
    text: "Bu yerda mijozingizning yetkazib berish va muomala haqidagi fikri turadi. Hozircha bu faqat joy koʻrsatuvchi matn.",
  },
];

import type { SampleItem } from "../theme-samples";

// The goods of the sample shops, photographed for Javon's and Xonadon's
// previews: our own pictures of things without a brand.

export const shoe = (picture: string) => `/theme-media/javon/${picture}.webp`;
export const house = (picture: string) => `/theme-media/xonadon/${picture}.webp`;

export const SHOE_CATEGORIES = [
  { name: "Kedilar", photo: shoe("steps"), about: "Har kuni kiyiladigan zamsh va charm kedilar." },
  { name: "Yugurish uchun", photo: shoe("pair-krem"), about: "Yengil, toʻrli krossovkalar." },
  { name: "Trekking", photo: shoe("pair-tun"), about: "Tagi chuqur naqshli krossovkalar." },
];

export const SHOES: SampleItem[] = [
  { name: "Toʻq koʻk zamsh kedi", price: 520_000, in: 0, photos: [shoe("pair-zamsh"), shoe("steps")], sizes: ["38", "39", "40", "41"], isNew: true },
  { name: "Krem yugurish krossovkasi", price: 690_000, in: 1, photos: [shoe("pair-krem")], sizes: ["39", "40", "41", "42", "43"], popular: true },
  { name: "Baland qoʻnjli bordo kedi", price: 610_000, old: 760_000, in: 0, photos: [shoe("pair-baland")], sizes: ["37", "38", "39", "40"] },
  { name: "Oq charm kedi, yashil tovonli", price: 580_000, in: 0, photos: [shoe("pair-kort"), shoe("court")], sizes: ["36", "37", "38", "39", "40"] },
  { name: "Qora trekking krossovkasi", price: 840_000, in: 2, photos: [shoe("pair-tun")], sizes: ["40", "41", "42", "43", "44"] },
];

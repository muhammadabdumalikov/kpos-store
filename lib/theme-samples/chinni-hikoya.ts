// Samples for Chinni's content sections (looks/chinni-tale.tsx), after the
// Gathergoods demo. Nothing here is a fact: every text says what the shop's own
// words will stand there; no paper, customer or offer is made up. Goes into
// `sections` of lib/theme-samples/chinni.ts.
export const chinniTale = {
  press: {
    title: "Biz haqimizda yozishdi",
    items: [
      { name: "Birinchi nashr", quote: "Bu yerda nashrning doʻkoningiz haqida yozgan bir-ikki gapi turadi. Hozircha bu faqat joy koʻrsatuvchi matn." },
      { name: "Ikkinchi nashr", quote: "Har bir nashrning oʻz iqtibosi boʻladi: nomi yoki logotipi bosilganda matn almashadi." },
      { name: "Uchinchi nashr", quote: "Faqat haqiqatan chop etilgan soʻzlarni yozing va maqolaga havola qoʻshing." },
      { name: "Toʻrtinchi nashr", quote: "Siz haqingizda hali yozishmagan boʻlsa, bu boʻlimni oʻchirib qoʻyish mumkin." },
    ],
  },
  care: {
    title: "Idishlaringizni asrang",
    picture: "care.webp",
    items: [
      { icon: "fire", title: "Olov va harorat", text: "Bu yerda idish qanday olovda va necha darajagacha ishlatilishi yoziladi." },
      { icon: "tools", title: "Qoshiq va kurakcha", text: "Bu yerda qaysi anjomlar qoplamaga zarar yetkazmasligi yoziladi." },
      { icon: "pot", title: "Yuvish va saqlash", text: "Bu yerda idishni qanday yuvish, quritish va taxlash yoziladi." },
    ],
  },
  reviews: {
    label: "Mijozlar hikoyasi",
    title: "Dasturxon atrofidagi lahzalar",
    text: "Bu yerda mijozlaringizning oʻz suratlari va soʻzlari turadi.",
    button: "Katalogni ochish",
    link: { type: "url", value: "/catalog" },
    items: [
      { name: "Birinchi mijoz", note: "Shahar nomi", stars: 5, picture: "review-1.webp", product: "sample-1", text: "Bu yerda mijozingiz idish haqida yozgan ikki-uch gap turadi. Hozircha bu faqat joy koʻrsatuvchi matn." },
      { name: "Ikkinchi mijoz", note: "Shahar nomi", layout: "cover", picture: "review-2.webp", product: "sample-11" },
      { name: "Uchinchi mijoz", note: "Shahar nomi", stars: 5, picture: "review-3.webp", product: "sample-9", text: "Bu yerda mijozingizning yetkazib berish yoki qadoqlash haqidagi fikri turadi. Hozircha bu faqat joy koʻrsatuvchi matn." },
      { name: "Toʻrtinchi mijoz", note: "Shahar nomi", layout: "cover", picture: "review-4.webp", product: "sample-30" },
      { name: "Beshinchi mijoz", note: "Shahar nomi", stars: 4, picture: "review-5.webp", product: "sample-10", text: "Bu yerda mijozingizning idishdan bir oy foydalangandan keyingi fikri turadi. Hozircha bu faqat joy koʻrsatuvchi matn." },
    ],
  },
  gallery: {
    title: "Instagram sahifamiz",
    items: [{ picture: "gram-1.webp" }, { picture: "gram-2.webp" }, { picture: "gram-3.webp" }, { picture: "gram-4.webp" }, { picture: "gram-5.webp" }],
  },
  newsletter: { title: "Yangiliklardan xabardor boʻling", text: "Yangi idishlar haqida birinchi boʻlib bilib oling." },
};

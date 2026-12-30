// Samples for Shabnam's last sections (looks/shabnam-tale.tsx), after the
// Eurus demo. Nothing here is a fact: every text says what the shop's own words
// will stand there, no customer and no offer is made up. Goes into
// `sections` of lib/theme-samples/shabnam.ts.
export const shabnamTale = {
  founder: {
    picture: "faq.webp",
    items: [
      {
        label: "Asoschidan",
        title: "Doʻkoningiz qanday boshlangan",
        text: "Bu yerda doʻkon asoschisining hikoyasi turadi: bu ishni nega boshlagani va xaridorga nima bermoqchi boʻlgani.\n\nIkkinchi xatboshida mahsulotlarni qanday tanlashingiz haqida yozishingiz mumkin. Hozircha bu faqat joy koʻrsatuvchi matn.",
        sign: "Ism Familiya, asoschi",
        button: "Katalogni ochish",
        link: { type: "url", value: "/catalog" },
        picture: "tale-1.webp",
      },
      {
        label: "Falsafamiz",
        title: "Siz uchun nima muhim",
        text: "Bu yerda doʻkoningizning qarashlari turadi: goʻzallik va parvarish haqida nimaga ishonasiz.\n\nSahifa pastga surilganda matn va rasm almashadi. Hozircha bu faqat joy koʻrsatuvchi matn.",
        button: "Mahsulotlarni koʻrish",
        link: { type: "category", value: "sample-c2" },
        picture: "tale-2.webp",
      },
    ],
  },
  reviews: {
    title: "Mijozlarimiz fikri",
    items: [
      { name: "Birinchi mijoz", note: "Shahar nomi", stars: 5, picture: "review-1.webp", product: "sample-27", text: "Bu yerda mijozingizning oʻz soʻzlari turadi: mahsulot unga qanday mos kelgani haqida yozgan ikki-uch gapi. Hozircha bu faqat joy koʻrsatuvchi matn." },
      { name: "Ikkinchi mijoz", note: "Shahar nomi", stars: 4, picture: "review-2.webp", product: "sample-2", text: "Bu yerda mijozingizning buyurtma qanday yetib kelgani va qadoqlanishi haqidagi fikri turadi. Hozircha bu faqat joy koʻrsatuvchi matn." },
      { name: "Uchinchi mijoz", note: "Shahar nomi", stars: 5, picture: "review-3.webp", product: "sample-23", text: "Bu yerda mijozingizning maslahat va muomala haqidagi fikri turadi. Hozircha bu faqat joy koʻrsatuvchi matn." },
      { name: "Toʻrtinchi mijoz", note: "Shahar nomi", stars: 5, picture: "review-4.webp", product: "sample-22", text: "Bu yerda mijozingiz mahsulotdan bir oy foydalangandan keyin yozgan fikri turadi. Hozircha bu faqat joy koʻrsatuvchi matn." },
      { name: "Beshinchi mijoz", note: "Shahar nomi", stars: 5, heading: "Fikrning qisqa sarlavhasi", picture: "review-5.webp", product: "sample-26", text: "Sarlavha ixtiyoriy: mijozning eng muhim gapini ajratib koʻrsatadi. Hozircha bu faqat joy koʻrsatuvchi matn." },
    ],
  },
  faq: {
    title: "Koʻp soʻraladigan savollar",
    picture: "faq.webp",
    items: [
      { question: "Mahsulotlaringiz sezgir teriga mos keladimi?", answer: "Bu yerda oʻz javobingiz turadi: qaysi mahsulotlar mos kelishi va tarkibini qayerdan koʻrish mumkinligi." },
      { question: "Terimga mos mahsulotni qanday tanlayman?", answer: "Bu yerda oʻz javobingiz turadi: masalan, xaridor sizga qayerga yozib maslahat olishi mumkinligi." },
      { question: "Yetkazib berish qancha vaqt oladi?", answer: "Bu yerda oʻz shartlaringiz turadi: muddati, narxi va qaysi hududlarga yetkazishingiz." },
      { question: "Mahsulotni qaytarish yoki almashtirish mumkinmi?", answer: "Bu yerda oʻz qoidangiz turadi: necha kun ichida va qanday holatda qaytarib olishingiz." },
    ],
  },
  gallery: {
    title: "Instagram sahifamizdan",
    items: [
      { picture: "gram-1.webp", product: "sample-22", product2: "sample-26" },
      { picture: "gram-2.webp", product: "sample-25" },
      { picture: "gram-3.webp", product: "sample-2", product2: "sample-23" },
      { picture: "gram-4.webp", product: "sample-9" },
      { picture: "gram-5.webp", product: "sample-3" },
      { picture: "gram-6.webp", product: "sample-24" },
      { picture: "gram-7.webp", product: "sample-12", product2: "sample-6" },
      { picture: "gram-8.webp", product: "sample-1" },
      { picture: "gram-9.webp", product: "sample-16" },
      { picture: "gram-10.webp", product: "sample-8" },
    ],
  },
  newsletter: { title: "Yangiliklardan xabardor boʻling", text: "Yangi mahsulotlar haqida birinchi boʻlib bilib oling." },
};

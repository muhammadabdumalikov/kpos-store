// Sample content of Dovon's home sections (looks/dovon-sections.tsx), for the
// owner's preview only. Where the real thing would be somebody's word or a
// promise (a review, a tester, a deadline) the sample says what belongs there
// and invents nobody.

const link = (type: "product" | "category" | "url", value: string) => ({ type, value });
const HERE = "Bu yerda mijozingiz yozgan haqiqiy izoh turadi: mahsulotni qayerda va qanday ishlatgani, nimasi yoqqani. Izohni oʻzingiz kiritasiz va qaysi mahsulot haqida ekanini tanlaysiz.";
const person = (picture: string, ...places: string[]) => ({ name: "Sharhlovchi ismi", note: "Nima bilan shugʻullanadi", picture, ...Object.fromEntries(places.map((p) => [p, link("url", "#")])) });

export const dovonSections: Record<string, object> = {
  feature: {
    kicker: "Bitta ryukzakda",
    title: "Puxta oʻylangan qulayliklar",
    text: "Koʻtariladigan qopqoq, yon va old tasmalar, zich mato: nuqtalarni bosib, har biri nimaga kerakligini koʻring.",
    picture: "feature.webp",
    points: [
      { x: 66, y: 13, label: "Koʻtariladigan qopqoq", picture: "p2-4.webp", text: "Qopqoq tasmalarda turadi, balandligi ichidagi buyumga qarab oʻzgaradi.\n\nQopqoq bilan asosiy boʻlim orasiga gilamcha yoki kurtka qistirsa boʻladi." },
      { x: 31, y: 50, label: "Tasmalar tizimi", picture: "p2-3.webp", text: "Yon, old va pastdagi tasmalarga qoʻshimcha choʻntak va buyumlar taqiladi. Safarga qarab joyini oʻzgartirish mumkin." },
      { x: 62, y: 76, label: "Zich mato", picture: "p4-6.webp", text: "Ryukzakning asosiy qismi zich matodan tikilgan, tasma va tokchalari almashtiriladi." },
    ],
    button: "Ryukzaklarni koʻrish",
    link: link("category", "sample-c1"),
    button2: "Ryukzak 30 l",
    link2: link("product", "sample-2"),
  },
  reviews: {
    items: [
      { name: "Mijoz ismi", place: "shahar", heading: "Izoh sarlavhasi", text: HERE, product: "sample-1" },
      { name: "Mijoz ismi", place: "shahar", heading: "Izoh sarlavhasi", text: HERE, product: "sample-12", product2: "sample-25", product3: "sample-27" },
      { name: "Mijoz ismi", place: "shahar", heading: "Izoh sarlavhasi", text: HERE, product: "sample-17" },
    ],
  },
  set: {
    title: "Uzoq safar toʻplami",
    text: "70 litrli ryukzak va ikki yoniga taqiladigan 4 litrli choʻntaklar: jami 78 litr joy.",
    picture: "look.webp",
    items: [
      { product: "sample-4", count: 1, x: 27, y: 27 },
      { product: "sample-26", count: 2, x: 57, y: 59 },
    ],
  },
  // No title and no date: the block shows where the clock would stand.
  offer: {},
  chapter: {
    category: "sample-c2",
    kicker: "Safar va sport",
    text: "Kiyim va anjomlar uchun keng sumkalar: 30, 50 va 80 litr. Qoʻlda yoki yelkada koʻtariladi, alohida yelka tasmasi bilan ryukzak kabi orqaga ham taqiladi.",
  },
  experts: {
    title: "Mustaqil sharhlar",
    text: "Mahsulotlaringizni sinab koʻrgan bloger va sayohatchilar shu yerda turadi: surati, ismi va sharhi chiqqan sahifalarga havola.",
    items: [person("p4-5.webp", "instagram", "tiktok", "youtube"), person("p3-2.webp", "instagram", "youtube"), person("story.webp", "youtube"), person("p1-2.webp", "instagram", "telegram")],
  },
};

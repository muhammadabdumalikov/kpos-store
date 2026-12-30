// Sample content of Shabnam's showcase sections (looks/shabnam-showcase.tsx).
// Shown to the owner with a note that it is a sample: no figure, result or skin type here is a fact about a product.
export const showcase: Record<string, object> = {
  compare: { before: "compare-before.webp", after: "compare-after.webp", start: 40 },
  presentation: {
    picture: "presentation.webp",
    eyebrow: "Mahsulot taqdimoti",
    title: "Sut va asalli tana losyoni",
    text: "Bu yerda bitta mahsulotingiz haqida qisqa yozasiz: u nima, kim uchun va qanday ishlatiladi.",
    items: [
      { icon: "drop", title: "Birinchi afzallik", text: "Mahsulotning bir xususiyatini oʻz soʻzingiz bilan yozing." },
      { icon: "leaf", title: "Tarkibi", text: "Asosiy tarkibiy qismlarni qadoqdagidek yozing." },
      { icon: "clock", title: "Qachon ishlatiladi", text: "Masalan, ertalab yoki kechqurun." },
      { icon: "box", title: "Hajmi", text: "Qadoq hajmi va necha kunga yetishi." },
    ],
    button: "Mahsulotni koʻrish",
    link: { type: "product", value: "sample-62" },
  },
  dots: {
    title: "Suratdagi mahsulotlar",
    picture: "dots.webp",
    spots: [
      { x: 50, y: 38, product: "sample-14" },
      { x: 24.5, y: 52, product: "sample-15" },
      { x: 81, y: 39.5, product: "sample-16" },
    ],
  },
  match: {
    eyebrow: "Taqqoslash",
    title: "Qaysi biri sizga mos?",
    productA: "sample-2",
    productB: "sample-100",
    productC: "sample-38",
    rows: [
      { label: "Quruq teri", a: true, b: true, c: true },
      { label: "Yogʻli teri", a: true, b: false, c: false },
      { label: "Aralash teri", a: true, b: false, c: true },
      { label: "Sezgir teri", a: false, b: true, c: false },
      { label: "Yuz uchun", a: true, b: false, c: true },
      { label: "Tana uchun", a: false, b: true, c: false },
    ],
    endTitle: "Xulosa",
    endLeft: "Bu yerda mahsulotlar orasidagi farqni oddiy soʻzlar bilan tushuntirasiz.",
    endRight: "Bu yerda qaysi mahsulotni kimga tavsiya qilishingizni yozasiz.",
  },
  videos: {
    title: "Videoda koʻring",
    items: [
      { video: "hero-1.mp4", picture: "cover.webp", product: "sample-5" },
      { picture: "clip-2.webp", product: "sample-23" },
      { video: "hero-2.mp4", picture: "hero-2.webp", product: "sample-102" },
      { picture: "clip-4.webp", product: "sample-9" },
    ],
  },
};

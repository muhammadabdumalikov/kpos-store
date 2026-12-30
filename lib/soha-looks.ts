// Trade themes ("soha mavzulari"): one ready-made look per kind of shop the
// landing page lists (food, building goods, flowers, books …), and Butik,
// Atelye, Nafis, Javon, Rasta, Qator and Juft, clothes themes built the same way (the dashboard
// lists them with the hand-drawn clothes trio); Xonadon is a second one for
// electronics and home appliances.
//
// Each is drawn after the real shops of its trade and has a structure of its
// own, not a recolouring of one skeleton:
// - tokens and its own rules in app/soha/<key>.css under
//   `:root[data-theme="<key>"]`: fonts, the page and card colours, the tinted
//   grey scale, corner sizes;
// - its parts in app/components/soha/looks/<key>.tsx: the top of the home
//   page, the block under the phone's search bar, the home page body
//   (categories and product sections) and the product card;
// - the few facts below that code outside those parts needs.
//
// The other pages (product, cart, checkout, orders) keep the default layout,
// repainted by the tokens, and show the theme's card wherever products are
// listed.
//
// Rules every theme keeps (the owner's, 2026-11): only what the shop really
// has (no ratings, brands, instalments); no button that repeats the tab bar's
// "Katalog"; no invented copy, only the shop's own words and plain labels; the
// cover carries text in Marafon, Uy, Atelye, Nafis, Sopol, Xonadon, Rasta and Qator alone (Juft sets it under
// the cover; Javon has no cover: its top is the shop's name and one of its pairs).
//
// Never rename a key: shops point at it. The backend keeps the same list
// (pimpo-backend src/common/store-theme.ts), the dashboard too
// (pimpo-nextjs src/lib/storeTheme.ts).

import type { StoreAccent } from "./store-accent";

export const SOHA_KEYS = [
  "bozor",
  "usta",
  "guldasta",
  "mayin",
  "shabnam",
  "oynoqi",
  "texno",
  "sado",
  "rozgor",
  "kitob",
  "marafon",
  "dovon",
  "tuhfa",
  "uy",
  "chinni",
  "garaj",
  "daftar",
  "butik",
  "atelye",
  "nafis",
  "javon",
  "sopol",
  "xonadon",
  "rasta",
  "qator",
  "juft",
  "lavha",
  "libos",
] as const;
export type SohaKey = (typeof SOHA_KEYS)[number];

export function isSohaKey(value: unknown): value is SohaKey {
  return typeof value === "string" && (SOHA_KEYS as readonly string[]).includes(value);
}

export type SohaLook = {
  scheme: "light" | "dark";
  /** The page colour, for the browser and Telegram chrome around the page. */
  page: string;
  /**
   * The accent a shop gets when its owner chose none; null keeps KPOS blue,
   * unless the theme's CSS file brings a scale of its own (Atelye's brown,
   * Nafis's gold).
   */
  accent: StoreAccent | null;
  /**
   * Corners of the shared chrome (search, buttons, sheets): "round" leaves the
   * default pills, "soft" turns them into small rounded rectangles, "square"
   * removes them. The theme's own blocks use --r-card / --r-tile / --r-ctl.
   */
  corner: "round" | "soft" | "square";
  /**
   * The phone's sticky bar: "field" is the search field with the language
   * switch; "wordmark" carries the shop's name between a search button and
   * the language switch (the field opens in the bar itself); "over" is the
   * theme's own frame on every page and every width (Javon, Sopol, Xonadon, Rasta, Qator and Juft, javon-chrome.tsx):
   * one bar with the shop's mark, its pages, search and the bag,
   * see-through over the theme's top on the home page; a menu panel in
   * place of the bottom tab bar, no cart bar, and the theme's own footer.
   */
  bar: "field" | "wordmark" | "over";
  /**
   * The "over" frame as an ordinary shop's bar (Rasta): never see-through, the
   * delivery terms in a strip above it on the home page, as many categories as
   * fit, and the search as a field.
   */
  shopBar?: boolean;
  /**
   * The "over" frame as two centred rows (Qator, qator-chrome.tsx): the shop's
   * mark between two groups of buttons, its categories under it. One low row
   * once the page moves; the menu opens from the left.
   */
  rows?: boolean;
  /**
   * The "over" frame as a bar of words that leaves while the page goes down and
   * comes back when it goes up (Juft, juft-chrome.tsx). Its catalogue sheet
   * unrolls from it; the footer is its own, and the catalogue page has a choice
   * of columns and one filter panel in place of the tabs (juft-catalog.tsx).
   */
  drop?: boolean;
  /** The bar and the home page lead to the marked-down goods, when the shop has any. */
  deals?: boolean;
  /** Cards in one row of a product grid on a phone and on a wide screen. */
  phoneCols: 1 | 2 | 3;
  cols: 3 | 4 | 5 | 6;
  /** The catalogue comes this many at a time, on numbered pages (?page=2), not by scrolling. */
  pageSize?: number;
  /** The home page lists each category's size (Garaj's catalogue). */
  counts?: boolean;
  /** The search field's own prompt (a message key); the plain "Qidirish..." otherwise. */
  searchHint?: string;
  /**
   * The product page's photos: "side" stands the thumbnails in a column on
   * the photo's right, on a phone too, in place of the dots and the row of
   * thumbnails under it.
   */
  gallery?: "side";
  /**
   * The product page as a wall of upright photos beside a column that stays
   * (Qator, Juft): a photo opens over the whole screen, a choice opens as a list,
   * the phone's button carries the price.
   */
  wall?: boolean;
  /**
   * The block under the search bar finishes the bar's own band (Tuhfa's lid,
   * Garaj's charcoal), lies under it (Javon's top) or comes before the cover (Kitob's epigraph): a cover
   * shown apart (app/components/WholeCover) then follows it, not the bar.
   */
  coverAfterBar?: boolean;
};

export const SOHA_LOOKS: Record<SohaKey, SohaLook> = {
  // Oziq-ovqat: a delivery app. No hero; category tiles, three goods a row, price first.
  bozor: { scheme: "light", page: "#ffffff", accent: "green", corner: "soft", bar: "field", phoneCols: 3, cols: 6, coverAfterBar: true },
  // Qurilish mollari: a builders' merchant. Black band, yellow fields, square, ruled cells.
  usta: { scheme: "light", page: "#ffffff", accent: "orange", corner: "square", bar: "field", phoneCols: 2, cols: 5, coverAfterBar: true },
  // Gul do'koni: the photo, a berry block under it, large pictures to swipe.
  guldasta: { scheme: "light", page: "#fbf7f1", accent: "rose", corner: "square", bar: "wordmark", phoneCols: 2, cols: 4 },
  // Kosmetika: white and nude, a flared sans, small shelves with an outlined button.
  mayin: { scheme: "light", page: "#ffffff", accent: "rose", corner: "round", bar: "field", phoneCols: 2, cols: 5 },
  // Parvarish, atir, salomatlik: white, pale sage and one olive. A full photo under a see-through bar, the categories as one large sentence
  // with pictures between the names, a big picture beside tall tiles, a running band of words.
  shabnam: { scheme: "light", page: "#ffffff", accent: null, corner: "round", bar: "over", phoneCols: 2, cols: 4, coverAfterBar: true },
  // Bolalar mahsulotlari: a violet band, pastel category squares, white cards in grey panels.
  oynoqi: { scheme: "light", page: "#ffffff", accent: "violet", corner: "round", bar: "field", phoneCols: 2, cols: 5, coverAfterBar: true },
  // Telefon va elektronika: a local electronics shop. Banner, framed deals, dense bordered cards.
  texno: { scheme: "light", page: "#ffffff", accent: "blue", corner: "soft", bar: "field", phoneCols: 2, cols: 5 },
  // Audio va gadjetlar: one thing at a time. A cool grey page, sections on petrol and aqua, capsule photos, wide letters, each department's size as a large figure.
  sado: { scheme: "light", page: "#f0f0f0", accent: null, corner: "round", bar: "over", phoneCols: 2, cols: 4, counts: true, gallery: "side", coverAfterBar: true },
  // Xo'jalik mollari: a price-led household shop. Quick links, a deals panel, price tags.
  rozgor: { scheme: "light", page: "#fffaf3", accent: "orange", corner: "soft", bar: "field", phoneCols: 2, cols: 5 },
  // Kitob do'koni: a book page. The tagline as an epigraph, covers on shelf lines, a serif throughout.
  kitob: { scheme: "light", page: "#f7f1e5", accent: "red", corner: "soft", bar: "field", phoneCols: 3, cols: 6, searchHint: "home.bookSearch", coverAfterBar: true },
  // Sport: a full photo with slanted condensed caps, edge-to-edge tiles.
  marafon: { scheme: "light", page: "#ffffff", accent: "graphite", corner: "square", bar: "wordmark", phoneCols: 2, cols: 4 },
  // Sayohat va lager buyumlari, after Shopify's Taiga: charcoal and amber, condensed capitals, a wave under the photo,
  // the markdowns between slanted edges. A bar and a footer of its own (dovon-chrome.tsx).
  dovon: { scheme: "dark", page: "#2b2b2b", accent: null, corner: "round", bar: "over", phoneCols: 2, cols: 4 },
  // Sovg'alar: a ribbon-red lid, tall occasion cards hanging over its edge.
  tuhfa: { scheme: "light", page: "#fbf4ea", accent: "red", corner: "round", bar: "field", phoneCols: 2, cols: 4, coverAfterBar: true },
  // Mebel: a quiet showroom. A room photo with light caps, photo tiles under label bars.
  uy: { scheme: "light", page: "#f6f3ee", accent: "graphite", corner: "square", bar: "field", phoneCols: 2, cols: 4 },
  // Idish-tovoq va uy buyumlari: a cookware shop, after the owner's sample (Gathergoods). Warm paper, black pills, a green strip and a brown
  // footer; a slideshow with a product in its corner, categories on a turning wheel, shelves behind tabs, a tall picture beside two rows.
  chinni: { scheme: "light", page: "#f7f3eb", accent: null, corner: "round", bar: "over", phoneCols: 2, cols: 4, coverAfterBar: true },
  // Avto ehtiyot qismlar: a parts counter. The search as the tool, a grouped catalogue, list rows.
  garaj: { scheme: "light", page: "#ffffff", accent: "orange", corner: "soft", bar: "field", phoneCols: 1, cols: 3, counts: true, searchHint: "home.partSearchHint", coverAfterBar: true },
  // Kanselyariya: bright category tiles first, marker titles, ink-outlined cards.
  daftar: { scheme: "light", page: "#ffffff", accent: "blue", corner: "soft", bar: "field", phoneCols: 2, cols: 5 },
  // Kiyim: a shop app. The name centred, big category photos first, grey packshot tiles, black buttons.
  butik: { scheme: "light", page: "#ffffff", accent: "graphite", corner: "soft", bar: "field", phoneCols: 2, cols: 4, gallery: "side" },
  // Kiyim: a tailor's atelier. Cream paper, an espresso cover and bar, packshots on stone tiles, square corners.
  atelye: { scheme: "light", page: "#f4efe7", accent: null, corner: "square", bar: "wordmark", phoneCols: 2, cols: 4 },
  // Kiyim: an evening menswear house, after the owner's own picture (2026-12-15). Espresso night, gold serif caps, a full photo.
  nafis: { scheme: "dark", page: "#17100a", accent: null, corner: "soft", bar: "wordmark", phoneCols: 2, cols: 4 },
  // Sport poyabzali: a sneaker shop. The shop's name from edge to edge behind a pair on a studio colour, then the
  // catalogue as pale boxes on grey paper, with campaign pictures of the shop's own pairs set among them (lib/theme-media).
  javon: { scheme: "light", page: "#f7f7f6", accent: null, corner: "square", bar: "over", phoneCols: 2, cols: 4, coverAfterBar: true },
  // Teri, kiyim, parvarish: near-white paper and one deep cocoa. A full-screen photo with thin serif caps, joined stone tiles with a dark
  // strip to buy from, one large category picture switched by round ones.
  sopol: { scheme: "light", page: "#fdfbf9", accent: null, corner: "square", bar: "over", phoneCols: 2, cols: 4, coverAfterBar: true },
  // Uy texnikasi, elektronika: goods at home. One home scene from edge to edge on top, six products with no box on white, then a
  // scene per product (lib/theme-media) and a shelf per category with a "Savatga" pill.
  xonadon: { scheme: "light", page: "#ffffff", accent: null, corner: "round", bar: "over", phoneCols: 2, cols: 4, counts: true, coverAfterBar: true },
  // Kiyim, poyabzal, sumka: a fashion shop's full range. Cream page under a white bar, the shop's name in huge letters on its cover,
  // rows of four with pairs of half-screen pictures between them, a black square "+" on the photo.
  rasta: { scheme: "light", page: "#f7f0e4", accent: null, corner: "square", bar: "over", shopBar: true, deals: true, phoneCols: 2, cols: 4, counts: true, coverAfterBar: true },
  // Kiyim: the whole collection in rows. White, thin round letters; a beige wall with one row of products of which the one under the
  // pointer grows, categories three across, two large photos and then four in a row, a "+" that opens the product beside the page.
  qator: { scheme: "light", page: "#ffffff", accent: null, corner: "soft", bar: "over", rows: true, deals: true, wall: true, phoneCols: 2, cols: 4, coverAfterBar: true },
  // Kiyim, premium: pictures in pairs. White, one thin sans in small sizes; two half-screen photos side by side with a word on each,
  // the cover framed by white, products in rows of four with no gaps between the photos.
  juft: { scheme: "light", page: "#ffffff", accent: null, corner: "square", bar: "over", drop: true, deals: true, wall: true, phoneCols: 2, cols: 4, coverAfterBar: true },
  // Kiyim: a shop that sells by collection. Cool white paper and spruce, one rounded corner to every picture, words on plaques let into the photos.
  lavha: { scheme: "light", page: "#ffffff", accent: null, corner: "round", bar: "over", phoneCols: 2, cols: 4, coverAfterBar: true },
  // Kiyim: a fashion house on white and black in one tall serif, matched to the Shopify theme Blum (2026-12-29): a full-screen
  // cover with its own frame, category pictures from edge to edge, and a fitting room that pairs the shop's garments (lib/outfit).
  libos: { scheme: "light", page: "#ffffff", accent: null, corner: "round", bar: "over", phoneCols: 2, cols: 3, pageSize: 12, coverAfterBar: true },
};

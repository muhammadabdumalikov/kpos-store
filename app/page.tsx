import { DesktopFooter } from "./components/DesktopFooter";
import { PlatformCredit } from "./components/PlatformCredit";
import { DesktopHeader } from "./components/DesktopHeader";
import { MobileHeader } from "./components/MobileHeader";
import { MobileNav } from "./components/MobileNav";
import { BannerCarousel } from "./components/BannerCarousel";
import { CartBar } from "./components/CartBar";
import {
  HomeContent,
  type HomeCategory,
  type HomeProduct,
  type HomeSection,
} from "./components/HomeContent";
import { StoreCover, StoreIntro } from "./components/StoreIntro";
import { WholeCover } from "./components/WholeCover";
import { MenuView } from "./components/menu/MenuView";
import { SohaAfterBar, SohaIntro } from "./components/soha/SohaIntro";
import { AfishaIntro, AfishaTicker, JurnalIntro, JurnalStrip, TungiIntro, TungiTicker } from "./components/themes/HomeTop";
import {
  getStoreProducts,
  getStoreCategories,
  getStoreBanners,
  getStoreInfo,
  getStoreSections,
  type StoreCategory,
  type StoreInfo,
  type StoreProduct,
} from "../lib/store-api";
import { getStoreSlugServer } from "../lib/store-slug-server";
import { getMenuProducts, isMenu, menuSections } from "../lib/menu";
import { pickAnyHero, pickNewArrival } from "../lib/home-picks";
import { optionGroups } from "../lib/product-options";
import { priceVaries, valuesOnSale } from "../lib/product-variants";
import { toOldPrice } from "../lib/product-badges";
import { sharedOrderLead, stockOf } from "../lib/stock";
import { SOHA_LOOKS } from "../lib/soha-looks";
import { normalizeSohaKey, normalizeStoreTheme } from "../lib/store-theme";
import { withDemoPictures } from "../lib/theme-preview";
import { getThemePreview } from "../lib/theme-preview-server";
import { bannersOf, categoriesOf, dressInfo, goodsOf } from "../lib/theme-samples";
import { tabCategories } from "../lib/theme-sections";
import { themeInfo } from "../lib/whole-cover";

const HOME_PRODUCTS = 10;
// Most categories that may each cost one extra request for a borrowed photo.
const CATEGORY_PHOTO_LOOKUPS = 6;
// Category shelves under the newest products: how many, and how long each is.
const HOME_SHELVES = 4;
const SHELF_PRODUCTS = 8;
// Jurnal and Garaj list this many categories with their product counts.
const JURNAL_CATEGORIES = 6;

function toHomeProduct(p: StoreProduct): HomeProduct {
  const price = Math.round(parseFloat(String(p.priceOut)) || 0);
  return {
    id: p.id,
    name: p.name,
    price,
    image: p.image ?? undefined,
    image2: p.image2 ?? null,
    photos: p.photos,
    quantity: p.quantity,
    quantityType: p.quantityType,
    // Online seller (ONLAYN-SOTUVCHI.md): sold before it is in stock, and a
    // card with choices opens the product page instead of adding.
    preorder: p.preorder === true,
    leadTime: p.leadTime?.trim() || null,
    hasOptions: optionGroups(p.options).length > 0,
    priceFrom: priceVaries(p.variants),
    // A markdown and the shop's flags, for the label on the card's photo.
    oldPrice: toOldPrice(p.oldPrice, price),
    isNew: p.isNew === true,
    popular: p.popular === true,
    categoryId: p.categoryId,
    optionValues: valuesOnSale(p, optionGroups(p.options)[0]),
  };
}

function toHomeCategory(c: StoreCategory): HomeCategory {
  const description = c.description?.trim();
  return { id: c.id, name: c.name, image: c.image, ...(description ? { description } : {}) };
}

/**
 * The home page is the shop window: what is sold out stays in the catalogue
 * and off this page. A shop with nothing left keeps its cards, greyed, so the
 * page is not empty.
 */
function onSale(list: StoreProduct[]): StoreProduct[] {
  const left = list.filter((p) => !stockOf(p.quantity, p.preorder).soldOut);
  return left.length > 0 ? left : list;
}

/**
 * A kitchen's address (lib/menu): its whole menu on one page, to read. None
 * of the shop's chrome — no search, cart or orders.
 */
async function MenuHome({ slug, info }: { slug: string | null; info: StoreInfo }) {
  const [productsRes, categoriesRes] = await Promise.all([settle(getMenuProducts(slug)), settle(getStoreCategories(slug))]);
  const failed = productsRes.status === "rejected";
  const sections = failed
    ? []
    : menuSections(productsRes.value, categoriesRes.status === "fulfilled" ? categoriesRes.value : []);
  return <MenuView info={info} sections={sections} failed={failed} />;
}

export default async function Home() {
  const slug = await getStoreSlugServer();
  // The same request the layout already made: deduplicated within the render.
  const shop = await getStoreInfo(slug).catch(() => null);
  if (shop && isMenu(shop)) return <MenuHome slug={slug} info={shop} />;

  // The owner trying a theme on (lib/theme-preview): this page in that theme,
  // with a sample picture on every card that has no photo of its own.
  const preview = await getThemePreview();
  const dress = (list: StoreProduct[]) => (preview ? withDemoPictures(list, preview) : list);

  // Settled separately: a failed category list should not hide the products,
  // and only a failed product list means "the shop could not be opened".
  const [infoRes, categoriesRes, productsRes, ownBanners, ownSections] = await Promise.all([
    settle(getStoreInfo(slug)),
    settle(getStoreCategories(slug)),
    settle(getStoreProducts({ limit: HOME_PRODUCTS, slug })),
    // Never rejects: a failed banner request is just "no banners".
    getStoreBanners(slug),
    preview ? getStoreSections(slug, preview) : null,
  ]);

  // A shop with nothing on sale yet previews as the theme's sample shop
  // (lib/theme-samples): an empty page shows nothing of a theme.
  const sampled = preview !== null && productsRes.status === "fulfilled" && productsRes.value.total === 0;
  const banners = sampled && ownBanners.length === 0 ? bannersOf(preview) : ownBanners;

  const savedInfo: StoreInfo | null = infoRes.status === "fulfilled" ? infoRes.value : null;
  const info: StoreInfo | null =
    savedInfo && preview ? { ...dressInfo(savedInfo, preview, sampled, ownBanners.length > 0, ownSections), theme: preview } : savedInfo;
  // A cover with words of its own is shown apart, whole; the theme then draws
  // itself as for a shop without one.
  const face = themeInfo(info);
  const theme = normalizeStoreTheme(info?.theme);
  // A trade theme (lib/soha-looks) draws its own top; `theme` is then "default".
  const soha = normalizeSohaKey(info?.theme);
  let categories: HomeCategory[] =
    categoriesRes.status === "fulfilled"
      ? categoriesRes.value.map(toHomeCategory)
      : [];
  const failed = productsRes.status === "rejected";
  const sampleCategories = sampled && categories.length === 0 ? categoriesOf(preview) : [];
  if (sampleCategories.length > 0) categories = sampleCategories.map(toHomeCategory);
  const newest: StoreProduct[] = sampled
    ? goodsOf(preview)
    : productsRes.status === "fulfilled"
      ? onSale(dress(productsRes.value.products))
      : [];
  const products: HomeProduct[] = newest.map(toHomeProduct);
  const total = sampled ? newest.length : productsRes.status === "fulfilled" ? productsRes.value.total : 0;

  // A shop with more than one page of products gets a shelf per category, so
  // the home page shows its range instead of only the newest ten. A small
  // shop already shows everything in the grid; shelves would repeat it.
  let sections: HomeSection[] = [];
  // The owner may choose the categories and their order; then they stand in a
  // small shop too, however few goods each has.
  const chosen = sampled ? [] : tabCategories(info).flatMap((id) => categories.find((c) => c.id === id) ?? []);
  const shelves = chosen.length > 0 ? chosen : total > products.length && categories.length > 1 ? categories.slice(0, HOME_SHELVES) : [];

  // Owners rarely give a category its own picture, and a row of bare names
  // sells nothing: a category without one borrows the photo of its first
  // product. Taken from products already on this page where possible; the
  // few categories still uncovered get one small (cached) request each.
  const photoOf = new Map<string, string>();
  const notePhotos = (list: StoreProduct[]) => {
    for (const p of list) {
      if (p.categoryId && p.image && !photoOf.has(p.categoryId)) photoOf.set(p.categoryId, p.image);
    }
  };
  notePhotos(newest);
  const uncovered = categories
    .filter((c) => !sampled && !c.image && !photoOf.has(c.id) && !shelves.some((s) => s.id === c.id))
    .slice(0, CATEGORY_PHOTO_LOOKUPS);

  // Jurnal states each listed category's size; the shelf and photo requests
  // already carry most of those totals, the rest cost one small request each.
  const sizes = theme === "jurnal" || (soha !== null && SOHA_LOOKS[soha].counts === true);
  const countable = sizes && !sampled ? categories.slice(0, JURNAL_CATEGORIES) : [];
  const counted = new Set([...shelves, ...uncovered].map((c) => c.id));
  const toCount = countable.filter((c) => !counted.has(c.id));

  const [results, lookups, countLookups, dealsRes] = await Promise.all([
    Promise.all(shelves.map((c) => settle(getStoreProducts({ category: c.id, limit: SHELF_PRODUCTS, slug })))),
    Promise.all(uncovered.map((c) => settle(getStoreProducts({ category: c.id, limit: 1, slug })))),
    Promise.all(toCount.map((c) => settle(getStoreProducts({ category: c.id, limit: 1, slug })))),
    // The marked-down goods may be old stock, far from the newest on this page.
    soha && SOHA_LOOKS[soha].deals && shelves.length > 0 ? settle(getStoreProducts({ sale: true, limit: SHELF_PRODUCTS, slug })) : null,
  ]);
  for (const res of [...results, ...lookups]) {
    if (res.status === "fulfilled") notePhotos(dress(res.value.products));
  }
  const counts: Record<string, number> = {};
  const noteCount = (id: string, res: PromiseSettledResult<{ total: number }>) => {
    if (res.status === "fulfilled" && typeof res.value.total === "number") counts[id] = res.value.total;
  };
  if (sizes) {
    shelves.forEach((c, i) => noteCount(c.id, results[i]));
    uncovered.forEach((c, i) => noteCount(c.id, lookups[i]));
    toCount.forEach((c, i) => noteCount(c.id, countLookups[i]));
  }
  categories = categories.map((c) => (c.image ? c : { ...c, image: photoOf.get(c.id) ?? null }));

  if (shelves.length > 0) {
    sections = shelves
      .map((c, i) => {
        const res = results[i];
        return {
          id: c.id,
          name: c.name,
          products: res.status === "fulfilled" ? onSale(dress(res.value.products)).map(toHomeProduct) : [],
        };
      })
      // One product is not a shelf, unless the owner asked for it.
      .filter((section) => section.products.length > (chosen.length > 0 ? 0 : 1));
  }
  if (sampleCategories.length > 0) {
    for (const c of sampleCategories) counts[c.id] = products.filter((p) => p.categoryId === c.id).length;
    sections = sampleCategories
      .map((c) => ({ id: c.id, name: c.name, products: products.filter((p) => p.categoryId === c.id).slice(0, SHELF_PRODUCTS) }))
      .filter((section) => section.products.length > 1)
      .slice(0, HOME_SHELVES);
  }

  const deals =
    dealsRes?.status === "fulfilled" ? { products: onSale(dress(dealsRes.value.products)).map(toHomeProduct), total: dealsRes.value.total } : null;

  // Everything on sale comes on order with one lead time: the header says so
  // once and the cards stay quiet.
  const sharedLead = sharedOrderLead(products);

  // Tungi opens with one product on a big card: a new arrival, else the
  // popular one, else the first with a photo. Only from the shop's own flags.
  const tungiHero = theme === "tungi" ? (pickNewArrival(products) ?? pickAnyHero(products)) : null;

  return (
    <>
      <DesktopHeader store={info} home />
      {/* On the phone the shop's name opens the page and scrolls away; the
          search under it then sticks to the top. A storefront theme orders
          its own top: Jurnal's header lies over its cover, Afisha's stands
          between the ticker and the poster, Tungi's sits under the strip of
          delivery terms and carries the shop's name. */}
      {soha && (
        <>
          <SohaIntro info={face} orderLead={sharedLead} />
          <MobileHeader store={info} home />
        </>
      )}
      {theme === "default" && !soha && (
        <>
          <StoreIntro info={info} />
          <MobileHeader />
        </>
      )}
      {theme === "jurnal" && (
        <>
          <JurnalStrip info={info} />
          <MobileHeader store={info} overlay={Boolean(face?.cover)} />
          <WholeCover info={info} />
          <JurnalIntro info={face} />
        </>
      )}
      {theme === "afisha" && (
        <>
          <AfishaTicker info={info} orderLead={sharedLead} />
          <MobileHeader store={info} />
          <AfishaIntro info={face} />
        </>
      )}
      {theme === "tungi" && (
        <>
          <TungiTicker info={info} orderLead={sharedLead} />
          <MobileHeader store={info} home />
        </>
      )}

      <main className="mx-auto max-w-7xl px-4 pb-[calc(var(--nav-total)_+_24px)] lg:pb-16">
        {soha && !failed && !SOHA_LOOKS[soha].coverAfterBar && <WholeCover info={info} className="r-card mt-3 lg:mt-6" />}
        {soha && !failed && <SohaAfterBar info={face} orderLead={sharedLead} products={heldProducts(products, sections)} categories={categories} />}
        {soha && !failed && SOHA_LOOKS[soha].coverAfterBar && <WholeCover info={info} className="r-card mt-3 lg:mt-6" />}
        {theme === "default" && !soha && !failed && <StoreCover info={face} />}
        {/* Jurnal shows it under its header, above the headline. */}
        {theme !== "jurnal" && !soha && !failed && <WholeCover info={info} className="mt-1 rounded-[16px] lg:mt-6 lg:rounded-[28px]" />}
        {theme === "tungi" && !failed && <TungiIntro info={info} product={tungiHero} />}
        {/* Not when the shop could not be opened: the error panel stands alone. */}
        {!failed && <BannerCarousel banners={banners} />}
        <HomeContent
          categories={categories}
          products={products}
          sections={sections}
          total={total}
          failed={failed}
          sharedLead={sharedLead}
          counts={counts}
          hero={tungiHero}
          info={face}
          banners={banners}
          deals={deals}
        />
        <PlatformCredit store={info} phone />
        <CartBar />
      </main>

      <MobileNav />
      <DesktopFooter store={info} />
    </>
  );
}

/** Every product the home page holds, each once: the newest, then each shelf's. */
function heldProducts(products: HomeProduct[], sections: { products: HomeProduct[] }[]): HomeProduct[] {
  const seen = new Set<string>();
  return [...products, ...sections.flatMap((s) => s.products)].filter((p) => !seen.has(p.id) && Boolean(seen.add(p.id)));
}

/** Promise.allSettled for one promise, so the tuple above keeps its types. */
function settle<T>(promise: Promise<T>): Promise<PromiseSettledResult<T>> {
  return promise.then(
    (value) => ({ status: "fulfilled" as const, value }),
    (reason: unknown) => ({ status: "rejected" as const, reason }),
  );
}

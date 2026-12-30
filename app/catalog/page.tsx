import { DesktopFooter } from "../components/DesktopFooter";
import { PlatformCredit } from "../components/PlatformCredit";
import { DesktopHeader } from "../components/DesktopHeader";
import { MobileHeader } from "../components/MobileHeader";
import { MobileNav } from "../components/MobileNav";
import { CartBar } from "../components/CartBar";
import { CatalogView } from "../components/CatalogView";
import { CATALOG_PAGE_SIZE, toCatalogProduct, type CatalogProduct } from "../../lib/catalog-pages";
import { DEFAULT_SORT, SORT_VALUES, type SortValue } from "../../lib/catalog-sort";
import {
  getStoreProducts,
  getStoreCategories,
  getStoreInfo,
  getStoreSections,
  type StoreCategory,
  type StoreInfo,
} from "../../lib/store-api";
import { SOHA_LOOKS } from "../../lib/soha-looks";
import { normalizeSohaKey } from "../../lib/store-theme";
import { getStoreSlugServer } from "../../lib/store-slug-server";
import { withDemoPictures } from "../../lib/theme-preview";
import { getThemePreview } from "../../lib/theme-preview-server";
import { categoriesOf, dressInfo, goodsOf, isSampleId, searchGoods } from "../../lib/theme-samples";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isMenu } from "../../lib/menu";
import uz from "../../i18n/messages/uz.json";

type CatalogParams = { searchParams: Promise<{ category?: string; sort?: string; q?: string; sale?: string }> };

/**
 * The category's name (or "Katalog") in front of the shop's name. One
 * address per category for search engines: the sort order is dropped from
 * the canonical, and search results are not indexed at all.
 */
export async function generateMetadata({ searchParams }: CatalogParams): Promise<Metadata> {
  const { category, q, sale } = await searchParams;
  if (sale === "1") return { title: uz.home.deals, robots: { index: false, follow: true } };
  if ((q ?? "").trim()) return { title: uz.nav.catalog, robots: { index: false, follow: true } };
  if (!category) return { title: uz.nav.catalog, alternates: { canonical: "/catalog" } };
  const slug = await getStoreSlugServer();
  const name = (await getStoreCategories(slug).catch(() => [])).find((c) => c.id === category)?.name;
  return {
    title: name ?? uz.nav.catalog,
    alternates: { canonical: name ? `/catalog?category=${encodeURIComponent(category)}` : "/catalog" },
  };
}

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; sort?: string; q?: string; sale?: string; page?: string }>;
}) {
  const { category, sort, q, sale, page: askedPage } = await searchParams;
  // The marked-down goods, where a theme's "Chegirmalar" link leads (lib/soha-looks `deals`).
  const onlySale = sale === "1";
  const sortValue: SortValue = SORT_VALUES.includes(sort as SortValue) ? (sort as SortValue) : DEFAULT_SORT;
  const query = (q ?? "").trim();
  const slug = await getStoreSlugServer();
  const requestCategory = category || "";
  // A look with numbered pages (lib/soha-looks) shows one of them; any other starts at the first and grows.
  const look = normalizeSohaKey((await getThemePreview()) ?? (await getStoreInfo(slug).catch(() => null))?.theme);
  const perPage = look ? SOHA_LOOKS[look].pageSize : undefined;
  const pageNo = perPage && /^[1-9]\d{0,4}$/.test(askedPage ?? "") ? Number(askedPage) : 1;

  const [infoRes, categoriesRes, productsRes] = await Promise.allSettled([
    getStoreInfo(slug),
    getStoreCategories(slug),
    // First page only, already filtered and ordered by the backend (in stock
    // first, then the chosen sort); the client appends the rest as the
    // shopper scrolls.
    getStoreProducts({
      // A sample category is not the shop's: ask for its goods as a whole.
      category: isSampleId(requestCategory) ? undefined : requestCategory || undefined,
      search: query || undefined,
      sort: sortValue,
      sale: onlySale,
      page: pageNo,
      limit: perPage ?? CATALOG_PAGE_SIZE,
      slug,
    }),
  ]);

  const savedInfo: StoreInfo | null = infoRes.status === "fulfilled" ? infoRes.value : null;
  // A kitchen's address is its menu, all of it on the home page (lib/menu).
  if (isMenu(savedInfo)) redirect("/");
  // What a category says about itself, for a theme whose page shows it.
  const aboutOf = (list: StoreCategory[]) => {
    const c = list.find((x) => x.id === category);
    return c ? { image: c.image, banner: c.banner ?? null, description: c.description ?? null } : null;
  };
  const ownCategories =
    categoriesRes.status === "fulfilled"
      ? categoriesRes.value.map((c) => ({ id: c.id, name: c.name }))
      : [];
  const failed = productsRes.status === "rejected";
  // The owner trying a theme on (lib/theme-preview): a product without a photo
  // shows the theme's sample picture, and a shop with nothing on sale yet the
  // home page's sample cards.
  const preview = await getThemePreview();
  const noneFound =
    preview !== null && productsRes.status === "fulfilled" && productsRes.value.total === 0 && (!requestCategory || isSampleId(requestCategory));
  // A search that found nothing does not say the shop is empty: ask that apart.
  // Only an empty shop's search looks through the sample goods.
  const sampled =
    noneFound &&
    (!query || (await getStoreProducts({ page: 1, limit: 1, slug }).then((r) => r.total === 0, () => false)));
  const categories =
    sampled && ownCategories.length === 0 ? categoriesOf(preview).map((c) => ({ id: c.id, name: c.name })) : ownCategories;
  const info = savedInfo && preview ? dressInfo(savedInfo, preview, sampled, false, await getStoreSections(slug, preview)) : savedInfo;
  const samples = sampled ? (query ? searchGoods(preview, query) : goodsOf(preview)).filter((p) => !requestCategory || p.categoryId === requestCategory) : [];
  if (sortValue !== "new") samples.sort((a, b) => (Number(a.priceOut) - Number(b.priceOut)) * (sortValue === "price_asc" ? 1 : -1));
  const found =
    productsRes.status === "fulfilled" ? (preview ? withDemoPictures(productsRes.value.products, preview) : productsRes.value.products) : [];
  const products: CatalogProduct[] = (sampled ? (perPage ? samples.slice((pageNo - 1) * perPage, pageNo * perPage) : samples) : found).map(toCatalogProduct);
  const total = sampled
    ? samples.length
    : productsRes.status === "fulfilled" && typeof productsRes.value.total === "number"
      ? productsRes.value.total
      : products.length;

  // A page past the last one: an old link, or the list grew shorter.
  if (pageNo > 1 && products.length === 0 && !failed) {
    const kept = Object.entries(await searchParams).filter((e): e is [string, string] => e[0] !== "page" && typeof e[1] === "string");
    const qs = new URLSearchParams(kept).toString();
    redirect(qs ? `/catalog?${qs}` : "/catalog");
  }

  const hasCategory = Boolean(category) && categories.some((c) => c.id === category);

  return (
    <>
      <DesktopHeader store={info} />
      <MobileHeader />

      <main className="mx-auto max-w-7xl px-4 pb-[calc(var(--nav-total)_+_24px)] lg:pb-16">
        <CatalogView
          categories={categories}
          products={products}
          total={total}
          category={hasCategory ? category! : ""}
          requestCategory={requestCategory}
          sort={sortValue}
          query={query}
          sale={onlySale}
          failed={failed}
          numbered={perPage ? { page: pageNo, pages: Math.ceil(total / perPage) } : null}
          info={info}
          about={sampled && ownCategories.length === 0 ? aboutOf(categoriesOf(preview)) : categoriesRes.status === "fulfilled" ? aboutOf(categoriesRes.value) : null}
        />
        <PlatformCredit store={info} phone />
        <CartBar />
      </main>

      <MobileNav />
      <DesktopFooter store={info} />
    </>
  );
}

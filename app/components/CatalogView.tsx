"use client";

import Link from "@/app/components/ShopLink";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useRef, useTransition } from "react";
import { usePreviewHref, useSohaLook, useStoreTheme } from "@/context/StoreThemeContext";
import { useCatalogPages } from "@/hooks/useCatalogPages";
import { useCategoryNames } from "@/hooks/useCategoryNames";
import { useTranslations } from "@/hooks/useTranslations";
import { CATALOG_PAGE_SIZE, type CatalogProduct } from "@/lib/catalog-pages";
import { DEFAULT_SORT, type SortValue } from "@/lib/catalog-sort";
import { CategoryChips, SortMenu } from "./CatalogToolbar";
import { ProductCard } from "./ProductCard";
import { StatePanel, pillSecondary } from "./StatePanel";
import { BoxIcon, CloudOffIcon, SearchIcon } from "./icons/ShopIcons";
import { sohaGrid } from "./soha/classes";
import { JuftTools } from "./soha/looks/juft-catalog";
import type { StoreInfo } from "@/lib/store-api";
import { pagesOf, type CategoryAbout } from "./soha/looks/chrome";
import { themedGrid, themedTitle } from "./themes/classes";

export type { CatalogProduct };

/** Skeleton cards shown while the next page loads: enough for a couple of rows
 *  at any column count, never more than are actually left to load. */
const SKELETON_CARDS = 10;

/**
 * The catalogue body. URL parameters stay the source of truth (category, sort,
 * q); this only rewrites them, inside a transition so the grid can show it is
 * updating instead of freezing.
 *
 * The server renders the first page already sorted and filtered; further pages
 * are appended as the shopper nears the end of the list (useCatalogPages).
 */
export function CatalogView({
  categories: givenCategories,
  products: initialProducts,
  total: initialTotal,
  category,
  requestCategory,
  sort,
  query,
  sale = false,
  failed,
  info,
  about,
  numbered,
}: {
  /** For a theme with parts of its own here. */
  info?: StoreInfo | null;
  about?: CategoryAbout | null;
  categories: { id: string; name: string }[];
  /** The first page, as the server rendered it. */
  products: CatalogProduct[];
  /** How many products match in all, across every page. */
  total: number;
  /** The selected chip ("" when none or not a listed category). */
  category: string;
  /** The category the product request was filtered by. */
  requestCategory: string;
  sort: SortValue;
  query: string;
  /** Only marked-down products: a chip of its own while they are listed. */
  sale?: boolean;
  failed: boolean;
  /** The page on screen and how many there are, for a look with numbered pages. */
  numbered?: { page: number; pages: number } | null;
}) {
  const { t } = useTranslations();
  const categories = useCategoryNames(givenCategories);
  const router = useRouter();
  const keep = usePreviewHref();
  const soha = useSohaLook();
  const [pending, startTransition] = useTransition();
  const { CatalogTop, CatalogTools, CatalogBody, CatalogPager, CatalogFoot } = pagesOf(soha);

  const hrefOf = (next: Parameters<Go>[0], page = 1) => {
    const c = next.category ?? category;
    const s = next.sort ?? sort;
    const q = next.q ?? query;
    const d = next.sale ?? sale;
    const p = new URLSearchParams();
    if (c) p.set("category", c);
    if (s && s !== DEFAULT_SORT) p.set("sort", s);
    if (q) p.set("q", q);
    if (d) p.set("sale", "1");
    if (page > 1) p.set("page", String(page));
    const qs = p.toString();
    return qs ? `/catalog?${qs}` : "/catalog";
  };
  const go: Go = (next) => startTransition(() => router.push(keep(hrefOf(next)), { scroll: false }));

  const categoryName = category ? categories.find((c) => c.id === category)?.name : undefined;
  const heading = query
    ? t("catalog.searchTitle").replace("{q}", query)
    : categoryName ?? (sale ? t("home.deals") : t("catalog.title"));
  // Another chip, "Hammasi" too, is another list and leaves the markdowns.
  const chips = sale ? [{ id: SALE_CHIP, name: t("home.deals") }, ...categories] : categories;

  if (failed) {
    return (
      <div className="pt-4 lg:pt-8">
        <h1 className={`text-[26px] font-extrabold leading-8 tracking-[-0.02em] text-gray-900 dark:text-white ${themedTitle}`}>
          {t("catalog.title")}
        </h1>
        <StatePanel
          className="mt-4"
          icon={<CloudOffIcon className="h-7 w-7" />}
          title={t("home.errorTitle")}
          body={t("home.errorBody")}
          action={
            <button
              type="button"
              onClick={() => startTransition(() => router.refresh())}
              disabled={pending}
              className={`${pillSecondary} disabled:opacity-60`}
            >
              {pending ? t("common.loading") : t("common.retry")}
            </button>
          }
        />
      </div>
    );
  }

  const results = (
    <CatalogResults
      // A new query (chip, sort, search, Back to another one) is a new list.
      key={`${requestCategory}|${sort}|${query}|${sale}|${numbered?.page ?? 1}`}
      page={numbered?.page}
      initialProducts={initialProducts}
      initialTotal={initialTotal}
      category={category}
      requestCategory={requestCategory}
      sort={sort}
      query={query}
      sale={sale}
      pending={pending}
      go={go}
    />
  );

  return (
    // `catalog-…`: a theme may lay these out itself (Qator).
    <div className="catalog-page pt-2 lg:pt-8">
      {soha?.rows && <Crumbs category={category ? (categoryName ?? null) : null} />}
      {/* Phone: the active chip (or the search field) already says what is
          listed, so the title is for assistive tech only. */}
      {CatalogTop ? (
        <CatalogTop
          heading={heading}
          categories={categories}
          category={categories.find((c) => c.id === category) ?? null}
          query={query}
          total={initialTotal}
          products={initialProducts}
          go={go}
          about={about}
          info={info}
        />
      ) : (
      <h1
        className={`catalog-title sr-only line-clamp-2 min-w-0 break-words font-extrabold tracking-[-0.02em] text-gray-900 dark:text-white lg:not-sr-only lg:text-[32px] lg:leading-10 ${themedTitle} jurnal:lg:text-[44px] jurnal:lg:leading-[48px]`}
      >
        {heading}
      </h1>
      )}

      {/* Outside the results, so a panel in it stays open while they change. */}
      {CatalogTools && (
        <CatalogTools
          categories={categories}
          category={category}
          sort={sort}
          query={query}
          total={initialTotal}
          pending={pending}
          go={go}
        />
      )}

      {soha?.drop && (
        <JuftTools heading={heading} categories={categories} category={category} sale={sale} query={query} sort={sort} total={initialTotal} go={go} />
      )}

      {!soha?.drop && !CatalogTools && !CatalogBody && chips.length > 0 && (
        <div className="catalog-tabs lg:mt-3">
          <CategoryChips
            categories={chips}
            current={sale ? SALE_CHIP : category}
            onSelect={(id) => id !== SALE_CHIP && go({ category: id, sale: false })}
          />
        </div>
      )}

      {CatalogBody ? (
        <CatalogBody
          key={`${requestCategory}|${query}|${sale}`}
          categories={categories}
          category={category}
          requestCategory={requestCategory}
          sort={sort}
          query={query}
          total={initialTotal}
          products={initialProducts}
          pending={pending}
          info={info}
        >
          {results}
        </CatalogBody>
      ) : (
        results
      )}

      {CatalogPager && numbered && numbered.pages > 1 && <CatalogPager {...numbered} hrefOf={(n) => hrefOf({}, n)} />}

      {CatalogFoot && <CatalogFoot category={category} products={initialProducts} info={info} />}
    </div>
  );
}

/** Where the list stands in the shop, above its title (Qator). */
function Crumbs({ category }: { category: string | null }) {
  const { t } = useTranslations();
  return (
    <nav aria-label={t("nav.catalog")} className="catalog-crumbs">
      <Link href="/">{t("nav.home")}</Link>
      <i aria-hidden>/</i>
      {category ? <Link href="/catalog">{t("nav.catalog")}</Link> : <span aria-current="page">{t("nav.catalog")}</span>}
      {category && (
        <>
          <i aria-hidden>/</i>
          <span aria-current="page">{category}</span>
        </>
      )}
    </nav>
  );
}

type Go = (next: { category?: string; sort?: SortValue; q?: string; sale?: boolean }) => void;

/** The markdowns' chip; no category has such an id. */
const SALE_CHIP = "sale";

/** Count, sort and the product grid for one query, paging included. */
function CatalogResults({
  initialProducts,
  initialTotal,
  category,
  requestCategory,
  sort,
  query,
  sale,
  page,
  pending,
  go,
}: {
  initialProducts: CatalogProduct[];
  initialTotal: number;
  category: string;
  requestCategory: string;
  sort: SortValue;
  query: string;
  sale: boolean;
  page?: number;
  pending: boolean;
  go: Go;
}) {
  const { t } = useTranslations();
  const theme = useStoreTheme();
  const soha = useSohaLook();
  const { CatalogTools, CatalogBody, CatalogTile, CatalogMore, gridOptions } = pagesOf(soha);
  const { products, total, done, status, loadMore } = useCatalogPages({
    initialProducts,
    initialTotal,
    category: requestCategory,
    sort,
    query,
    sale,
    page,
  });

  let empty: React.ReactNode = null;
  if (products.length === 0) {
    if (query) {
      empty = (
        <StatePanel
          icon={<SearchIcon className="h-7 w-7" />}
          title={t("catalog.emptySearchTitle")}
          body={category ? t("catalog.emptySearchBody") : t("catalog.emptySearchBodyPlain")}
          action={
            <button type="button" onClick={() => go({ q: "", category: "" })} className={pillSecondary}>
              {category ? t("catalog.clearFilters") : t("catalog.clearSearch")}
            </button>
          }
        />
      );
    } else if (category || sale) {
      empty = (
        <StatePanel
          icon={<BoxIcon className="h-7 w-7" />}
          title={t("catalog.emptyCategoryTitle")}
          action={
            <button type="button" onClick={() => go({ category: "", sale: false })} className={pillSecondary}>
              {t("home.allProducts")}
            </button>
          }
        />
      );
    } else {
      empty = (
        <StatePanel
          icon={<BoxIcon className="h-7 w-7" />}
          title={t("home.emptyTitle")}
          body={t("home.emptyBody")}
        />
      );
    }
  }

  return (
    <>
      {products.length > 0 && !soha?.drop && !CatalogTools && !CatalogBody && (
        <div data-part="tools" className="catalog-tools mt-2 flex items-center justify-between gap-3">
          <p className="catalog-count text-[14px] font-medium tabular-nums text-gray-500 dark:text-gray-400" aria-live="polite">
            {t("catalog.count").replace("{count}", String(total))}
          </p>
          <div className="catalog-sort -mr-2.5">
            <SortMenu current={sort} onSelect={(s) => go({ sort: s })} />
          </div>
        </div>
      )}

      <section
        aria-label={t("catalog.productsAria")}
        aria-busy={pending || undefined}
        className={`catalog-list mt-2 transition-opacity duration-150 ${pending ? "opacity-50" : ""}`}
      >
        {empty ?? (
          <>
            <div
              data-part="grid"
              className={
                soha
                  ? `${sohaGrid(soha)}`
                  : theme === "default"
                  ? "grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 lg:gap-x-5 lg:gap-y-8"
                  : `${themedGrid(theme)} ${theme === "afisha" ? "border-t" : ""}`
              }
            >
              {products.map((p, i) => (
                <Fragment key={p.id}>
                <ProductCard
                  id={p.id}
                  name={p.name}
                  price={p.price}
                  image={p.image}
                  image2={p.image2}
                  photos={p.photos}
                  quantity={p.quantity}
                  quantityType={p.quantityType}
                  preorder={p.preorder}
                  leadTime={p.leadTime}
                  hasOptions={p.hasOptions}
                  priceFrom={p.priceFrom}
                  oldPrice={p.oldPrice}
                  isNew={p.isNew}
                  popular={p.popular}
                  optionValues={soha?.drop || gridOptions ? p.values : undefined}
                />
                {i === 3 && CatalogTile && !query && products.length >= 7 && <CatalogTile category={category} products={products} />}
                </Fragment>
              ))}
              {status === "loading" &&
                Array.from(
                  { length: Math.max(1, Math.min(SKELETON_CARDS, CATALOG_PAGE_SIZE, total - products.length)) },
                  (_, i) => <ProductCardSkeleton key={`sk-${i}`} />
                )}
            </div>
            {status === "loading" && (
              <p className="sr-only" role="status">
                {t("catalog.loadingMore")}
              </p>
            )}
            {status === "error" && (
              <div role="alert" className="mt-8 flex flex-col items-center gap-3 text-center">
                <p className="text-[14px] font-medium text-gray-500 dark:text-gray-400">{t("catalog.moreError")}</p>
                <button type="button" onClick={loadMore} className={pillSecondary}>
                  {t("common.retry")}
                </button>
              </div>
            )}
            {!done && status === "idle" && !CatalogMore && <LoadMoreSentinel onVisible={loadMore} />}
            {!done && status !== "error" && CatalogMore && (
              <CatalogMore shown={products.length} total={total} loading={status === "loading"} onMore={loadMore} />
            )}
          </>
        )}
      </section>
    </>
  );
}

/**
 * Asks for the next page once the shopper is within roughly a screen of the end
 * of the list. Rendered only while there is more to load and nothing is in
 * flight, so every mount (after each page) checks again: a short page that
 * leaves the sentinel already in view keeps loading without a scroll.
 */
function LoadMoreSentinel({ onVisible }: { onVisible: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const callback = useRef(onVisible);
  useEffect(() => {
    callback.current = onVisible;
  }, [onVisible]);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) callback.current();
      },
      { rootMargin: "0px 0px 900px 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return <div ref={ref} aria-hidden className="h-px w-full" />;
}

/** A product tile's shape while its data is on the way (same grid cell). */
function ProductCardSkeleton() {
  return (
    <div
      aria-hidden
      className="flex h-full min-w-0 flex-col motion-safe:animate-pulse afisha:border-b afisha:border-r afisha:border-gray-900 afisha:pb-3 tungi:rounded-[24px] tungi:bg-gray-800 tungi:p-1.5 tungi:pb-3"
    >
      <div className="aspect-card w-full rounded-[20px] bg-gray-900/[0.05] dark:bg-white/[0.06]" />
      <div className="mt-2.5 px-0.5">
        <div className="mt-1 h-[18px] w-2/5 rounded-md bg-gray-900/[0.05] dark:bg-white/[0.06]" />
        <div className="mt-2.5 h-3.5 w-4/5 rounded-md bg-gray-900/[0.05] dark:bg-white/[0.06]" />
        <div className="mt-1.5 h-3.5 w-3/5 rounded-md bg-gray-900/[0.05] dark:bg-white/[0.06]" />
      </div>
    </div>
  );
}

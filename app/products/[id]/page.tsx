import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AuthDrawerProvider } from "../../components/AuthDrawerContext";
import { DesktopFooter } from "../../components/DesktopFooter";
import { DesktopHeader } from "../../components/DesktopHeader";
import { MobileNav } from "../../components/MobileNav";
import { ProductView, type RelatedProducts } from "../../components/ProductView";
import { toCatalogProduct } from "../../../lib/catalog-pages";
import { toAmount } from "../../../lib/format";
import { toOldPrice } from "../../../lib/product-badges";
import { optionGroups } from "../../../lib/product-options";
import { priceVaries, toVariants } from "../../../lib/product-variants";
import {
  getStoreCategories,
  getStoreInfo,
  getStoreProduct,
  getStoreProducts,
  type StoreProduct,
} from "../../../lib/store-api";
import { getStoreSlugServer } from "../../../lib/store-slug-server";
import { isMenu } from "../../../lib/menu";
import { jsonLd, productJsonLd, productWords } from "../../../lib/page-meta";
import { getSiteOrigin } from "../../../lib/site-url";
import { sampleProduct, sampleProducts, withDemoPictures } from "../../../lib/theme-preview";
import { getThemePreview } from "../../../lib/theme-preview-server";

/** Cards under the product: two rows on desktop, five on a phone. */
const RELATED = 10;

type Params = { params: Promise<{ id: string }> };

/**
 * Tab and share title: the product and the shop; the photo as the preview.
 * The same fetches as the page (identical requests are deduplicated within a
 * render), so this costs nothing extra.
 */
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const slug = await getStoreSlugServer();
  const preview = await getThemePreview();
  const sample = preview ? sampleProduct(preview, id) : null;
  const [productRes, infoRes] = await Promise.allSettled([sample ?? getStoreProduct(id, slug), getStoreInfo(slug)]);
  const product = productRes.status === "fulfilled" ? productRes.value : null;
  const shop = infoRes.status === "fulfilled" ? infoRes.value.name : null;
  if (!product) return {};

  // The layout's template puts the shop's name after it in the tab; a share
  // card shows no template, so it spells the shop out itself.
  const words = productWords(product, shop);
  return {
    title: product.name,
    description: words.description,
    alternates: { canonical: words.canonical },
    openGraph: {
      type: "website",
      title: words.shareTitle,
      description: words.description,
      ...(shop ? { siteName: shop } : {}),
      ...(words.image ? { images: [{ url: words.image, alt: product.name }] } : {}),
    },
  };
}

/**
 * More from the same shelf: the product's own category (in stock first, as
 * the backend orders it), without the product itself. When the category has
 * nothing else that can be bought, other products of the shop instead, under
 * their own honest title. A failed request leaves the section out.
 */
async function loadRelated(
  product: StoreProduct,
  slug: string | null,
  dress: (list: StoreProduct[]) => StoreProduct[],
): Promise<RelatedProducts | null> {
  const others = (list: StoreProduct[]) =>
    dress(
      list.filter((p) => p.id !== product.id && !product.variants?.some((v) => v.id === p.id)).slice(0, RELATED)
    ).map(toCatalogProduct);
  try {
    if (product.categoryId) {
      const res = await getStoreProducts({ category: product.categoryId, limit: RELATED + 1, slug });
      const same = others(res.products);
      if (same.some((p) => p.quantity >= 1 || p.preorder)) return { kind: "category", products: same };
    }
    const res = await getStoreProducts({ limit: RELATED + 1, slug });
    const shop = others(res.products);
    return shop.length > 0 ? { kind: "shop", products: shop } : null;
  } catch {
    return null;
  }
}

export default async function ProductPage({ params }: Params) {
  const { id } = await params;
  const slug = await getStoreSlugServer();
  // The owner trying a theme on (lib/theme-preview): a product without a photo
  // shows the theme's sample picture, and a shop with nothing on sale yet has
  // the home page's sample cards, which open here too.
  const preview = await getThemePreview();
  const dress = (list: StoreProduct[]) => (preview ? withDemoPictures(list, preview) : list);
  const sample = preview ? sampleProduct(preview, id) : null;

  const [found, infoRes, categoriesRes] = await Promise.all([
    sample ?? getStoreProduct(id, slug),
    getStoreInfo(slug).then(
      (v) => ({ ok: true as const, v }),
      () => ({ ok: false as const })
    ),
    getStoreCategories(slug).then(
      (v) => ({ ok: true as const, v }),
      () => ({ ok: false as const })
    ),
  ]);
  // A kitchen's address is its menu: a dish opens there, not on a shop page.
  if (infoRes.ok && isMenu(infoRes.v)) redirect("/");
  if (!found) notFound();
  const [product] = dress([found]);

  const info = infoRes.ok ? infoRes.v : null;
  const categoryName =
    product.categoryId && categoriesRes.ok
      ? categoriesRes.v.find((c) => c.id === product.categoryId)?.name ?? null
      : null;
  const related: RelatedProducts | null =
    sample && preview
      ? { kind: "shop", products: sampleProducts(preview).filter((p) => p.id !== id).map(toCatalogProduct) }
      : await loadRelated(product, slug, dress);
  const origin = await getSiteOrigin();

  return (
    <AuthDrawerProvider>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(productJsonLd(product, origin, info?.name ?? null, categoryName)) }}
      />
      <DesktopHeader store={info} />

      <main className="mx-auto max-w-7xl px-4 pb-[calc(var(--nav-total)_+_24px)] lg:pb-16">
        <ProductView
          // The picked choices are this product's own: start clean on another.
          key={product.id}
          product={{
            id: product.id,
            name: product.name,
            price: toAmount(product.priceOut),
            image: product.image ?? null,
            images: product.images ?? undefined,
            quantity: product.quantity,
            quantityType: product.quantityType,
            preorder: product.preorder === true,
            leadTime: product.leadTime?.trim() || null,
            options: optionGroups(product.options),
            variants: toVariants(product.variants),
            priceFrom: priceVaries(product.variants),
            description: product.description ?? null,
            oldPrice: toOldPrice(product.oldPrice, toAmount(product.priceOut)),
            isNew: product.isNew === true,
            popular: product.popular === true,
          }}
          category={categoryName && product.categoryId ? { id: product.categoryId, name: categoryName } : null}
          categoryId={product.categoryId ?? null}
          related={related}
          info={info}
        />
      </main>

      <MobileNav />
      <DesktopFooter store={info} />
    </AuthDrawerProvider>
  );
}

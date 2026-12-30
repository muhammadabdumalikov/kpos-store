import type { QuantityType } from "@/hooks/usePrice";
import { productMore, type ProductMore } from "./chinni-product";
import { toAmount } from "./format";
import { toOldPrice } from "./product-badges";
import { optionGroups, type OptionGroup } from "./product-options";
import { productPage, type ProductPage } from "./product-page";
import { priceVaries, toVariants, type ProductVariant } from "./product-variants";
import type { StoreProduct } from "./store-api";

/** A product opened to be bought: on its page, or in a theme's quick view. */
export type ProductViewProduct = {
  id: string;
  name: string;
  price: number;
  image: string | null;
  /** Every photo, main one first; absent when the shop gave only `image`. */
  images?: string[];
  quantity: number;
  quantityType: QuantityType;
  /** Taken on order: with no stock it says "Buyurtmaga" and can still be added. */
  preorder?: boolean;
  /** Free text after that label ("15–20 kun"). */
  leadTime?: string | null;
  /** Choice groups, already normalised (lib/product-options). */
  options?: OptionGroup[];
  /** Stock per size: one per combination the shop has, each a cart id of its own. */
  variants?: ProductVariant[] | null;
  /** The sizes sell at different prices; `price` is the lowest. */
  priceFrom?: boolean;
  /** Plain text; line breaks are kept. */
  description?: string | null;
  /** The price it was marked down from; null when there is no markdown. */
  oldPrice?: number | null;
  /** The shop's flags; one of them is shown above the name. */
  isNew?: boolean;
  popular?: boolean;
  /** The product's own page content; only some themes show it. */
  page?: ProductPage | null;
  /** What Chinni's page shows beyond `page`. */
  more?: ProductMore | null;
};

export function toProductView(product: StoreProduct): ProductViewProduct {
  const price = toAmount(product.priceOut);
  return {
    id: product.id,
    name: product.name,
    price,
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
    oldPrice: toOldPrice(product.oldPrice, price),
    isNew: product.isNew === true,
    popular: product.popular === true,
    page: productPage(product.page),
    more: productMore(product.page),
  };
}

import { useState } from "react";
import { useCart, useCartQty, useProductCartQty } from "@/lib/cart-store";
import type { OptionChoice } from "@/lib/product-options";
import { canPick, initialPicks, pickValue, pickedVariant, type Picked } from "@/lib/product-variants";
import type { ProductViewProduct } from "@/lib/product-view";
import { stockOf } from "@/lib/stock";

/**
 * What the shopper has chosen of a product (size, colour) and what that makes
 * of it: the cart line, the price, the stock and how many may still be added.
 * One implementation for the product page and a theme's quick view.
 */
export function useProductPicks(product: ProductViewProduct) {
  // One value per group, picked on chips. A group with a single value needs
  // no tap. The cart line is the product plus these choices, so another size
  // is another line with its own count.
  const groups = product.options ?? [];
  const variants = product.variants ?? null;
  const onOrderToo = product.preorder === true;
  const [picked, setPicked] = useState<Picked>(() =>
    variants
      ? initialPicks(variants, groups, product.id, onOrderToo)
      : Object.fromEntries(groups.filter((g) => g.values.length === 1).map((g) => [g.name, g.values[0]]))
  );
  // With stock per size, the picks name a product of its own: its price,
  // stock and photo take over, and it goes in the cart under its own id.
  const size = variants ? pickedVariant(variants, picked) : null;
  // The group the shopper was asked for after tapping Add without it.
  const [asked, setAsked] = useState<string | null>(null);
  const firstMissing = groups.find((g) => !picked[g.name])?.name ?? null;
  // While a choice is missing this matches no stored line (its value is
  // empty), so the control shows Add and `beforeAdd` asks for the choice.
  const choices: OptionChoice[] | undefined =
    groups.length > 0 ? groups.map((g) => ({ name: g.name, value: picked[g.name] ?? "" })) : undefined;
  const lineId = size?.id ?? product.id;
  const lineChoices = size ? undefined : choices;
  const qty = useCartQty(lineId, lineChoices);
  const ownQty = useProductCartQty(lineId);
  const cartLines = useCart();
  // What of this product is in the cart, whatever the size.
  const productQty = variants
    ? cartLines.reduce((n, l) => (variants.some((v) => v.id === l.id) ? n + l.qty : n), 0)
    : ownQty;

  const pick = (group: string, value: string) => {
    setPicked((prev) => (variants ? pickValue(variants, groups, prev, group, value, onOrderToo) : { ...prev, [group]: value }));
    if (asked === group) setAsked(null);
  };
  /** False, and the group is marked, while a choice is missing; `show` brings it into view. */
  const ready = (show?: (group: string) => void) => {
    if (!firstMissing) return true;
    setAsked(firstMissing);
    show?.(firstMissing);
    return false;
  };
  /** Stock per size: a value none of whose sizes with the other picks is left. */
  const gone = (group: string, value: string) => variants !== null && !canPick(variants, groups, picked, group, value, onOrderToo);

  const stock = stockOf(size ? size.quantity : product.quantity, product.preorder);
  const { max } = stock;
  return {
    groups,
    picked,
    size,
    asked,
    choices,
    lineId,
    lineChoices,
    productQty,
    pick,
    ready,
    gone,
    ...stock,
    price: size?.price ?? product.price,
    oldPrice: size ? size.oldPrice : product.oldPrice,
    // Stock is per product, not per choice: what the other lines of this
    // product hold is not available to this one.
    lineMax: max - (ownQty - qty),
    atCap: ownQty > 0 && ownQty >= max && Number.isFinite(max),
  };
}

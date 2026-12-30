"use client";

import { useId, useState } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import { useProductCartQty } from "@/lib/cart-store";
import { optionGroups, type OptionChoice } from "@/lib/product-options";
import { canPick, initialPicks, pickValue, pickedVariant, toVariants, type Picked } from "@/lib/product-variants";
import { stockOf } from "@/lib/stock";
import type { StoreProduct } from "@/lib/store-api";
import { focus } from "../parts";

// Choosing a size or colour in the quick look, by the product page's own rules
// (ProductView): with stock per size the picks name a product of its own,
// otherwise they go with the line.

export function useChoice(product: StoreProduct | null) {
  const groups = optionGroups(product?.options);
  const variants = toVariants(product?.variants);
  const preorder = product?.preorder === true;
  const [own, setOwn] = useState<Picked | null>(null);
  const [asked, setAsked] = useState<string | null>(null);
  const picked: Picked =
    own ?? (product && variants ? initialPicks(variants, groups, product.id, preorder) : Object.fromEntries(groups.filter((g) => g.values.length === 1).map((g) => [g.name, g.values[0]])));
  const size = variants ? pickedVariant(variants, picked) : null;
  const missing = groups.find((g) => !picked[g.name])?.name ?? null;
  const options: OptionChoice[] | undefined = groups.length > 0 && !size ? groups.map((g) => ({ name: g.name, value: picked[g.name] ?? "" })) : undefined;
  const id = size?.id ?? product?.id ?? "";
  const stock = stockOf(size ? size.quantity : (product?.quantity ?? 0), preorder);
  return {
    groups,
    picked,
    asked,
    size,
    options,
    id,
    missing,
    soldOut: stock.soldOut,
    /** What the shop has; the lines of the product's other choices hold a part of it (`held`). */
    max: stock.max,
    held: useProductCartQty(id),
    gone: (group: string, value: string) => variants !== null && !canPick(variants, groups, picked, group, value, preorder),
    pick: (group: string, value: string) => {
      setOwn(variants ? pickValue(variants, groups, picked, group, value, preorder) : { ...picked, [group]: value });
      if (asked === group) setAsked(null);
    },
    /** False, and the group is marked, while a choice is missing. */
    ready: () => {
      setAsked(missing);
      return missing === null;
    },
  };
}

export function Choice({ choice }: { choice: ReturnType<typeof useChoice> }) {
  const { t } = useTranslations();
  const id = useId();
  return (
    <>
      {choice.groups.map((g, i) => (
        <div key={g.name} role="group" aria-labelledby={`${id}-${i}`} data-asked={choice.asked === g.name || undefined} className="shabnam-pick">
          <p id={`${id}-${i}`}>
            {g.name}
            {choice.picked[g.name] && (
              <>
                : <b>{choice.picked[g.name]}</b>
              </>
            )}
          </p>
          <div>
            {g.values.map((v) => {
              const gone = choice.gone(g.name, v);
              return (
                <button key={v} type="button" aria-pressed={choice.picked[g.name] === v} disabled={gone} aria-label={gone ? `${v}, ${t("product.soldOut")}` : undefined} onClick={() => choice.pick(g.name, v)} className={focus}>
                  {v}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <p role="alert" className="shabnam-pick" hidden={!choice.asked} data-asked>
        {choice.asked && <span className="text-error-600">{t("productOptions.missing").replace("{name}", choice.asked)}</span>}
      </p>
    </>
  );
}

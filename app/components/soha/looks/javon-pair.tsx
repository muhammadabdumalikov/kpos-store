"use client";

import { useEffect, useRef, useState } from "react";
import { isWeighed, usePrice } from "@/hooks/usePrice";
import { useTranslations } from "@/hooks/useTranslations";
import { useCartQty, useProductCartQty } from "@/lib/cart-store";
import { formatAmount } from "@/lib/format";
import { toOldPrice } from "@/lib/product-badges";
import { optionGroups, type OptionChoice } from "@/lib/product-options";
import { canPick, initialPicks, pickValue, pickedVariant, priceVaries, toVariants, valuesOnSale, type Picked } from "@/lib/product-variants";
import { onOrderLabel, stockOf } from "@/lib/stock";
import { fetchStoreProduct, type StoreProduct } from "@/lib/store-api";
import { getStoreSlugClient } from "@/lib/store-slug";
import type { ThemeShot } from "@/lib/theme-media";
import { pagePreview, sampleProduct } from "@/lib/theme-preview";
import { AddControl } from "../../AddControl";
import type { HomeProduct } from "../../HomeContent";
import { focus } from "../parts";

// One pair of Javon's, wherever a picture shows it: which product it is, and
// its label with the sizes and the add button.

const EASE = "cubic-bezier(.2,.75,.15,1)";

// A product with its sizes and the stock of each, once per page view.
const details = new Map<string, Promise<StoreProduct | null>>();
function loadDetails(id: string): Promise<StoreProduct | null> {
  let job = details.get(id);
  if (!job) {
    const preview = pagePreview();
    const sample = preview ? sampleProduct(preview, id) : null;
    job = sample ? Promise.resolve(sample) : fetchStoreProduct(id, getStoreSlugClient());
    job.catch(() => details.delete(id));
    details.set(id, job);
  }
  return job;
}

function toPair(p: StoreProduct): HomeProduct {
  const price = Number(p.priceOut) || 0;
  const groups = optionGroups(p.options);
  return {
    id: p.id,
    name: p.name,
    price,
    image: p.image ?? undefined,
    quantity: p.quantity,
    quantityType: p.quantityType,
    preorder: p.preorder === true,
    leadTime: p.leadTime?.trim() || null,
    hasOptions: groups.length > 0,
    priceFrom: priceVaries(p.variants),
    oldPrice: toOldPrice(p.oldPrice, price),
    categoryId: p.categoryId,
    optionValues: valuesOnSale(p, groups[0]),
  };
}

/**
 * The product in a picture: from the ones the page holds, else asked for.
 * Null while it loads, and for good when the shop no longer sells it: the
 * picture then stands without a name or a price.
 */
export function useShotPair(shot: ThemeShot | null | undefined, held: HomeProduct[]): HomeProduct | null {
  const id = shot?.productId ?? null;
  const here = id ? (held.find((p) => p.id === id) ?? null) : null;
  const [asked, setAsked] = useState<HomeProduct | null>(null);
  const missing = id !== null && !here;
  useEffect(() => {
    if (!missing || !id) return;
    let live = true;
    loadDetails(id).then(
      (found) => live && setAsked(found ? toPair(found) : null),
      () => {},
    );
    return () => {
      live = false;
    };
  }, [missing, id]);
  return here ?? (asked?.id === id ? asked : null);
}

/**
 * The label on the end of a shoe box: the name, the price, the sizes. The choices and the stock per size come with the
 * product itself; until they do, the sizes the list already knows hold their
 * place. The button asks for a missing choice by shaking its row.
 */
export function PairLabel({ product: p }: { product: HomeProduct }) {
  const { t } = useTranslations();
  const { format, partsFrom } = usePrice();
  const rows = useRef<Record<string, HTMLDivElement | null>>({});
  const [full, setFull] = useState<StoreProduct | null | undefined>(p.hasOptions ? undefined : null);
  const [picked, setPicked] = useState<Picked>({});

  useEffect(() => {
    if (!p.hasOptions) return;
    let live = true;
    loadDetails(p.id).then(
      (found) => {
        if (!live) return;
        setFull(found);
        if (!found) return;
        const groups = optionGroups(found.options);
        const variants = toVariants(found.variants);
        setPicked(
          variants
            ? initialPicks(variants, groups, p.id, found.preorder === true)
            : Object.fromEntries(groups.filter((g) => g.values.length === 1).map((g) => [g.name, g.values[0]])),
        );
      },
      () => live && setFull(null),
    );
    return () => {
      live = false;
    };
  }, [p.id, p.hasOptions]);

  const groups = optionGroups(full?.options);
  const variants = toVariants(full?.variants);
  const preorder = (full?.preorder ?? p.preorder) === true;
  const size = variants ? pickedVariant(variants, picked) : null;
  const missing = groups.find((g) => !picked[g.name])?.name ?? null;
  const choices: OptionChoice[] | undefined = groups.length > 0 ? groups.map((g) => ({ name: g.name, value: picked[g.name] ?? "" })) : undefined;
  const lineId = size?.id ?? p.id;
  const lineChoices = size ? undefined : choices;
  const qty = useCartQty(lineId, lineChoices);
  const ownQty = useProductCartQty(lineId);
  const { max, soldOut } = stockOf(size ? size.quantity : p.quantity, preorder);
  const loading = full === undefined;
  const from = p.priceFrom ? partsFrom(p.price) : null;
  const price = size ? format(size.price, p.quantityType) : from ? `${from.amount} ${from.suffix}`.trim() : format(p.price, p.quantityType);

  const ask = (group: string) => {
    const row = rows.current[group];
    row?.animate(
      [{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(0)" }],
      { duration: 330, easing: EASE },
    );
    row?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus({ preventScroll: true });
  };
  const pick = (group: string, value: string) =>
    setPicked((prev) => (variants ? pickValue(variants, groups, prev, group, value, preorder) : { ...prev, [group]: value }));

  return (
    <div className="pair-label">
      <div className="pair-what">
        <h2 className="line-clamp-2 break-words">{p.name}</h2>
        <p className="tabular-nums">
          <strong>{price}</strong>
          {!size && p.oldPrice ? <s>{formatAmount(p.oldPrice)}</s> : null}
          {preorder && <span>{onOrderLabel(t("preorder.label"), full?.leadTime ?? p.leadTime)}</span>}
        </p>
      </div>
      <div className="pair-sizes">
        {loading && (p.optionValues?.length ?? 0) > 0 && (
          <div className="pair-row no-scrollbar" aria-hidden>
            {p.optionValues!.map((v) => (
              <span key={v} className="pair-size">
                {v}
              </span>
            ))}
          </div>
        )}
        {groups.map((g) => (
          <div
            key={g.name}
            ref={(el) => {
              rows.current[g.name] = el;
            }}
            className="pair-row no-scrollbar"
            role="group"
            aria-label={g.name}
          >
            {g.values.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={picked[g.name] === value}
                disabled={variants ? !canPick(variants, groups, picked, g.name, value, preorder) : false}
                onClick={() => pick(g.name, value)}
                className={`pair-size ${focus}`}
              >
                {value}
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="pair-add">
        {loading ? (
          <span className="pair-pill" aria-hidden />
        ) : missing ? (
          <button type="button" className={`pair-pill ${focus}`} onClick={() => ask(missing)}>
            {t("productOptions.missing").replace("{name}", missing)}
          </button>
        ) : (
          <AddControl
            id={lineId}
            name={p.name}
            price={size?.price ?? p.price}
            max={max - (ownQty - qty)}
            soldOut={soldOut}
            unit={isWeighed(p.quantityType) ? t("common.unitKg") : null}
            size="lg"
            tone="primary"
            options={lineChoices}
          />
        )}
      </div>
    </div>
  );
}

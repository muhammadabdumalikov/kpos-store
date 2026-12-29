"use client";

import Link from "@/app/components/ShopLink";
import { useEffect, useId, useRef, useState } from "react";
import { isWeighed, usePrice } from "@/hooks/usePrice";
import type { useProductPicks } from "@/hooks/useProductPicks";
import { useTranslations } from "@/hooks/useTranslations";
import { formatAmount } from "@/lib/format";
import type { OptionGroup } from "@/lib/product-options";
import type { ProductViewProduct } from "@/lib/product-view";
import { onOrderLabel } from "@/lib/stock";
import type { StoreInfo } from "@/lib/store-api";
import { AddControl } from "../../AddControl";
import { AskPriceButton } from "../../AskPriceButton";
import { ChevronDownIcon } from "../../icons/ShopIcons";
import { focus } from "../parts";

// What Qator's product page and its quick view share: the product's label and
// price as this theme says them, its choices as lists that open, the button.

type Picks = ReturnType<typeof useProductPicks>;

/** The label, the price and the old price of what is picked. */
export function useOffer(product: ProductViewProduct, picks: Picks) {
  const { t } = useTranslations();
  const { parts, partsFrom } = usePrice();
  const { price, oldPrice, soldOut, lowStock, onOrder, max, size } = picks;
  const weighed = isWeighed(product.quantityType);
  const priceless = price <= 0;
  const { amount, suffix } = priceless ? { amount: t("product.priceOnRequest"), suffix: "" } : product.priceFrom && !size ? partsFrom(price) : parts(price, product.quantityType);
  return {
    unit: weighed ? t("common.unitKg") : null,
    priceless,
    price: `${amount} ${suffix}`.trim(),
    was: !soldOut && !priceless && oldPrice && oldPrice > price ? formatAmount(oldPrice) : null,
    /** The shop's flag, in the theme's blue; a sold-out product shows none. */
    flag: soldOut ? null : product.popular ? t("product.badgePopular") : product.isNew ? t("product.badgeNew") : null,
    /** What the shopper should know of the stock. */
    stock: soldOut
      ? t("product.soldOut")
      : lowStock
        ? t(weighed ? "product.onlyLeftKg" : "product.onlyLeft").replace("{count}", String(max))
        : onOrder
          ? onOrderLabel(t("preorder.label"), product.leadTime)
          : null,
  };
}

/** One choice (a size, a colour) as a field that opens its list. */
function Choice({ group, value, asked, gone, onPick }: { group: OptionGroup; value: string | null; asked: boolean; gone: (value: string) => boolean; onPick: (value: string) => void }) {
  const { t } = useTranslations();
  const id = useId();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const only = group.values.length === 1;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    const items = [...(list.current?.querySelectorAll<HTMLElement>("button:not(:disabled)") ?? [])];
    (items.find((el) => el.getAttribute("aria-selected") === "true") ?? items[0])?.focus({ preventScroll: true });
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const shut = () => {
    setOpen(false);
    button.current?.focus({ preventScroll: true });
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === "Escape") {
      // Not the panel it stands in.
      e.preventDefault();
      e.stopPropagation();
      shut();
    } else if (e.key === "Tab") setOpen(false);
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const items = [...(list.current?.querySelectorAll<HTMLElement>("button:not(:disabled)") ?? [])];
      const at = items.indexOf(document.activeElement as HTMLElement);
      items[(at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
    }
  };

  return (
    <div
      ref={root}
      className="qator-choice"
      data-open={open || undefined}
      data-asked={asked || undefined}
      onKeyDown={onKey}
    >
      <button ref={button} type="button" disabled={only} aria-haspopup="listbox" aria-expanded={open} aria-controls={id} aria-label={`${group.name}: ${value ?? t("productOptions.choose")}`} onClick={() => setOpen((v) => !v)} className={focus}>
        <span className="truncate">{value ? `${group.name}: ${value}` : group.name}</span>
        <small>{value ? (gone(value) ? t("product.soldOut") : t("product.inStock")) : t("productOptions.choose")}</small>
        {!only && <ChevronDownIcon className="h-4 w-4" strokeWidth={1.4} />}
      </button>
      <div className="qator-choices" inert={!open}>
        <ul ref={list} id={id} role="listbox" aria-label={group.name}>
          {group.values.map((v) => (
            <li key={v} role="presentation">
              <button
                type="button"
                role="option"
                aria-selected={v === value}
                disabled={gone(v)}
                onClick={() => {
                  onPick(v);
                  shut();
                }}
              >
                <span className="truncate">{v}</span>
                <small>{gone(v) ? t("product.soldOut") : t("product.inStock")}</small>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** The choices, the button and what it answers. `phoneBar`: on a phone the page has the button in a bar of its own. */
export function QatorBuy({ product, info, picks, phoneBar = false }: { product: ProductViewProduct; info: StoreInfo | null; picks: Picks; phoneBar?: boolean }) {
  const { t } = useTranslations();
  const { groups, picked, asked, gone, pick, productQty, atCap } = picks;
  return (
    <div className="qator-buy">
      {groups.map((group) => (
        <Choice
          key={group.name}
          group={group}
          value={picked[group.name] ?? null}
          asked={asked === group.name}
          gone={(value) => gone(group.name, value)}
          onPick={(value) => pick(group.name, value)}
        />
      ))}
      <div className="qator-buy-row" data-page={phoneBar || undefined}>
        <QatorAdd product={product} info={info} picks={picks} />
        {productQty > 0 && (
          <Link href="/cart" className={`qator-button qator-button--line ${focus}`}>
            {t("cartBar.open")}
          </Link>
        )}
      </div>
      <p aria-live="polite" className="qator-answer">
        {asked ? <span data-asked>{t("productOptions.missing").replace("{name}", asked)}</span> : atCap ? t("product.allInCart") : null}
      </p>
    </div>
  );
}

/** "Savatga qo'shish", then the stepper; the seller's chat for a product with no price. */
export function QatorAdd({ product, info, picks, aside }: { product: ProductViewProduct; info: StoreInfo | null; picks: Picks; aside?: string }) {
  const { t } = useTranslations();
  const at = useRef<HTMLDivElement>(null);
  const { groups, choices, lineId, lineChoices, lineMax, soldOut, price, ready } = picks;
  // The missing choice comes into view, wherever this button stands.
  const show = () =>
    requestAnimationFrame(() => at.current?.closest(".qator-item, .qator-quick")?.querySelector(".qator-choice[data-asked]")?.scrollIntoView({ block: "center", behavior: "smooth" }));
  if (price <= 0) return <AskPriceButton info={info} name={product.name} choices={choices} />;
  return (
    <div ref={at} className="min-w-0 flex-1">
      <AddControl
        id={lineId}
        name={product.name}
        price={price}
        max={lineMax}
        soldOut={soldOut}
        unit={isWeighed(product.quantityType) ? t("common.unitKg") : null}
        size="lg"
        tone="primary"
        aside={aside}
        options={lineChoices}
        beforeAdd={groups.length > 0 ? () => ready(show) : undefined}
      />
    </div>
  );
}

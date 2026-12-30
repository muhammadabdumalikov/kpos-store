"use client";

import { useEffect, useRef, useState } from "react";
import { useStoreTheme } from "@/context/StoreThemeContext";
import { useTranslations } from "@/hooks/useTranslations";
import { refreshPriceSnapshot, setLineQty, useCartQty, useProductCartQty } from "@/lib/cart-store";
import type { OptionChoice } from "@/lib/product-options";
import { trackAddToCart } from "@/lib/tracking";
import { BagIcon, MinusIcon, PlusIcon } from "./icons/ShopIcons";

export type AddControlSize = "md" | "lg";
/** "quiet": a tinted add pill (the card, where the cart bar is the loud thing).
 *  "primary": a brand add pill (the product page, where adding is the action). */
export type AddControlTone = "quiet" | "primary";
/** "pill": a full-width pill with a label (the product page).
 *  "corner": a round "+" that sits on the card's photo and grows into the
 *  stepper along the photo's bottom edge once the product is in the cart.
 *  "inline": the Afisha and Tungi cards' "+" beside the price; the card moves
 *  the stepper to a row of its own once the product is in the cart. */
export type AddControlShape = "pill" | "corner" | "inline";

// Everything that differs between the card (md) and the product page (lg).
const SIZES: Record<
  AddControlSize,
  { height: string; step: string; icon: string; label: string; qty: string; unit: string }
> = {
  md: {
    height: "h-11",
    step: "h-11 w-11",
    icon: "h-[18px] w-[18px]",
    label: "text-[14px]",
    qty: "text-[15px]",
    unit: "text-[13px]",
  },
  lg: {
    height: "h-[52px]",
    step: "h-[52px] w-[52px]",
    icon: "h-5 w-5",
    label: "text-[16px]",
    qty: "text-[18px]",
    unit: "text-[14px]",
  },
};

const TONES: Record<AddControlTone, string> = {
  quiet:
    "bg-gray-900/[0.05] text-gray-900 hover:bg-gray-900/[0.08] focus-visible:ring-2 focus-visible:ring-brand-500/60 dark:bg-white/[0.07] dark:text-white dark:hover:bg-white/[0.11]",
  // The primary colour is the shop's accent; a theme may swap it (globals.css).
  primary:
    "bg-primary text-on-primary hover:bg-primary-hover focus-visible:ring-4 focus-visible:ring-primary/30",
};

/** Labels on the theme's buttons: Jurnal's letter-spaced caps, Afisha's mono caps. */
const THEMED_LABEL = "jurnal:text-[13px] jurnal:font-medium jurnal:uppercase jurnal:tracking-[0.16em] afisha:uppercase afisha:tracking-[0.06em]";

/** The product page's brand pill, for an action that stands where "Savatga
 *  qoʼshish" would (a product with no price asks the seller instead). */
export const PRIMARY_PILL_LG = `add-pill flex ${SIZES.lg.height} w-full items-center justify-center gap-1.5 rounded-full ${SIZES.lg.label} font-bold transition-[background-color,transform] duration-100 focus-visible:outline-none motion-safe:active:scale-[0.97] ${TONES.primary} ${THEMED_LABEL}`;

/** The inline "+" (Afisha, Tungi): a 44px target around a smaller mark. A
 *  trade theme repaints Tungi's through `.add-mark`, and the label button
 *  through `.add-pill` (app/globals.css). */
const INLINE_MARK: Record<string, string> = {
  afisha: "h-9 w-9 border border-gray-900 bg-brand-300 text-gray-900 group-hover/add:bg-brand-200",
  tungi: "h-9 w-9 rounded-full bg-white text-gray-950 group-hover/add:bg-gray-200",
};

/**
 * Add to cart, then a stepper in the same place: stops at the whole quantity
 * on hand, a decrement from 1 removes the line, and it never navigates. One
 * implementation for the product card and the product page.
 *
 * With `options` it drives the cart line for exactly those choices, so the
 * same product in another size is its own line with its own count.
 */
export function AddControl({
  id,
  name,
  price,
  max,
  soldOut,
  unit,
  size = "md",
  tone = "quiet",
  shape = "pill",
  glyph = "plus",
  words,
  aside,
  options,
  beforeAdd,
  box = false,
}: {
  id: string;
  name: string;
  price: number;
  /** Whole units this line may hold (Infinity when stock is unknown or the
   *  product is taken on order). */
  max: number;
  soldOut: boolean;
  /** "kg" for weighed goods, shown after the count; null for pieces. */
  unit: string | null;
  size?: AddControlSize;
  tone?: AddControlTone;
  shape?: AddControlShape;
  /** What the "corner" and "inline" add buttons draw: a plus, or the cart's bag
   *  where a theme's trade says "to cart" (electronics). */
  glyph?: "plus" | "bag";
  /** The add button's words, for a theme that says it its own way; the tone's otherwise. */
  words?: string;
  /** Said at the far end of the pill's add button and its stepper (Qator's phone: the price). */
  aside?: string;
  /** The choices this line is for; omit for a product without options. */
  options?: OptionChoice[];
  /** Asked before a new line is added; returning false cancels the add (the
   *  product page uses it to ask for a missing choice). */
  beforeAdd?: () => boolean;
  /** A theme's product page: a quantity box beside the button, which adds that
   *  many to the line each time (SohaPages.buyBox). Pill shape only. */
  box?: boolean;
}) {
  const { t } = useTranslations();
  const theme = useStoreTheme();
  const qty = useCartQty(id, options);
  const inCart = qty > 0;
  const atCap = qty >= max;
  // Nothing left for a new line: the product's other lines hold all of it.
  const noRoom = !inCart && !soldOut && max < 1;
  const s = SIZES[size];

  // Keyboard focus follows the control across its two shapes: adding moves it
  // to "+", removing the last unit moves it back to "Add".
  const addRef = useRef<HTMLButtonElement>(null);
  const plusRef = useRef<HTMLButtonElement>(null);
  const focusAfter = useRef<"add" | "plus" | null>(null);
  useEffect(() => {
    if (focusAfter.current === "plus" && inCart) plusRef.current?.focus();
    if (focusAfter.current === "add" && !inCart) addRef.current?.focus();
    focusAfter.current = null;
  }, [inCart]);

  // A card showing a newer price than the one stored with the line updates it,
  // so the cart bar's total does not drift from what the shop now charges.
  useEffect(() => {
    if (inCart) refreshPriceSnapshot(id, price);
  }, [inCart, id, price]);

  // No price (the shop keeps prices in its DMs): nothing to add. The card
  // says so in its price slot; the product page asks the seller instead.
  if (price <= 0 && !inCart) return null;

  if (soldOut && !inCart) {
    // On the card the photo already carries a "sold out" badge.
    if (shape === "corner" || shape === "inline") return null;
    return (
      <span
        className={`flex ${s.height} w-full select-none items-center justify-center rounded-full ${s.label} font-semibold text-gray-400 ring-1 ring-inset ring-gray-900/[0.08] dark:text-gray-500 dark:ring-white/[0.08]`}
      >
        {t("product.soldOut")}
      </span>
    );
  }

  if (box && shape === "pill") {
    return <BuyBox id={id} name={name} price={price} max={max} qty={qty} unit={unit} options={options} beforeAdd={beforeAdd} />;
  }

  if (!inCart) {
    const label = words ?? (tone === "primary" ? t("product.addToCart") : t("product.add"));
    const add = (e: React.MouseEvent) => {
      if (noRoom) return;
      if (beforeAdd && !beforeAdd()) return;
      if (e.detail === 0) focusAfter.current = "plus";
      setLineQty(id, 1, price, options);
      // Ad trackers: a new line in the cart; the stepper after it is not re-counted.
      trackAddToCart({ id, name, price }, 1);
    };
    if (shape === "corner") {
      return (
        <button
          ref={addRef}
          type="button"
          aria-disabled={noRoom || undefined}
          onClick={add}
          aria-label={`${noRoom ? t("product.maxReached") : label}: ${name}`}
          className={`add-corner pointer-events-auto flex ${s.step} shrink-0 items-center justify-center rounded-full bg-white text-gray-900 ring-1 ring-gray-900/[0.08] transition-[background-color,transform] duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/60 ${
            noRoom ? "cursor-not-allowed opacity-40" : "hover:bg-gray-50 motion-safe:active:scale-90"
          }`}
        >
          {/* Jurnal draws in hairlines. */}
          {glyph === "bag" ? <BagIcon className="h-5 w-5" strokeWidth={1.8} /> : <PlusIcon className="h-5 w-5" strokeWidth={theme === "jurnal" ? 1.5 : 2.2} />}
        </button>
      );
    }
    if (shape === "inline") {
      return (
        <button
          ref={addRef}
          type="button"
          aria-disabled={noRoom || undefined}
          onClick={add}
          aria-label={`${noRoom ? t("product.maxReached") : label}: ${name}`}
          className={`group/add -m-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full outline-none focus-visible:[&>span]:ring-2 focus-visible:[&>span]:ring-brand-400 focus-visible:[&>span]:ring-offset-2 focus-visible:[&>span]:ring-offset-white dark:focus-visible:[&>span]:ring-offset-gray-900 ${
            noRoom ? "cursor-not-allowed opacity-40" : "motion-safe:active:scale-90"
          }`}
        >
          <span className={`add-mark flex items-center justify-center transition-colors duration-100 ${INLINE_MARK[theme] ?? INLINE_MARK.tungi}`}>
            {glyph === "bag" ? (
              <BagIcon className="h-5 w-5" strokeWidth={1.8} />
            ) : (
              <PlusIcon className={theme === "afisha" ? "h-4 w-4" : "h-[18px] w-[18px]"} strokeWidth={theme === "afisha" ? 3 : 2.6} />
            )}
          </span>
        </button>
      );
    }
    return (
      <button
        ref={addRef}
        type="button"
        aria-disabled={noRoom || undefined}
        onClick={add}
        aria-label={`${noRoom ? t("product.maxReached") : label}: ${name}`}
        className={`add-pill flex ${s.height} w-full items-center justify-center gap-1.5 rounded-full ${s.label} font-bold transition-[background-color,transform] duration-100 focus-visible:outline-none ${
          noRoom ? "cursor-not-allowed opacity-40" : "motion-safe:active:scale-[0.97]"
        } ${TONES[tone]} ${THEMED_LABEL}`}
      >
        <PlusIcon className={s.icon} strokeWidth={2.2} />
        {label}
        {aside && <span className="ml-auto whitespace-nowrap tabular-nums">{aside}</span>}
      </button>
    );
  }

  // On the primary colour, which a theme may make light (Tungi): the hover
  // tint and the focus ring follow the text colour on it.
  const stepBtn = `flex ${s.step} shrink-0 items-center justify-center rounded-full transition-[background-color,transform] duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-on-primary/80`;

  return (
    <div
      role="group"
      aria-label={name}
      className={`add-stepper ${shape === "corner" ? "pointer-events-auto " : ""}flex ${s.height} w-full items-center justify-between rounded-full bg-primary text-on-primary motion-safe:animate-[popover-in_0.16s_cubic-bezier(0.23,1,0.32,1)]`}
    >
      <button
        type="button"
        onClick={(e) => {
          if (qty === 1 && e.detail === 0) focusAfter.current = "add";
          setLineQty(id, qty - 1, price, options);
        }}
        aria-label={`${t("cart.decrease")}: ${name}`}
        className={`${stepBtn} hover:bg-on-primary/15 motion-safe:active:scale-90`}
      >
        <MinusIcon className={s.icon} strokeWidth={2.4} />
      </button>
      <span className={`min-w-0 truncate text-center ${s.qty} font-bold tabular-nums`} aria-hidden>
        {qty}
        {unit && <span className={`ml-0.5 ${s.unit} font-semibold text-on-primary/80`}>{unit}</span>}
      </span>
      <span className="sr-only" role="status">
        {t("product.inCart").replace("{count}", unit ? `${qty} ${unit}` : String(qty))}
      </span>
      <button
        ref={plusRef}
        type="button"
        aria-disabled={atCap || undefined}
        onClick={() => {
          if (!atCap) setLineQty(id, qty + 1, price, options);
        }}
        aria-label={atCap ? `${t("product.maxReached")}: ${name}` : `${t("cart.increase")}: ${name}`}
        className={`${stepBtn} ${
          atCap ? "cursor-not-allowed opacity-40" : "hover:bg-on-primary/15 motion-safe:active:scale-90"
        }`}
      >
        <PlusIcon className={s.icon} strokeWidth={2.4} />
      </button>
    </div>
  );
}

/** The quantity box and the add button side by side. The number is what this tap
 *  adds, on top of what the line already holds, and never more than is left. */
function BuyBox({
  id,
  name,
  price,
  max,
  qty,
  unit,
  options,
  beforeAdd,
}: {
  id: string;
  name: string;
  price: number;
  max: number;
  /** What the line already holds. */
  qty: number;
  unit: string | null;
  options?: OptionChoice[];
  beforeAdd?: () => boolean;
}) {
  const { t } = useTranslations();
  const [wanted, setWanted] = useState(1);
  const left = Math.max(0, max - qty);
  const count = Math.min(wanted, Math.max(1, left));
  const full = left < 1;
  const step = "flex h-[52px] w-11 shrink-0 items-center justify-center outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500/60 disabled:opacity-30";

  return (
    <div className="buy-box flex w-full items-stretch gap-3">
      <div data-part="quantity" role="group" aria-label={`${t("cart.quantity")}: ${name}`} className="flex h-[52px] shrink-0 items-center rounded-full bg-gray-900/[0.05] dark:bg-white/[0.07]">
        <button type="button" aria-label={t("cart.decrease")} disabled={count <= 1} onClick={() => setWanted(count - 1)} className={step}>
          <MinusIcon className="h-4 w-4" />
        </button>
        <input
          type="tel"
          inputMode="numeric"
          value={String(count)}
          onChange={(e) => {
            const n = Number.parseInt(e.target.value.replace(/\D/g, ""), 10);
            if (Number.isFinite(n)) setWanted(Math.max(1, n));
          }}
          aria-label={unit ? `${t("cart.quantity")}, ${unit}` : t("cart.quantity")}
          className="h-full w-9 bg-transparent p-0 text-center text-[16px] tabular-nums outline-none"
        />
        <button type="button" aria-label={t("cart.increase")} disabled={count >= left} onClick={() => setWanted(count + 1)} className={step}>
          <PlusIcon className="h-4 w-4" />
        </button>
      </div>
      <button
        type="button"
        aria-disabled={full || undefined}
        aria-label={`${full ? t("product.maxReached") : t("product.addToCart")}: ${name}`}
        onClick={() => {
          if (full || (beforeAdd && !beforeAdd())) return;
          setLineQty(id, qty + count, price, options);
          trackAddToCart({ id, name, price }, count);
          setWanted(1);
        }}
        className={`add-pill flex h-[52px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-4 text-[16px] font-bold transition-[background-color,transform] duration-100 focus-visible:outline-none ${
          full ? "cursor-not-allowed opacity-40" : "motion-safe:active:scale-[0.97]"
        } ${TONES.primary}`}
      >
        {t("product.addToCart")}
      </button>
      <span className="sr-only" role="status">
        {qty > 0 && t("product.inCart").replace("{count}", unit ? `${qty} ${unit}` : String(qty))}
      </span>
    </div>
  );
}

/**
 * The card's mark for a product with choices (size, colour): they are made on
 * the product page, so the card adds nothing itself. Once some are in the cart
 * it says how many, across every choice.
 */
export function CartCount({ id, unit }: { id: string; unit: string | null }) {
  const { t } = useTranslations();
  const qty = useProductCartQty(id);
  if (qty <= 0) return null;

  return (
    <span className="flex h-8 min-w-8 items-center justify-center rounded-full bg-primary px-2.5 text-[14px] font-bold tabular-nums text-on-primary">
      <span aria-hidden>
        {qty}
        {unit && <span className="ml-0.5 text-[12px] font-semibold text-on-primary/80">{unit}</span>}
      </span>
      <span className="sr-only" role="status">
        {t("product.inCart").replace("{count}", unit ? `${qty} ${unit}` : String(qty))}
      </span>
    </span>
  );
}

"use client";

import { useState, type ReactNode } from "react";
import Link from "@/app/components/ShopLink";
import { useTranslations } from "@/hooks/useTranslations";
import { setLineQty, useCartQty } from "@/lib/cart-store";
import type { OptionChoice } from "@/lib/product-options";
import { trackAddToCart } from "@/lib/tracking";
import { BagIcon, ChevronDownIcon, MinusIcon, PlusIcon } from "../../icons/ShopIcons";
import { useReveal } from "../motion";
import { CategoryPhoto, focus } from "../parts";

// What Shabnam's home page (shabnam.tsx) and its other pages
// (shabnam-pages.tsx) are both made from.

/** A block that rises into place when it is first scrolled to. */
export function Rise({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useReveal<HTMLDivElement>();
  return (
    <div ref={ref} className={`shabnam-rise ${className}`}>
      {children}
    </div>
  );
}

/** A title with its end in the italic serif: the last short sentence, else the last word. One word stays plain. */
function splitTitle(text: string): [string, string] {
  const words = text.trim().split(/\s+/);
  if (words.length < 2) return [text, ""];
  let at = words.length - 1;
  for (let i = words.length - 2; i >= Math.max(0, words.length - 4); i--) {
    if (/[.!?:,]$/.test(words[i])) {
      at = i + 1;
      break;
    }
  }
  return [words.slice(0, at).join(" "), words.slice(at).join(" ")];
}

export function Title({ text }: { text: string }) {
  const [plain, end] = splitTitle(text);
  return (
    <>
      {plain}
      {end && (
        <>
          {" "}
          <em className="shabnam-em">{end}</em>
        </>
      )}
    </>
  );
}

/** A picture with words low on it, from edge to edge of its cell. */
export function PictureLink({ href, image, name, action, className }: { href: string; image: string | null; name: string; action?: string; className: string }) {
  return (
    <Link href={href} aria-label={action ? `${action}: ${name}` : name} className={`shabnam-picture ${className} ${focus}`}>
      <CategoryPhoto src={image} className="shabnam-picture-img" />
      <span className="shabnam-picture-words">
        <span className="shabnam-picture-name line-clamp-3 break-words">{name}</span>
        {action && <span className="shabnam-btn shabnam-btn--line">{action}</span>}
      </span>
    </Link>
  );
}

/** One folding section; the native element, so it opens without a script and by the keyboard. */
export function Fold({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="shabnam-fold">
      <summary className={focus}>
        {title}
        <ChevronDownIcon className="h-4 w-4" strokeWidth={1.4} />
      </summary>
      <div>{children}</div>
    </details>
  );
}

export type Line = { id: string; name: string; price: number; max: number; options?: OptionChoice[]; beforeAdd?: () => boolean };

/** Adds to the line, on top of what it holds and never more than is left. */
export function useAdd({ id, name, price, max, options, beforeAdd }: Line) {
  const qty = useCartQty(id, options);
  const left = Math.max(0, max - qty);
  return {
    qty,
    left,
    add: (count: number) => {
      if (beforeAdd && !beforeAdd()) return false;
      const more = Math.min(count, left);
      if (more > 0) {
        setLineQty(id, qty + more, price, options);
        trackAddToCart({ id, name, price }, more);
      }
      return true;
    },
  };
}

/** Minus, the count, plus: how many to add, never more than is left. */
export function Step({ count, left, onChange }: { count: number; left: number; onChange: (count: number) => void }) {
  const { t } = useTranslations();
  return (
    <div role="group" aria-label={t("cart.quantity")} className="shabnam-step">
      <button type="button" aria-label={t("cart.decrease")} disabled={count <= 1} onClick={() => onChange(count - 1)} className={focus}>
        <MinusIcon className="h-4 w-4" strokeWidth={1.4} />
      </button>
      <span aria-live="polite">{count}</span>
      <button type="button" aria-label={t("cart.increase")} disabled={count >= left} onClick={() => onChange(count + 1)} className={focus}>
        <PlusIcon className="h-4 w-4" strokeWidth={1.4} />
      </button>
    </div>
  );
}

/**
 * How many, and a basket button: on a catalogue tile under the pointer, and
 * under its price on a phone. With `words` (the price) it is the row under the
 * price, whose button is written out in the list view (shabnam.css).
 */
export function QuickAdd({ words, ...line }: Line & { words?: string }) {
  const { t } = useTranslations();
  const { qty, left, add } = useAdd(line);
  const [wanted, setWanted] = useState(1);
  const count = Math.min(wanted, Math.max(1, left));
  return (
    <div className="shabnam-quick">
      <Step count={count} left={left} onChange={setWanted} />
      <button type="button" aria-label={`${t("product.addToCart")}: ${line.name}`} disabled={left < 1} onClick={() => add(count) && setWanted(1)} className={focus}>
        <BagIcon className="h-5 w-5" strokeWidth={1.4} />
        {words && (
          <span>
            {t("product.addToCart")} - {words}
          </span>
        )}
        {words && qty > 0 && <i aria-hidden>{qty}</i>}
      </button>
      {words && qty > 0 && (
        <span role="status" className="sr-only">
          {t("product.inCart").replace("{count}", String(qty))}
        </span>
      )}
    </div>
  );
}

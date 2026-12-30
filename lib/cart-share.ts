import { cartLineKey, getCart, setLineQty, type CartLine } from "./cart-store";
import { cleanChoices } from "./product-options";

// A cart sent as a link: the ids, counts and choices stand after the "#", so
// they reach no server and no log. No price travels: whoever opens it sees the
// shop's own prices and stock, and is asked before anything enters their cart.

const MARK = "#savat=";
const MOST_LINES = 50;
const MOST_UNITS = 999;

export function cartHash(lines: CartLine[]): string {
  const plain = lines.slice(0, MOST_LINES).map((l) => [l.id, l.qty, ...(l.options ?? []).map((o) => [o.name, o.value])]);
  const bytes = new TextEncoder().encode(JSON.stringify(plain));
  return MARK + btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** The lines of a sent cart, or null when the address holds none that can be read. */
export function cartFromHash(hash: string): CartLine[] | null {
  if (!hash.startsWith(MARK)) return null;
  try {
    const text = atob(hash.slice(MARK.length).replace(/-/g, "+").replace(/_/g, "/"));
    const raw = JSON.parse(new TextDecoder().decode(Uint8Array.from(text, (c) => c.charCodeAt(0)))) as unknown;
    if (!Array.isArray(raw)) return null;
    const lines = raw.slice(0, MOST_LINES).flatMap((x: unknown): CartLine[] => {
      if (!Array.isArray(x)) return [];
      const [id, qty, ...choices] = x as unknown[];
      if (typeof id !== "string" || !/^[\w-]{1,64}$/.test(id) || !Number.isInteger(qty) || (qty as number) < 1) return [];
      const options = cleanChoices(choices.map((c) => (Array.isArray(c) ? { name: c[0], value: c[1] } : null)));
      return [{ id, qty: Math.min(MOST_UNITS, qty as number), selected: true, ...(options ? { options } : {}) }];
    });
    return lines.length > 0 ? lines : null;
  } catch {
    return null;
  }
}

/** Into this shopper's cart. A line they already have keeps the larger count, so opening a link twice adds nothing. */
export function takeCart(lines: CartLine[]): void {
  for (const line of lines) {
    const has = getCart().find((l) => cartLineKey(l) === cartLineKey(line))?.qty ?? 0;
    if (line.qty > has) setLineQty(line.id, line.qty, undefined, line.options);
  }
}

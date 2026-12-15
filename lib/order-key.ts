import { storageKey } from "./theme-preview";

// The order's own key (`clientId`). The connection can drop after the shop got
// an order and before its answer came back; the shopper then presses the button
// again. The same key with the same order makes the server answer with the one
// it already has instead of taking a second.

const orderKey = () => storageKey("KPOS_order_key");
/** Past this, the same cart from the same shopper is a new order. */
const KEEP_MS = 30 * 60_000;

function uuid(): string | undefined {
  const c = globalThis.crypto;
  if (typeof c?.randomUUID === "function") return c.randomUUID();
  if (typeof c?.getRandomValues !== "function") return undefined;
  const b = c.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const hex = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}

/**
 * The key for this order: the one it was last sent with, while it is the same
 * order to the letter and was never answered; a new one otherwise. Kept across
 * a reload. Undefined in a browser that cannot make one: the order then goes
 * without, as it always did.
 */
export function keyForOrder(order: unknown): string | undefined {
  const body = JSON.stringify(order);
  try {
    const saved = JSON.parse(localStorage.getItem(orderKey()) ?? "null") as {
      key?: unknown;
      body?: unknown;
      at?: unknown;
    } | null;
    if (
      saved &&
      saved.body === body &&
      typeof saved.key === "string" &&
      typeof saved.at === "number" &&
      Date.now() - saved.at < KEEP_MS
    ) {
      return saved.key;
    }
  } catch {
    // Unreadable or no storage: a new key.
  }
  const key = uuid();
  try {
    if (key) localStorage.setItem(orderKey(), JSON.stringify({ key, body, at: Date.now() }));
  } catch {
    // A second press on this page still has the button to stop it.
  }
  return key;
}

/** The order was answered: the next one, even the same again, is a new order. */
export function forgetOrderKey(): void {
  try {
    localStorage.removeItem(orderKey());
  } catch {
    // ignore
  }
}

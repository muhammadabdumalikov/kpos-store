import { storageKey } from "./theme-preview";

// The order note while the shopper is still choosing: written in a cart panel,
// taken over by the note field of the cart page (`cartLive` in looks/chrome.ts).
// It lasts as long as the browser tab and goes with the order.

const KEY = "KPOS_cart_note";
/** What the order takes (create order: `note`). */
export const NOTE_MAX = 500;

export function getCartNote(): string {
  try {
    return window.sessionStorage.getItem(storageKey(KEY))?.slice(0, NOTE_MAX) ?? "";
  } catch {
    return "";
  }
}

export function saveCartNote(text: string): void {
  try {
    if (text.trim()) window.sessionStorage.setItem(storageKey(KEY), text.slice(0, NOTE_MAX));
    else window.sessionStorage.removeItem(storageKey(KEY));
  } catch {
    // No storage in this frame: the note is typed on the cart page.
  }
}

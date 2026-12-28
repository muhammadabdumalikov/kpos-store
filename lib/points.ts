import { pagePreview, storageKey } from "./theme-preview";
import type { TelegramContact } from "./telegram";

// Paying with loyalty points at checkout. Points belong to a phone number, and
// a number typed in a browser proves nothing: anyone could look up, or spend,
// somebody else's. So the balance is told only inside Telegram, against the
// number Telegram itself signs for; everywhere else the buyer may just ask,
// and the shop takes the points off once it has looked.

/**
 * Mirrors the server (loyalty/points.ts `pointsFor`): all the buyer has, but no
 * more than the programme's share of the goods, nor than `room`. Whole soʼm.
 */
export function pointsFor(
  maxPercent: number,
  sale: { balance: number; goods: number; room: number }
): number {
  const cap = Math.floor((sale.goods * maxPercent) / 100);
  return Math.max(0, Math.floor(Math.min(sale.balance, cap, sale.room)));
}

/** The same Uzbek number, however either is written. */
export function samePhone(a: string | null | undefined, b: string | null | undefined): boolean {
  const digits = (v: string | null | undefined) => (v ?? "").replace(/\D/g, "").slice(-9);
  return digits(a).length === 9 && digits(a) === digits(b);
}

// ── The number Telegram signed for ──────────────────────────────────────────
// Kept on the device, so the native "share your number" sheet is asked for
// once and not at every order. Read through useSyncExternalStore, like the
// delivery prefs: the server and the hydrating client agree on null.

const KEY = "KPOS_tg_contact";
let cached: string | null | undefined;
const listeners = new Set<() => void>();

export function getSignedContact(): string | null {
  if (cached === undefined) {
    try {
      cached = pagePreview() ? null : localStorage.getItem(storageKey(KEY));
    } catch {
      cached = null;
    }
  }
  return cached;
}

export const getServerSignedContact = (): null => null;

export function subscribeSignedContact(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

export function saveSignedContact(contact: TelegramContact["signed"]): void {
  cached = contact;
  try {
    if (contact) localStorage.setItem(storageKey(KEY), contact);
    else localStorage.removeItem(storageKey(KEY));
  } catch {
    // Private mode: it lasts for this visit.
  }
  for (const listener of listeners) listener();
}

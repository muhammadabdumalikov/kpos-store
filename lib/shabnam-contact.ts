import { normalizeFulfillment } from "./fulfillment";
import { apiBase, type StoreInfo } from "./store-api";
import { storeContacts } from "./store-contacts";
import { sectionOf } from "./theme-sections";

// Shabnam's contact page (app/contact, looks/shabnam-contact.tsx): when it
// exists, when it has a form, and where the form goes.
//
// A shop that does not take messages here (its owner has not switched it on, or
// an older backend) gets the ways that work, its Telegram, Instagram, phone and
// address, and no form. The owner's preview shows the form as a sample that
// sends nothing. The form needs both of these:
//   GET  /store/info                      canMessage: true
//   POST /store/messages?store=<slug>     ContactMessage -> 2xx once it is kept

/** What the owner may fill in; every field may be empty. */
export type ContactSection = { title?: string; text?: string; picture?: string; side?: "left" | "right" };

export type ContactMessage = { name?: string; email: string; phone?: string; message: string };

export const MESSAGE_LIMITS = { name: 80, email: 254, phone: 20, message: 2000 } as const;

export const CONTACT_LABEL = { uz: "Aloqa", ru: "Контакты", en: "Contact" } as const;

const canMessage = (info: StoreInfo | null) => (info as { canMessage?: boolean } | null)?.canMessage === true;

/** The form of this page: a real one, a sample of it in the owner's preview, or none. */
export const formOf = (info: StoreInfo | null): "live" | "sample" | null => (info?.samples ? "sample" : canMessage(info) ? "live" : null);

export const contactSection = (info: StoreInfo | null) => sectionOf<ContactSection>(info, "contact");

/** Where the shop hands goods over, as the footer writes it; null when it has no address. */
export function pickupPlace(info: StoreInfo | null): string | null {
  const f = info ? normalizeFulfillment(info) : null;
  return (f?.pickupEnabled && [f.pickupBranchName, f.pickupAddress].filter(Boolean).join(", ")) || null;
}

/** False for a shop that gave no way to reach it: no page, and no link to one. */
export const hasContact = (info: StoreInfo | null) => formOf(info) !== null || storeContacts(info).length > 0 || pickupPlace(info) !== null;

/** Resolves only when the shop's server has kept the message. */
export async function sendMessage(message: ContactMessage, slug: string | null): Promise<void> {
  const res = await fetch(`${apiBase()}/store/messages${slug ? `?store=${encodeURIComponent(slug)}` : ""}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(message),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Message failed: ${res.status}`);
}

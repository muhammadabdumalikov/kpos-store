import type {
  PaymentMode,
  StoreInfo,
  StoreOrderStatus,
  StorePaymentMethods,
} from "./store-api";

// Card-to-card payment on the storefront (KARTA-TOLOV.md). The money never
// passes through KPOS: the buyer transfers to the shop's own card, says
// "Toʼladim", and the shop confirms. These are the client's copies of the
// server's rules, so the checkout shows what the order will ask for.

/** What a backend without card transfer implies, and the unscoped storefront. */
export const ON_RECEIPT_ONLY: StorePaymentMethods = {
  onReceipt: true,
  cardTransfer: false,
  prepayPercent: 100,
  rahmat: false,
};

const MIN_PERCENT = 10;
const MAX_PERCENT = 100;
/** A part payment is rounded up to this many soʼm. */
const PREPAY_STEP = 1000;

function clampPercent(value: unknown): number {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return MAX_PERCENT;
  return Math.min(MAX_PERCENT, Math.max(MIN_PERCENT, n));
}

/** Coerce the wire shape defensively; a shop with no method on is
 *  impossible by contract (STORE_NO_PAYMENT_METHOD), so pay on receipt wins. */
export function normalizePayment(info: StoreInfo): StorePaymentMethods {
  const raw = info.payment;
  if (!raw) return ON_RECEIPT_ONLY;
  const cardTransfer = raw.cardTransfer === true;
  const rahmat = raw.rahmat === true;
  return {
    onReceipt: raw.onReceipt !== false || (!cardTransfer && !rahmat),
    cardTransfer,
    prepayPercent: clampPercent(raw.prepayPercent),
    rahmat,
  };
}

/** The methods the shop offers, in the server's order of preference. */
export function offeredModes(methods: StorePaymentMethods): PaymentMode[] {
  const modes: PaymentMode[] = [];
  if (methods.onReceipt) modes.push("on_receipt");
  if (methods.cardTransfer) modes.push("card_transfer");
  if (methods.rahmat) modes.push("rahmat");
  return modes.length > 0 ? modes : ["on_receipt"];
}

/** The mode the order is placed with: the buyer's choice while the shop still
 *  offers it, else the first one offered (as the server assumes too). */
export function pickPaymentMode(
  methods: StorePaymentMethods,
  chosen: PaymentMode | null
): PaymentMode {
  const modes = offeredModes(methods);
  return chosen && modes.includes(chosen) ? chosen : modes[0];
}

/**
 * Mirrors the server (card-transfer.ts `prepayAmountOf`): the whole payable at
 * 100%, otherwise the share rounded up to 1 000 soʼm and never above it.
 */
export function prepayAmountFor(payable: number, percent: number): number {
  const total = Math.max(0, payable);
  const pct = clampPercent(percent);
  if (pct >= MAX_PERCENT) return total;
  const share = Math.ceil((total * pct) / 100 / PREPAY_STEP) * PREPAY_STEP;
  return Math.min(total, share);
}

/** "8600123456789012" → "8600 1234 5678 9012". */
export function groupCardNumber(number: string): string {
  return number.replace(/\s+/g, "").replace(/(.{4})(?=.)/g, "$1 ");
}

/** The card's network where the first digits say so for certain. */
export function cardBrand(number: string): "Uzcard" | "Humo" | null {
  if (number.startsWith("8600")) return "Uzcard";
  if (number.startsWith("9860")) return "Humo";
  return null;
}

/**
 * What the buyer should see about an order's money paid ahead:
 * - "transfer": the cards and "Toʼladim" (awaiting, or after "Pul kelmadi");
 * - "claimed": the shop is checking;
 * - "online": a Rahmat order still to pay — "Toʼlash";
 * - "confirmed": the money is in (also on a completed order);
 * - "refunded": cancelled, and the money was given back: by Rahmat, or by the
 *   shop by hand when it was a card transfer;
 * - "kept": cancelled, and the shop still has the money;
 * - null: nothing to show (pay on receipt, an old order, or a closed order
 *   that was never paid).
 */
export type PaymentStage = "transfer" | "claimed" | "online" | "confirmed" | "refunded" | "kept";

export function paymentStage(
  order: Pick<StoreOrderStatus, "status" | "payment">
): PaymentStage | null {
  const payment = order.payment;
  if (!payment || !payment.state) return null;
  if (payment.mode !== "card_transfer" && payment.mode !== "rahmat") return null;
  if (payment.state === "confirmed") return order.status === "Cancelled" ? "kept" : "confirmed";
  if (payment.state === "refunded") return "refunded";
  if (order.status === "Completed" || order.status === "Cancelled") return null;
  if (payment.mode === "rahmat") return payment.state === "awaiting" ? "online" : null;
  return payment.state === "claimed" ? "claimed" : "transfer";
}

/** The stages where the buyer still has to pay. */
export function paymentDue(stage: PaymentStage | null): boolean {
  return stage === "transfer" || stage === "online";
}

// The same names as the admin's (pimpo-nextjs lib/rahmatApi.ts).
const PAY_SYSTEMS: Record<string, string> = {
  uzcard: "Uzcard",
  humo: "Humo",
  visa: "Visa",
  mastercard: "Mastercard",
  unionpay: "UnionPay",
  payme: "Payme",
  click: "Click",
  uzum: "Uzum",
  paynet: "Paynet",
  anorbank: "Anorbank",
  oson: "Oson",
  alif: "Alif",
  xazna: "Xazna",
};

/** How a Rahmat payment was made, for one line: "Humo *4417", "Payme". */
export function paidWithText(
  paidWith: { ps?: string | null; cardPan?: string | null } | null | undefined
): string {
  if (!paidWith) return "";
  const name = paidWith.ps ? (PAY_SYSTEMS[paidWith.ps.toLowerCase()] ?? paidWith.ps) : "";
  const last4 = paidWith.cardPan ? paidWith.cardPan.replace(/\D/g, "").slice(-4) : "";
  return [name, last4.length === 4 ? `*${last4}` : ""].filter(Boolean).join(" ");
}

/** Rahmat's receipt link, and only a web one. */
export function receiptLink(url: string | null | undefined): string | null {
  return url && /^https?:\/\//i.test(url) ? url : null;
}

/** Where Rahmat's payment page sends the buyer back: this storefront's cart,
 *  which opens on the order being paid (lib/order-store `KPOS_paying_order`). */
export function rahmatReturnUrl(): string | null {
  if (typeof window === "undefined") return null;
  return `${window.location.origin}/cart`;
}

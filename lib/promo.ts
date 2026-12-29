// Promo codes on the storefront: the shop gives a code out, the buyer types it
// in the cart and it comes off the goods (never the delivery). The server
// decides what an order costs; this mirrors its arithmetic, so the sum moves
// with the quantities without asking again.

export interface PromoOffer {
  code: string;
  /** `percent`: `value` % off the goods; `amount`: `value` so'm off. */
  kind: "percent" | "amount";
  value: number;
  /** Goods must come to this much; null = any order. */
  minTotal: number | null;
}

/** As the shop wrote it: capitals, no spaces. */
export const cleanPromoCode = (raw: string) => raw.toUpperCase().replace(/\s+/g, "").slice(0, 20);

/** How much more goods the code waits for; 0 = it works. */
export const promoShortfall = (offer: PromoOffer, goods: number) =>
  Math.max(0, (offer.minTotal ?? 0) - goods);

/** So'm off these goods: whole so'm, never more than they cost. */
export function promoDiscount(offer: PromoOffer | null, goods: number): number {
  if (!offer || goods <= 0 || promoShortfall(offer, goods) > 0) return 0;
  const raw = offer.kind === "percent" ? Math.floor((goods * Math.min(offer.value, 100)) / 100) : offer.value;
  return Math.max(0, Math.min(raw, goods));
}

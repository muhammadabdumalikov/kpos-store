"use client";

import { useSyncExternalStore } from "react";
import { formatAmount } from "@/lib/format";
import type { StoreInfo } from "@/lib/store-api";
import { pagePreview, storageKey } from "@/lib/theme-preview";
import { isWeighed, usePrice, type QuantityType } from "./usePrice";

// The currency Libos's shopper looks at prices in: soʼm, or dollars worked out
// from the shop's rate. For looking only: the cart, delivery terms, the order
// and the payment always stay in soʼm, so they keep using `usePrice`.
//
// The rate is never made up here. It comes with the shop's info (`usdRate`,
// which no backend sends yet); without one a live shop has no choice of
// currency at all. In the owner's theme preview the owner may type a rate to
// try it, kept in their own browser and called a trial rate on the page.
//
// Only Libos's bar reports a rate, so under every other theme `useShownPrice`
// gives exactly what `usePrice` does.

export type Currency = "UZS" | "USD";
export type MoneyView = {
  /** What prices are shown in now; USD only while there is a rate. */
  code: Currency;
  /** Soʼm per dollar, or null: nothing to work dollars out from. */
  rate: number | null;
  /** The rate was typed in the preview, it is not the shop's. */
  trial: boolean;
  /** The theme preview: the rate may be typed. */
  preview: boolean;
};

const CODE_KEY = "kpos-libos-currency";
const RATE_KEY = "kpos-libos-trial-rate";
const PLAIN: MoneyView = { code: "UZS", rate: null, trial: false, preview: false };

/** A rate far off anything plausible is a mistake (the backend's UsdRateService has the same limits). */
export function soundRate(value: unknown): number | null {
  const n = Number(value);
  return Number.isFinite(n) && n >= 1_000 && n <= 1_000_000 ? n : null;
}

let shopRate: number | null = null;
let started = false;
let view = PLAIN;
const listeners = new Set<() => void>();

function read(key: string): string | null {
  try {
    return localStorage.getItem(storageKey(key));
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(storageKey(key), value);
  } catch {
    // Private mode: the choice lasts for this page.
  }
}

let code: Currency = "UZS";
let trialRate: number | null = null;

function refresh() {
  const preview = pagePreview() !== null;
  const rate = shopRate ?? (preview ? trialRate : null);
  const next: MoneyView = { code: rate && code === "USD" ? "USD" : "UZS", rate, trial: rate !== null && shopRate === null, preview };
  if (next.code === view.code && next.rate === view.rate && next.trial === view.trial && next.preview === view.preview) return;
  view = next;
  for (const l of listeners) l();
}

function load() {
  code = read(CODE_KEY) === "USD" ? "USD" : "UZS";
  trialRate = soundRate(read(RATE_KEY));
  refresh();
}

/** Called by Libos's bar once the shop's info is known. */
export function reportShopRate(info: StoreInfo) {
  shopRate = soundRate((info as StoreInfo & { usdRate?: number | string | null }).usdRate);
  if (!started) {
    started = true;
    window.addEventListener("storage", load);
    load();
  } else refresh();
}

export function chooseCurrency(next: Currency) {
  code = next;
  write(CODE_KEY, next);
  refresh();
}

/** The preview's own rate; false when it is not a plausible one. */
export function tryRate(typed: string): boolean {
  const rate = soundRate(typed.replace(/\s/g, "").replace(",", "."));
  if (!rate) return false;
  trialRate = rate;
  write(RATE_KEY, String(rate));
  chooseCurrency("USD");
  return true;
}

export function useMoneyView(): MoneyView {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    () => view,
    () => PLAIN,
  );
}

/** 365000 at 12500 → "≈ 29.20". By hand, like formatAmount, so every browser agrees. */
export function dollars(value: number, rate: number): string {
  const cents = Math.round((value / rate) * 100);
  return `≈\u00a0${formatAmount(Math.floor(cents / 100))}.${String(cents % 100).padStart(2, "0")}`;
}

/** `usePrice` for goods on show: in dollars while the shopper has chosen them. Not for the cart or an order. */
export function useShownPrice() {
  const uzs = usePrice();
  const { code: shown, rate } = useMoneyView();
  if (shown !== "USD" || !rate) return { ...uzs, old: formatAmount, spoken: uzs.format };
  const amount = (value: number) => dollars(value, rate);
  const suffix = (type?: QuantityType) => (isWeighed(type) ? `USD/${uzs.unitKg}` : "USD");
  return {
    ...uzs,
    parts: (value: number, type?: QuantityType) => ({ amount: amount(value), suffix: suffix(type) }),
    /** "dan" and its like stand around the figure as in soʼm. */
    partsFrom: (value: number) => {
      const p = uzs.partsFrom(value);
      return { amount: p.amount.replace(formatAmount(value), amount(value)), suffix: p.suffix.replace(uzs.currency, "USD") };
    },
    /** The struck-out price, a bare figure. */
    old: amount,
    /** For aria labels. */
    spoken: (value: number, type?: QuantityType) => `${amount(value)} ${suffix(type)}`,
  };
}

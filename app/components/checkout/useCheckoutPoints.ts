"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import {
  getServerSignedContact,
  getSignedContact,
  pointsFor,
  samePhone,
  saveSignedContact,
  subscribeSignedContact,
} from "@/lib/points";
import { fetchMyPoints, StoreApiError, type MyStorePoints } from "@/lib/store-api";
import { getStoreSlugClient } from "@/lib/store-slug";
import type { TelegramContact } from "@/lib/telegram";

/**
 * What the checkout says about points:
 * - `connect`: in Telegram, the number not shared yet: offer to show them;
 * - `balance`: the buyer's own, as many as this order takes;
 * - `empty`: the buyer's own number has none;
 * - `ask`: a tick without a figure; the shop takes them off later;
 * - `none`: nothing (no programme, or no part of the order points could pay).
 */
export type PointsView = "none" | "connect" | "balance" | "empty" | "ask";

export interface CheckoutPoints {
  view: PointsView;
  checked: boolean;
  toggle: () => void;
  balance: number;
  /** As many of them as this order takes. */
  usable: number;
  /** Coming off the sum right now: only what the buyer has been shown. */
  used: number;
  /** The order asks to pay with points. */
  asked: boolean;
  /** The number Telegram signed for, to send with the order. */
  signed: string | null;
  /** The shopper answered Telegram's "share your number" sheet. */
  onContact: (contact: TelegramContact | null) => void;
  /** After an order: what is left. */
  refresh: () => void;
}

export function useCheckoutPoints({
  offered,
  canConnect,
  initData,
  phone,
  goods,
  payable,
  prepay,
  onPhone,
}: {
  /** The shop takes points on its storefront. */
  offered: boolean;
  /** Inside a Telegram client that can share a number. */
  canConnect: boolean;
  initData: string | null;
  /** As typed in the checkout. */
  phone: string;
  goods: number;
  /** Goods plus delivery, before points. */
  payable: number;
  /** Of it, what the chosen payment asks for up front; before points too. */
  prepay: number;
  /** The proven number, to fill in the phone field. */
  onPhone: (phone: string) => void;
}): CheckoutPoints {
  const signed = useSyncExternalStore(
    subscribeSignedContact,
    getSignedContact,
    getServerSignedContact
  );
  const [mine, setMine] = useState<(MyStorePoints & { signed: string }) | null>(null);
  // The number was not shared, or Telegram's word for it did not check out, or
  // the figure could not be read: the way that needs no proof.
  const [unproven, setUnproven] = useState(false);
  const [checked, setChecked] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!offered || !initData || !signed) return;
    let stale = false;
    fetchMyPoints({ initData, contact: signed }, getStoreSlugClient())
      .then((points) => {
        if (stale) return;
        setMine({ ...points, signed });
        setUnproven(false);
        if (points.phone) onPhone(points.phone);
      })
      .catch((err) => {
        if (stale) return;
        setUnproven(true);
        if (err instanceof StoreApiError && err.code === "TELEGRAM_AUTH_INVALID") {
          saveSignedContact(null);
        }
      });
    return () => {
      stale = true;
    };
  }, [offered, initData, signed, attempt, onPhone]);

  const known = mine && mine.signed === signed ? mine : null;
  const own = known && samePhone(known.phone, phone) ? known : null;
  const usable = own
    ? pointsFor(own.maxPercent, { balance: own.balance, goods, room: payable })
    : 0;

  let view: PointsView;
  if (!offered) view = "none";
  else if (own) view = own.balance <= 0 ? "empty" : usable > 0 ? "balance" : "none";
  else if (canConnect && !unproven && !known) view = signed ? "none" : "connect";
  // Points never pay what is asked for up front: nothing left, nothing to ask.
  else view = payable - prepay > 0 ? "ask" : "none";

  const asked = checked && (view === "balance" || view === "ask");

  return {
    view,
    checked: asked,
    toggle: useCallback(() => setChecked((v) => !v), []),
    balance: own?.balance ?? 0,
    usable,
    used: asked && view === "balance" ? usable : 0,
    asked,
    signed: initData ? signed : null,
    onContact: useCallback((contact: TelegramContact | null) => {
      if (contact?.signed) saveSignedContact(contact.signed);
      else setUnproven(true);
    }, []),
    refresh: useCallback(() => {
      setChecked(false);
      setAttempt((n) => n + 1);
    }, []),
  };
}

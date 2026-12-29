"use client";

import { useState } from "react";
import { cleanPromoCode, promoDiscount, promoShortfall, type PromoOffer } from "@/lib/promo";
import { checkPromo } from "@/lib/store-api";
import { getStoreSlugClient } from "@/lib/store-slug";

export interface CheckoutPromo {
  /** The shop has a code that works now. Without one nothing is drawn. */
  offered: boolean;
  /** The field is out: the buyer said they have a code. */
  open: boolean;
  show: () => void;
  draft: string;
  type: (raw: string) => void;
  checking: boolean;
  /** Why the code did not go through. */
  failure: unknown;
  applied: PromoOffer | null;
  /** So'm off the goods ticked now. */
  discount: number;
  /** Goods still missing for the code to work. */
  shortfall: number;
  apply: () => Promise<void>;
  remove: () => void;
  /** The order was refused over the code (it ended, or this phone has used it):
   *  the code comes off, back into the field with the reason. */
  refuse: (reason: unknown) => void;
}

/** The promo code of this checkout: typed once, then it follows the cart. */
export function useCheckoutPromo({ offered, goods }: { offered: boolean; goods: number }): CheckoutPromo {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [checking, setChecking] = useState(false);
  const [failure, setFailure] = useState<unknown>(null);
  const [applied, setApplied] = useState<PromoOffer | null>(null);

  const apply = async () => {
    if (checking || !draft) return;
    setChecking(true);
    setFailure(null);
    try {
      setApplied(await checkPromo(draft, getStoreSlugClient()));
      setDraft("");
      setOpen(false);
    } catch (e) {
      setFailure(e);
    } finally {
      setChecking(false);
    }
  };

  return {
    offered,
    open,
    show: () => setOpen(true),
    draft,
    type: (raw) => {
      setDraft(cleanPromoCode(raw));
      setFailure(null);
    },
    checking,
    failure,
    applied,
    discount: promoDiscount(applied, goods),
    shortfall: applied ? promoShortfall(applied, goods) : 0,
    apply,
    remove: () => {
      setApplied(null);
      setFailure(null);
    },
    refuse: (reason) => {
      setDraft(applied?.code ?? "");
      setApplied(null);
      setOpen(true);
      setFailure(reason);
    },
  };
}

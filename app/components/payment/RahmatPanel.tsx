"use client";

import { useEffect, useRef, useState } from "react";
import { storeErrorMessage } from "@/lib/api-errors";
import { fillTemplate, toAmount } from "@/lib/format";
import { receiptLink } from "@/lib/payment";
import { StoreApiError, type StoreOrderPayment } from "@/lib/store-api";
import type { StoreContact } from "@/lib/store-contacts";
import { haptic } from "@/lib/telegram";
import { useTranslations } from "@/hooks/useTranslations";
import { ClockIcon } from "../icons/DeliveryIcons";
import { CheckLineIcon } from "../icons/ShopIcons";
import RahmatIcon from "../icons/RahmatIcon";
import { Money } from "../checkout/styles";
import {
  ContactLink,
  TONES,
  asksShopForMoney,
  paymentStatusText,
  type CardTransferTone,
} from "./CardTransferPanel";

export interface RahmatPanelProps {
  /** The order's `payment` block; the panel is for Rahmat orders. */
  payment: StoreOrderPayment;
  /** The order's whole payable: what Rahmat asks for. */
  payable: number;
  /** The order was cancelled: money that came in is kept or given back. */
  cancelled?: boolean;
  /**
   * "Toʼlash": opens Rahmat's payment page. Resolves once the page is on its
   * way (or the order turned out paid); throws a StoreApiError otherwise.
   * Without it the panel only tells.
   */
  onPay?: () => Promise<void>;
  /** The shop's contacts, offered when paying online keeps failing. */
  contacts?: StoreContact[];
  tone?: CardTransferTone;
  /** Short order number: the first line then says the order was sent. */
  orderRef?: string;
  /** Phones: pin "Toʼlash" above the tab bar. The page leaves 88px for it. */
  pinAction?: boolean;
}

/**
 * Paying a storefront order online through Rahmat (RAHMAT-ONLAYN.md): while
 * it is due, the sum and "Toʼlash", which opens Rahmat's page (card, Payme,
 * Click, Uzum) and comes back here. Then one row: paid — with the card and
 * Rahmat's receipt — or given back after a cancel.
 *
 * Presentational, like CardTransferPanel: the cart and the orders page share it.
 */
export function RahmatPanel({
  payment,
  payable,
  cancelled = false,
  onPay,
  contacts = [],
  tone = "page",
  orderRef,
  pinAction = false,
}: RahmatPanelProps) {
  const { t } = useTranslations();
  const look = TONES[tone];
  const currency = t("common.currency");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<{ text: string; call: boolean } | null>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);

  // The button may be pinned to the bottom while the message is further up.
  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [error]);

  if (payment.mode !== "rahmat" || !payment.state) return null;

  const status = paymentStatusText(payment, payable, t, cancelled);
  if (status) {
    const receipt = payment.state === "confirmed" ? receiptLink(payment.receiptUrl) : null;
    return (
      <div className={`flex items-start gap-3 ${look.tile}`}>
        {payment.state === "confirmed" && !cancelled ? (
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-success-600 text-white">
            <CheckLineIcon className="h-3.5 w-3.5" strokeWidth={3} />
          </span>
        ) : (
          <span className="mt-0.5 shrink-0 text-gray-500 dark:text-gray-400">
            <ClockIcon className="h-6 w-6" />
          </span>
        )}
        <div className="min-w-0">
          <p className={look.statusTitle}>{status.title}</p>
          <p className={look.statusBody}>{status.body}</p>
          {asksShopForMoney(payment, cancelled) && contacts.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {contacts.map((contact) => (
                <ContactLink key={contact.key} contact={contact} />
              ))}
            </div>
          )}
          {receipt && (
            <a
              href={receipt}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1.5 inline-flex text-[14px] font-semibold text-gray-900 underline decoration-gray-900/30 underline-offset-2 hover:decoration-gray-900 dark:text-white/90 dark:decoration-white/30"
            >
              {t("payment.receipt")}
            </a>
          )}
        </div>
      </div>
    );
  }

  if (payment.state !== "awaiting") return null;
  const amount =
    payment.prepayAmount === null || payment.prepayAmount === undefined
      ? payable
      : toAmount(payment.prepayAmount);
  const Title = tone === "page" ? "h2" : "h3";

  const pay = async () => {
    if (!onPay || pending) return;
    setPending(true);
    setError(null);
    try {
      await onPay();
      haptic("medium");
    } catch (err) {
      // A network failure carries the browser's own English text; say ours.
      const call = err instanceof StoreApiError && err.code === "RAHMAT_PAY_LIMIT";
      setError({
        text:
          err instanceof StoreApiError
            ? storeErrorMessage(err, t, t("payment.payFailed"))
            : t("payment.payFailed"),
        call,
      });
    } finally {
      setPending(false);
    }
  };

  const payLabel = pending ? t("payment.opening") : t("payment.pay");

  return (
    <div className={`flex flex-col ${look.gap}`}>
      <div>
        <Title className={look.title}>{t("payment.onlineTitle")}</Title>
        <p className={look.lead}>
          {orderRef && <>{fillTemplate(t("payment.orderSent"), { id: orderRef })} </>}
          {t("payment.onlineHint")}
        </p>
      </div>

      <div className={`flex items-center justify-between gap-3 ${look.tile}`}>
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-gray-500 dark:text-gray-400">
            {t("payment.onlineAmount")}
          </p>
          <p className="mt-1">
            <Money
              value={amount}
              currency={currency}
              className={`font-bold tracking-[-0.02em] text-gray-900 dark:text-white ${look.amount}`}
            />
          </p>
        </div>
        <RahmatIcon className="h-10 w-10" />
      </div>

      {error && (
        <p ref={errorRef} role="alert" className={look.error}>
          {error.text}
        </p>
      )}
      {error?.call && contacts.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {contacts.map((contact) => (
            <ContactLink key={contact.key} contact={contact} />
          ))}
        </div>
      )}

      {onPay && (
        <>
          <button
            type="button"
            onClick={pay}
            disabled={pending}
            className={`${look.button} ${pinAction ? "max-lg:hidden" : ""}`}
          >
            {payLabel}
          </button>
          {pinAction && (
            <div
              className="fixed inset-x-0 z-20 bg-gradient-to-t from-white from-70% to-transparent px-4 pb-3 pt-4 dark:from-gray-900 lg:hidden"
              style={{ bottom: "var(--nav-total)" }}
            >
              <button type="button" onClick={pay} disabled={pending} className={look.button}>
                {payLabel}
              </button>
            </div>
          )}
        </>
      )}

      <p className="px-1 text-[13px] font-medium leading-[18px] text-gray-500 dark:text-gray-400">
        {t("payment.onlineAfterPay")}
      </p>
    </div>
  );
}

"use client";

import { formatAmount } from "@/lib/format";
import { useTranslations } from "@/hooks/useTranslations";
import { CheckLineIcon, ChevronRightIcon } from "../icons/ShopIcons";
import type { CheckoutPoints } from "./useCheckoutPoints";

const card =
  "flex min-h-[60px] w-full items-center gap-3 rounded-2xl bg-white px-4 py-3 text-left dark:bg-white/[0.06]";
const title = "block text-[15px] font-semibold leading-5 text-gray-900 dark:text-white/90";
const caption = "mt-0.5 block text-[13px] font-medium leading-[18px] text-gray-500 dark:text-gray-400";

/**
 * Loyalty points inside "Buyurtmangiz", right above the total they change: the
 * tick that spends them, or in Telegram first the offer to show them. The
 * figure is only ever the shopper's own (lib/points).
 */
export function PointsRow({
  points,
  connecting,
  onConnect,
}: {
  points: CheckoutPoints;
  /** Telegram's "share your number" sheet is open. */
  connecting: boolean;
  onConnect: () => void;
}) {
  const { t } = useTranslations();
  if (points.view === "none") return null;

  if (points.view === "empty") {
    return <p className="text-[13px] font-medium leading-[18px] text-gray-500 dark:text-gray-400">{t("points.empty")}</p>;
  }

  if (points.view === "connect") {
    return (
      <button
        type="button"
        onClick={onConnect}
        disabled={connecting}
        className={`${card} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 motion-safe:active:scale-[0.99] disabled:opacity-60`}
      >
        <span className="min-w-0 flex-1">
          <span className={title}>{connecting ? t("common.loading") : t("points.show")}</span>
          <span className={caption}>{t("points.showHint")}</span>
        </span>
        <ChevronRightIcon className="h-5 w-5 shrink-0 text-gray-400 dark:text-gray-500" />
      </button>
    );
  }

  const known = points.view === "balance";
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={points.checked}
      onClick={points.toggle}
      className={`${card} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 motion-safe:active:scale-[0.99]`}
    >
      <span
        aria-hidden
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-colors duration-100 ${
          points.checked
            ? "bg-primary text-on-primary"
            : "bg-white ring-[1.5px] ring-inset ring-gray-300 dark:bg-transparent dark:ring-gray-600"
        }`}
      >
        {points.checked && <CheckLineIcon className="h-3.5 w-3.5" strokeWidth={3} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className={title}>{t("points.use")}</span>
        <span className={`${caption} tabular-nums`}>
          {known
            ? t(points.usable < points.balance ? "points.balancePart" : "points.balance")
                .replace("{balance}", formatAmount(points.balance))
                .replace("{use}", formatAmount(points.usable))
            : t("points.shopChecks")}
        </span>
      </span>
    </button>
  );
}

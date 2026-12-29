"use client";

import { storeErrorMessage } from "@/lib/api-errors";
import { formatAmount } from "@/lib/format";
import { useTranslations } from "@/hooks/useTranslations";
import { CheckLineIcon, CloseIcon } from "../icons/ShopIcons";
import { field } from "./styles";
import type { CheckoutPromo } from "./useCheckoutPromo";

/**
 * The promo code inside "Buyurtmangiz": one quiet line until the buyer says
 * they have a code (a field standing open sends people away to look for one),
 * then the field, then the code that works, with what it takes off below.
 */
export function PromoRow({ promo }: { promo: CheckoutPromo }) {
  const { t } = useTranslations();
  if (!promo.offered) return null;

  if (promo.applied) {
    const { code, kind, value } = promo.applied;
    const waiting = promo.shortfall > 0;
    return (
      <div className="flex min-h-[56px] items-center gap-3 rounded-2xl bg-white py-2 pl-4 pr-2 dark:bg-white/[0.06]">
        <span
          aria-hidden
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
            waiting ? "bg-gray-200 text-gray-500 dark:bg-white/10" : "bg-primary text-on-primary"
          }`}
        >
          <CheckLineIcon className="h-3.5 w-3.5" strokeWidth={3} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold leading-5 text-gray-900 dark:text-white/90">
            {code}
          </span>
          <span className="mt-0.5 block text-[13px] font-medium leading-[18px] text-gray-500 dark:text-gray-400">
            {waiting
              ? t("promo.short").replace("{amount}", `${formatAmount(promo.shortfall)} ${t("common.currency")}`)
              : kind === "percent"
                ? t("promo.percent").replace("{n}", String(value))
                : t("promo.amount").replace("{amount}", `${formatAmount(value)} ${t("common.currency")}`)}
          </span>
        </span>
        <button
          type="button"
          onClick={promo.remove}
          aria-label={t("promo.remove")}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-gray-400 hover:text-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 dark:hover:text-gray-200"
        >
          <CloseIcon className="h-4 w-4" />
        </button>
      </div>
    );
  }

  if (!promo.open) {
    return (
      <button
        type="button"
        onClick={promo.show}
        className="-my-1 self-start py-2 text-[15px] font-semibold text-gray-700 underline decoration-gray-300 underline-offset-4 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 dark:text-gray-200 dark:decoration-gray-600 dark:hover:text-white"
      >
        {t("promo.ask")}
      </button>
    );
  }

  return (
    <form
      className="flex flex-col gap-1.5"
      onSubmit={(e) => {
        e.preventDefault();
        void promo.apply();
      }}
    >
      <div className="flex gap-2">
        <input
          type="text"
          autoFocus
          autoComplete="off"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          value={promo.draft}
          onChange={(e) => promo.type(e.target.value)}
          placeholder={t("promo.placeholder")}
          aria-label={t("promo.placeholder")}
          aria-invalid={Boolean(promo.failure) || undefined}
          className={`${field(Boolean(promo.failure))} h-12 min-w-0 flex-1 !bg-white dark:!bg-white/[0.06]`}
        />
        <button
          type="submit"
          disabled={!promo.draft || promo.checking}
          className="h-12 shrink-0 rounded-full bg-primary px-5 text-[15px] font-bold text-on-primary transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30 disabled:bg-gray-900/[0.08] disabled:text-gray-400 dark:disabled:bg-white/[0.08] dark:disabled:text-gray-500"
        >
          {t("promo.apply")}
        </button>
      </div>
      {promo.failure !== null && (
        <p role="alert" className="px-1 text-[13px] font-medium leading-[18px] text-error-600 dark:text-error-400">
          {storeErrorMessage(promo.failure, t, t("promo.failed"))}
        </p>
      )}
    </form>
  );
}

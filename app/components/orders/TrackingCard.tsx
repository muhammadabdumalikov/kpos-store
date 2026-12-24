"use client";

import { useEffect, useRef, useState } from "react";
import { copyText } from "@/lib/clipboard";
import type { StoreOrderStatus } from "@/lib/store-api";
import { haptic } from "@/lib/telegram";
import { useTranslations } from "@/hooks/useTranslations";
import { TruckIcon } from "../icons/DeliveryIcons";
import { CheckLineIcon, CopyIcon } from "../icons/ShopIcons";

const BUTTON =
  "inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-primary text-sm font-semibold text-on-primary transition hover:bg-primary-hover active:scale-[0.98]";

/** The site a link leads to: it tells the customer which service carries the order. */
function siteOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** An order sent with a delivery service: open its tracking page, or copy the tracking number. */
export function TrackingCard({ tracking }: { tracking: NonNullable<StoreOrderStatus["tracking"]> }) {
  const { t } = useTranslations();
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const { url, code } = tracking;
  if (!url && !code) return null;

  const copy = async () => {
    if (!code || !(await copyText(code))) return;
    haptic("light");
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-3 dark:bg-white/[0.04]">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
        <TruckIcon />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
          {t(url ? "orders.deliveryService" : "orders.trackingCode")}
        </p>
        {/* A number is read out or typed by hand, so it wraps instead of being cut. */}
        <p
          className={`text-sm font-semibold text-gray-900 dark:text-white/90 ${url ? "truncate" : "break-all tabular-nums"}`}
        >
          {url ? siteOf(url) : code}
        </p>
      </div>
      {url ? (
        <a href={url} target="_blank" rel="noopener noreferrer" className={`${BUTTON} px-3.5`}>
          {t("orders.track")}
        </a>
      ) : (
        // An icon alone: a 13-character postal number needs the room to stay on one line.
        <button type="button" onClick={() => void copy()} title={t("orders.copy")} className={`${BUTTON} w-10`}>
          {copied ? <CheckLineIcon /> : <CopyIcon />}
          <span className="sr-only" aria-live="polite">
            {t(copied ? "orders.copied" : "orders.copy")}
          </span>
        </button>
      )}
    </div>
  );
}

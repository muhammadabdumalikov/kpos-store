"use client";

import { useState, useSyncExternalStore } from "react";
import { useTranslations } from "@/hooks/useTranslations";

// Days, hours, minutes and seconds to a date the shop set. The rule is the
// Libos banner's (libos-countdown.tsx): a plain date is the end of that day in
// Tashkent, a date gone by counts nothing, and only a sample counts to a
// made-up moment, which its section marks as one.

const DEMO_DAYS = 30;
const DAY = 86_400_000;
const momentOf = (until: string) => Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(until) ? `${until}T23:59:59.999+05:00` : until);

const second = () => Math.floor(Date.now() / 1000);
const everySecond = (tick: () => void) => {
  const timer = setInterval(tick, 250);
  return () => clearInterval(timer);
};

export type Left = { ready: boolean; units: [label: string, value: number][]; day: string };

/** What is left until the date; null without one, or once it has passed. */
export function useLeft(until: string | null | undefined, demo: boolean): Left | null {
  const { t } = useTranslations();
  // 0 on the server and in the first paint: the numbers hold their place, unseen.
  const now = useSyncExternalStore(everySecond, second, () => 0) * 1000;
  const [opened] = useState(() => second() * 1000);
  const sample = demo && !until;
  const end = sample ? opened + DEMO_DAYS * DAY : until ? momentOf(until) : NaN;
  if (Number.isNaN(end) || end <= Math.max(now, opened)) return null;
  const left = now ? Math.max(0, Math.floor((end - now) / 1000)) : 0;
  return {
    ready: now > 0,
    units: [
      [t("home.countDays"), Math.floor(left / 86_400)],
      [t("home.countHours"), Math.floor(left / 3600) % 24],
      [t("home.countMinutes"), Math.floor(left / 60) % 60],
      [t("home.countSeconds"), left % 60],
    ],
    day: sample ? "" : new Date(end + 5 * 3_600_000).toISOString().slice(0, 10).split("-").reverse().join("."),
  };
}

export function Clock({ left, className }: { left: Left; className: string }) {
  const { t } = useTranslations();
  return (
    <div className={className} data-ready={left.ready || undefined}>
      <div aria-hidden>
        {left.units.map(([label, n]) => (
          <span key={label}>
            <b>{String(n).padStart(2, "0")}</b>
            <span>{label}</span>
          </span>
        ))}
      </div>
      {/* The day, said once, in place of numbers that change every second. */}
      {left.day ? <p className="sr-only">{t("home.countUntil").replace("{date}", left.day)}</p> : <p className="shabnam-demo">{t("home.countDemo")}</p>}
    </div>
  );
}

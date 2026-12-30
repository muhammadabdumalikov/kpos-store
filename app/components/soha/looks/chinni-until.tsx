"use client";

import { useState, useSyncExternalStore } from "react";
import { useTranslations } from "@/hooks/useTranslations";

// What is left of the markdowns, on their yellow slip. The date is the one the
// owner set for this very block (section "sale", field "until"); without it
// there is no countdown, and a date that has passed takes it away. A banner's
// own last day is not used: it says when the banner goes, not when a price ends.
// Only the sample of the owner's preview counts to a made-up moment, and says so.

/** How far ahead the sample's moment lies, from when the page was opened. */
const DEMO_DAYS = 7;
const DAY = 86_400_000;

/** "2027-01-31" is the end of that day in Tashkent; anything longer is an exact moment. */
const momentOf = (until: string) => Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(until) ? `${until}T23:59:59.999+05:00` : until);

const second = () => Math.floor(Date.now() / 1000);
const everySecond = (tick: () => void) => {
  const timer = setInterval(tick, 250);
  return () => clearInterval(timer);
};
const never = () => () => {};

export type Left = {
  /** Seconds; null on the server and in the first paint. */
  seconds: number | null;
  /** The last day in Tashkent, "31.01.2027"; null for the sample. */
  day: string | null;
};

/** What is left until the date; null without one, "over" once it has passed. */
export function useLeft(until: string | null | undefined, demo: boolean): Left | "over" | null {
  const end = until ? momentOf(until) : NaN;
  const sample = demo && !until;
  const runs = sample || !Number.isNaN(end);
  const now = useSyncExternalStore(runs ? everySecond : never, runs ? second : () => 0, () => 0);
  const [opened] = useState(() => Math.floor(Date.now() / 1000));
  if (!runs) return null;
  const last = sample ? opened + (DEMO_DAYS * DAY) / 1000 : Math.floor(end / 1000);
  // `opened` is the server's own moment there, so a sale that ended is not in the page even for an instant.
  if (!sample && last <= Math.max(now, opened)) return "over";
  return {
    seconds: now > 0 ? Math.max(0, last - now) : null,
    day: sample ? null : new Date(end + 5 * 3_600_000).toISOString().slice(0, 10).split("-").reverse().join("."),
  };
}

export function ChinniUntil({ left }: { left: Left }) {
  const { t } = useTranslations();
  const s = left.seconds ?? 0;
  const units: [string, number][] = [
    [t("home.countDays"), Math.floor(s / 86_400)],
    [t("home.countHours"), Math.floor(s / 3600) % 24],
    [t("home.countMinutes"), Math.floor(s / 60) % 60],
    [t("home.countSeconds"), s % 60],
  ];
  return (
    <div className="chinni-until" data-ready={left.seconds !== null || undefined}>
      <div aria-hidden>
        {units.map(([label, n]) => (
          <span key={label}>
            <b>{String(n).padStart(2, "0")}</b>
            <small>{label}</small>
          </span>
        ))}
      </div>
      {left.day ? <p className="sr-only">{t("home.countUntil").replace("{date}", left.day)}</p> : <p>{t("home.countDemo")}</p>}
    </div>
  );
}

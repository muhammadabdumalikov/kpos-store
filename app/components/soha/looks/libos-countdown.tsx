"use client";

import { useState, useSyncExternalStore } from "react";
import { useTranslations } from "@/hooks/useTranslations";

// The days, hours, minutes and seconds left on a banner of Libos, after Blum's.
// The date is the banner's own last day ("Tugashi" in the dashboard); without
// one there is no countdown. Only the sample banner of the owner's preview
// counts to a made-up moment, and says so.

/** How far ahead the sample's moment lies, from when the page was opened. */
const DEMO_DAYS = 30;
const DAY = 86_400_000;

/** "2027-01-31" is the end of that day in Tashkent; anything longer is an exact moment. */
function momentOf(until: string): number {
  return Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(until) ? `${until}T23:59:59.999+05:00` : until);
}

const second = () => Math.floor(Date.now() / 1000);
const everySecond = (tick: () => void) => {
  const timer = setInterval(tick, 250);
  return () => clearInterval(timer);
};

/** `until`: the last day (YYYY-MM-DD) or an exact ISO moment. `demo`: no real date, count to a sample one and mark it. */
export function LibosCountdown({ until, demo = false }: { until?: string | null; demo?: boolean }) {
  const { t } = useTranslations();
  // 0 on the server and in the first paint: the numbers hold their place, unseen.
  const now = useSyncExternalStore(everySecond, second, () => 0) * 1000;
  const [opened] = useState(() => Math.floor(Date.now() / 1000) * 1000);
  const real = until ? momentOf(until) : NaN;
  const sample = demo && !until;
  const end = sample ? opened + DEMO_DAYS * DAY : real;
  if (!sample && (Number.isNaN(real) || (now > 0 && real <= now))) return null;

  const left = now ? Math.max(0, Math.floor((end - now) / 1000)) : 0;
  const units: [string, number][] = [
    [t("home.countDays"), Math.floor(left / 86_400)],
    [t("home.countHours"), Math.floor(left / 3600) % 24],
    [t("home.countMinutes"), Math.floor(left / 60) % 60],
    [t("home.countSeconds"), left % 60],
  ];
  // The day in Tashkent, said once in place of numbers that change every second.
  const day = sample ? "" : new Date(real + 5 * 3_600_000).toISOString().slice(0, 10).split("-").reverse().join(".");
  return (
    <div className="libos-until" data-ready={now > 0 || undefined}>
      <div aria-hidden>
        {units.map(([label, n]) => (
          <span key={label}>
            <b>{String(n).padStart(2, "0")}</b>
            <span>{label}</span>
          </span>
        ))}
      </div>
      {sample ? <small>{t("home.countDemo")}</small> : <span className="sr-only">{t("home.countUntil").replace("{date}", day)}</span>}
    </div>
  );
}

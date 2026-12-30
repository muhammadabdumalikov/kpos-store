"use client";

import { useEffect } from "react";
import { formatAmount } from "@/lib/format";
import { useTranslations } from "@/hooks/useTranslations";
import type { LibosNumbers as Numbers } from "@/lib/theme-samples/libos-numbers";
import { useReveal } from "../motion";

// The shop in figures, after Blum's: a title, a line and up to four numbers that
// count up when they come into view: the shop's own (section "numbers"), or in
// the owner's preview the sample's, under a note. libos.tsx loads this file only
// when there is one of the two.

/** Milliseconds from nought to the figure. */
const COUNT = 2000;

const NOTE = {
  uz: "Namuna: bu raqamlar haqiqiy emas, xaridorga koʻrinmaydi",
  ru: "Образец: эти цифры ненастоящие, покупатели их не видят",
  en: "Sample: these figures are not real, shoppers do not see them",
};

export default function LibosNumbers({ section: { title, text, sample, items = [] } }: { section: Numbers & { sample?: boolean } }) {
  const { locale } = useTranslations();
  const box = useReveal<HTMLElement>();

  // The page is sent with the whole figures; only a section still below the fold counts.
  useEffect(() => {
    const el = box.current;
    if (!el || !("reveal" in el.dataset) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const spots = [...el.querySelectorAll<HTMLElement>("[data-value]")];
    const paint = (part: number) => spots.forEach((s) => (s.textContent = formatAmount(Math.round(Number(s.dataset.value) * part))));
    let frame = 0;
    paint(0);
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        const start = performance.now();
        const step = (now: number) => {
          const p = Math.min(1, Math.max(0, (now - start) / COUNT));
          paint(1 - (1 - p) ** 3);
          if (p < 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    seen.observe(el.querySelector("ul") ?? el);
    return () => {
      seen.disconnect();
      cancelAnimationFrame(frame);
      paint(1);
    };
  }, [box]);

  const shown = items.filter((n) => Number.isFinite(n.value) && n.label).slice(0, 4);
  if (shown.length === 0) return null;

  return (
    <section ref={box} aria-labelledby={title ? "home-numbers" : undefined} className="libos-numbers">
      {title && (
        <h2 id="home-numbers" className="libos-h2">
          {title}
        </h2>
      )}
      {text && <p>{text}</p>}
      <ul>
        {shown.map((n, i) => (
          <li key={i}>
            <strong>
              <span aria-hidden>
                <span data-value={n.value}>{formatAmount(n.value)}</span>
                {n.suffix && <i>{n.suffix}</i>}
              </span>
              <span className="sr-only">
                {formatAmount(n.value)}
                {n.suffix}
              </span>
            </strong>
            <span>{n.label}</span>
          </li>
        ))}
      </ul>
      {sample && <small>{NOTE[locale]}</small>}
    </section>
  );
}

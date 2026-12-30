"use client";

import { useRef, useEffect, useState, type ReactNode } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import type { PageText } from "@/lib/product-page";
import { CheckLineIcon, ChevronLeftIcon, ChevronRightIcon, PlusIcon } from "../../icons/ShopIcons";
import { useReveal } from "../motion";
import { focus } from "../parts";

// What stands under a product and under the catalogue, after Blum's inner
// pages: the low picture with a promise, the folding answers, four perks with
// icons. Each shows the shop's own words (its section, or the product's own
// page content), else in the owner's preview the sample's, under a note; a
// shop that filled in nothing has none of them.

const WORDS = {
  uz: { sample: "Namuna matn, xaridorga koʻrinmaydi", prev: "Oldingi", next: "Keyingi" },
  ru: { sample: "Образец текста, покупатели его не видят", prev: "Назад", next: "Вперёд" },
  en: { sample: "Sample text, shoppers do not see it", prev: "Previous", next: "Next" },
};

type Sampled<T> = T & { sample?: boolean };

export type WordBanner = { picture: string; picturePhone?: string; title?: string; text?: string };

/** A low picture from edge to edge with white words on it: at the left, or in the middle. */
export function WordBanner({ section: s, centre }: { section: Sampled<WordBanner>; centre?: boolean }) {
  const words = WORDS[useTranslations().locale];
  const box = useReveal<HTMLElement>();
  if (!s.picture || !(s.title || s.text)) return null;
  return (
    <section ref={box} className="libos-words libos-full" data-centre={centre || undefined} data-sample={s.sample || undefined}>
      <picture>
        {s.picturePhone && <source media="(max-width: 768px)" srcSet={s.picturePhone} />}
        <img src={s.picture} alt="" loading="lazy" decoding="async" />
      </picture>
      <div>
        {s.title && <h2 className="libos-h2">{s.title}</h2>}
        {s.text && <p>{s.text}</p>}
      </div>
      {s.sample && <small>{words.sample}</small>}
    </section>
  );
}

export type FactsSection = { title?: string; text?: string; items?: PageText[] };

/** Folding answers in the middle of the page, each behind a tick. */
export function Facts({ section: s }: { section: Sampled<FactsSection> }) {
  const words = WORDS[useTranslations().locale];
  const box = useReveal<HTMLElement>();
  const items = (s.items ?? []).filter((i) => i.title && i.text).slice(0, 12);
  if (items.length === 0) return null;
  return (
    <section ref={box} className="libos-facts">
      {s.title && <h2 className="libos-h2">{s.title}</h2>}
      {s.text && <p>{s.text}</p>}
      <div>
        {items.map((i, n) => (
          <details key={n}>
            <summary className={focus}>
              <CheckLineIcon strokeWidth={2.4} />
              <span>{i.title}</span>
              <PlusIcon strokeWidth={2} />
            </summary>
            <p>{i.text}</p>
          </details>
        ))}
      </div>
      {s.sample && <small>{words.sample}</small>}
    </section>
  );
}

/** Up to four side by side on a wide screen; two on a tablet and one on a phone, the rest a swipe or an arrow away. */
export function Row({ label, children }: { label: string; children: ReactNode[] }) {
  const words = WORDS[useTranslations().locale];
  const row = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: true });
  const read = () => {
    const el = row.current;
    if (!el) return;
    const start = el.scrollLeft < 8;
    const end = el.scrollLeft + el.clientWidth > el.scrollWidth - 8;
    setEdge((was) => (was.start === start && was.end === end ? was : { start, end }));
  };
  useEffect(() => {
    const el = row.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const sized = new ResizeObserver(read);
    sized.observe(el);
    return () => sized.disconnect();
  }, []);
  const go = (way: 1 | -1) => {
    const el = row.current;
    const card = el?.firstElementChild;
    if (!el || !card) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: way * card.getBoundingClientRect().width, behavior: calm ? "auto" : "smooth" });
  };
  return (
    <div className="libos-row" data-n={children.length}>
      <ul ref={row} onScroll={read} tabIndex={edge.start && edge.end ? undefined : 0} aria-label={label} className={`no-scrollbar ${focus}`}>
        {children.map((c, i) => (
          <li key={i}>{c}</li>
        ))}
      </ul>
      <button type="button" data-side="prev" disabled={edge.start} onClick={() => go(-1)} aria-label={words.prev} className={focus}>
        <ChevronLeftIcon className="h-5 w-5" strokeWidth={1.8} />
      </button>
      <button type="button" data-side="next" disabled={edge.end} onClick={() => go(1)} aria-label={words.next} className={focus}>
        <ChevronRightIcon className="h-5 w-5" strokeWidth={1.8} />
      </button>
    </div>
  );
}

const ICONS = {
  globe: <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c5 5.500 5 12.500 0 18M12 3c-5 5.500-5 12.500 0 18" />,
  truck: <path d="M2.500 6h12v11h-12zM14.500 10h4l3 3.500V17h-7M6.500 15.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM17.500 15.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4z" />,
  receipt: <path d="M6 3h12v18l-3-2.500-3 2.500-3-2.500L6 21zM9 8h3M9 11.500h6M9 15h6" />,
  card: <path d="M3 6h18v12H3zM3 10h18M6.500 14.500h4" />,
  shield: <path d="M12 3l7.500 2.700V11c0 4.700-3 8-7.500 10-4.500-2-7.500-5.300-7.500-10V5.700zM8.700 12l2.400 2.400 4.300-4.600" />,
  return: <path d="M8.500 5L4 9.500 8.500 14M4 9.500h10.500a5 5 0 0 1 0 10H8" />,
  smile: <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9 9.500v.8M15 9.500v.8M8 14c1.800 2.600 6.200 2.600 8 0" />,
  gift: <path d="M4 9h16v4H4zM5.500 13v8h13v-8M12 9v12M12 9C8 9 7 7.700 7 6.200S8.500 4 9.500 4.600C11 5.400 12 9 12 9zM12 9c4 0 5-1.300 5-2.800S15.500 4 14.500 4.600C13 5.400 12 9 12 9z" />,
} satisfies Record<string, ReactNode>;

export type PerksSection = { title?: string; items?: { icon?: keyof typeof ICONS; title: string; text?: string }[] };

export function Perks({ section: s, label }: { section: Sampled<PerksSection>; label: string }) {
  const words = WORDS[useTranslations().locale];
  const box = useReveal<HTMLElement>();
  const items = (s.items ?? []).filter((i) => i.title).slice(0, 4);
  if (items.length === 0) return null;
  return (
    <section ref={box} className="libos-perks">
      {s.title && <h2 className="libos-h2">{s.title}</h2>}
      <Row label={s.title || label}>
        {items.map((i, n) => (
          <div key={n}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.900} strokeLinejoin="miter" aria-hidden>
              {ICONS[i.icon ?? "smile"] ?? ICONS.smile}
            </svg>
            <h3>{i.title}</h3>
            {i.text && <p>{i.text}</p>}
          </div>
        ))}
      </Row>
      {s.sample && <small>{words.sample}</small>}
    </section>
  );
}

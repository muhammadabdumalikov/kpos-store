"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import { HomeCard, type HomeProduct } from "../../HomeContent";
import { useShownPrice } from "@/hooks/useLibosCurrency";
import Link from "@/app/components/ShopLink";
import { ChevronLeftIcon, ChevronRightIcon } from "../../icons/ShopIcons";
import { focus } from "../parts";

// The moving pieces of Libos's home page, after Blum's: the running strip, the
// words that darken as they are read, the fan of slides, the one-card slider.

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Four petals, drawn for the running strip. */
function Petals() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className="libos-petals">
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="12" cy="6.400" rx="3.700" ry="5" transform={`rotate(${a} 12 12)`} />
      ))}
    </svg>
  );
}

/** Pixels a second: the sample moves its strips two pixels a frame, 120 on an ordinary screen. */
const PACE = 120;

/** The shop's words running along a black strip, with petals between them or plain; still, with reduced motion. */
export function Running({ words, look }: { words: string[]; look: "petals" | "plain" | "small" }) {
  const line = useRef<HTMLDivElement>(null);
  const text = words.join("|");
  useEffect(() => {
    const el = line.current;
    if (!el) return;
    const measure = () => el.style.setProperty("--run", `${(el.scrollWidth / 2 / PACE).toFixed(1)}s`);
    measure();
    void document.fonts?.ready.then(measure);
  }, [text, look]);
  if (words.length === 0) return null;
  // Enough copies to pass the widest screen twice over.
  const chars = words.reduce((n, w) => n + w.length + 8, 0);
  const copies = Math.max(1, Math.ceil(190 / chars));
  const half = Array.from({ length: copies }, () => words).flat();
  return (
    <div className="libos-run" data-look={look}>
      {/* The words are all elsewhere on the page. */}
      <div ref={line} aria-hidden>
        {[...half, ...half].map((w, i) => (
          <span key={i}>
            {look === "petals" && <Petals />}
            {w}
          </span>
        ))}
      </div>
    </div>
  );
}

/** A sentence whose words go from pale to black, one after another, as the page moves. */
export function Read({ text }: { text: string }) {
  const box = useRef<HTMLParagraphElement>(null);
  const words = text.split(/\s+/);
  useEffect(() => {
    const el = box.current;
    if (!el || calm()) return;
    const spans = [...el.children] as HTMLElement[];
    let frame = 0;
    const paint = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const h = window.innerHeight;
      const p = (h * 0.9 - r.top) / (h * 0.45 + r.height);
      spans.forEach((s, i) => s.style.setProperty("--read", `${Math.round(100 * Math.min(1, Math.max(0, p * spans.length - i)))}%`));
    };
    const ask = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    paint();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
      spans.forEach((s) => s.style.removeProperty("--read"));
    };
  }, [text]);
  return (
    <p ref={box} className="libos-read">
      {words.map((w, i) => (
        <span key={i}>{w} </span>
      ))}
    </p>
  );
}

/** Slides in a fan: the middle one whole, its neighbours smaller and paler. */
export function Fan({ list, label }: { list: HomeProduct[]; label: string }) {
  const { t } = useTranslations();
  const { parts } = useShownPrice();
  const [at, setAt] = useState(0);
  const start = useRef<number | null>(null);
  const n = list.length;
  const go = (i: number) => setAt((i + n) % n);
  /** Places from the middle, the short way round. */
  const away = (i: number) => {
    const d = (((i - at) % n) + n) % n;
    return d > n / 2 ? d - n : d;
  };
  return (
    <div className="libos-fan" role="group" aria-roledescription="carousel" aria-label={label}>
      <ul
        onPointerDown={(e) => (start.current = e.clientX)}
        onPointerUp={(e) => {
          const moved = start.current === null ? 0 : e.clientX - start.current;
          start.current = null;
          if (Math.abs(moved) > 40) go(at + (moved < 0 ? 1 : -1));
        }}
      >
        {list.map((p, i) => {
          const d = away(i);
          /** Its place from the left, where four stand side by side. */
          const k = (((i - at) % n) + n) % n;
          const { amount, suffix } = parts(p.price);
          return (
            <li key={p.id} data-at={Math.abs(d) > 2 ? "far" : d} data-out={k > 3 || undefined} aria-hidden={d !== 0 || undefined} style={{ ["--d" as string]: d, ["--k" as string]: k }}>
              <Link
                href={`/products/${p.id}`}
                draggable={false}
                tabIndex={d === 0 ? undefined : -1}
                className={focus}
                onClick={(e) => {
                  if (d === 0) return;
                  e.preventDefault();
                  go(i);
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */}
                <img src={p.image} alt="" loading="lazy" decoding="async" draggable={false} />
                <span>
                  <strong className="line-clamp-3">{p.name}</strong>
                  <small>
                    {amount} {suffix}
                  </small>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <button type="button" data-side="prev" onClick={() => go(at - 1)} aria-label={t("home.outfitPrev")} className={`libos-arrow ${focus}`}>
        <ChevronLeftIcon className="h-5 w-5" strokeWidth={1.8} />
      </button>
      <button type="button" data-side="next" onClick={() => go(at + 1)} aria-label={t("home.outfitNext")} className={`libos-arrow ${focus}`}>
        <ChevronRightIcon className="h-5 w-5" strokeWidth={1.8} />
      </button>
      <p className="libos-dots" aria-hidden>
        {list.map((p, i) => (
          <i key={p.id} data-on={i === at || undefined} />
        ))}
      </p>
    </div>
  );
}

/**
 * One product at a time with "1 / 3" over it, beside the feature's picture.
 * With `at` its owner chooses the slide too (libos-spots) and hears of every other choice through `onAt`.
 */
export function Single({ list, sharedLead, at: asked, onAt }: { list: HomeProduct[]; sharedLead: string | null; at?: number; onAt?: (i: number) => void }) {
  const { t } = useTranslations();
  const row = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(0);
  /** The slide it is moving to: those passed on the way are not reported. */
  const goal = useRef<number | null>(null);
  const go = (i: number) => {
    const el = row.current;
    if (!el) return;
    goal.current = i;
    el.scrollTo({ left: i * el.clientWidth, behavior: calm() ? "auto" : "smooth" });
  };
  useEffect(() => {
    const el = row.current;
    if (asked === undefined || !el || asked === (goal.current ?? Math.round(el.scrollLeft / (el.clientWidth || 1)))) return;
    go(asked);
  }, [asked]);
  const moved = (el: HTMLUListElement) => {
    const i = Math.round(el.scrollLeft / (el.clientWidth || 1));
    if (goal.current !== null) {
      if (goal.current !== i) return;
      if (Math.abs(el.scrollLeft - i * el.clientWidth) < 2) goal.current = null;
    }
    setAt(i);
    if (i !== at) onAt?.(i);
  };
  /** A finger or a wheel takes over from the slide it was moving to. */
  const free = () => {
    goal.current = null;
  };
  return (
    <div className="libos-single">
      {list.length > 1 && (
        <p>
          <button type="button" onClick={() => go(at - 1)} disabled={at === 0} aria-label={t("home.outfitPrev")} className={focus}>
            <ChevronLeftIcon className="h-5 w-5" strokeWidth={1.5} />
          </button>
          <span className="tabular-nums">
            {at + 1} / {list.length}
          </span>
          <button type="button" onClick={() => go(at + 1)} disabled={at === list.length - 1} aria-label={t("home.outfitNext")} className={focus}>
            <ChevronRightIcon className="h-5 w-5" strokeWidth={1.5} />
          </button>
        </p>
      )}
      <ul ref={row} className="no-scrollbar" onScroll={(e) => moved(e.currentTarget)} onPointerDown={free} onWheel={free}>
        {list.map((p) => (
          <li key={p.id}>
            <HomeCard product={p} sharedLead={sharedLead} />
          </li>
        ))}
      </ul>
    </div>
  );
}

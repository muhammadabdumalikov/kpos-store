"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";

// The shop's name from one edge of the screen to the other, whatever the name,
// as the shop writes it. The letters are drawn wide and narrow only as far as
// a long name needs (Roboto Flex's width axis). On a narrow screen the words
// may stand on two or three lines, each its own width.

/** The widths the axis may take. The letters themselves (family, weight, case, --cap, --track) are javon.css's. */
const NARROW = 34;
const WIDE = 151;
/** The width the headline is drawn at when the name lets it. */
const IDEAL = 145;
const STOPS = [NARROW, 60, 85, 110, 130, WIDE];
/** Between the lines, a share of the screen's height (javon.css, .hero-name); and how far the picture covers the last one. */
const GAP = 0.011;
const OVER = 0.36;
/** The most that may go between two letters, in ems. */
const SPREAD = 0.05;

/** Letters that reach below the line, and how far, in ems: the next line keeps clear of them. */
const TAILS = /[gjpqyQ,;руцщфдЦЩД]/;
const TAIL = 0.17;
const tail = (l: Line) => (TAILS.test(l.text) ? l.size * TAIL : 0);

type Line = { text: string; size: number; stretch: number; gap: number };

/** Every way to put the words on `rows` lines, in order. */
function splits(words: string[], rows: number): string[][] {
  if (rows === 1) return [[words.join(" ")]];
  const all: string[][] = [];
  for (let i = 1; i <= words.length - rows + 1; i++) {
    for (const rest of splits(words.slice(i), rows - 1)) all.push([words.slice(0, i).join(" "), ...rest]);
  }
  return all;
}

export function JavonName({ text }: { text: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<Line[] | null>(null);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ruler = document.createElement("span");
    ruler.setAttribute("style", "position:absolute;visibility:hidden;font-size:100px;letter-spacing:var(--track)");
    const known = new Map<string, number>();
    const measure = (s: string, stretch: number) => {
      const key = `${stretch}|${s}`;
      let w = known.get(key);
      if (w === undefined) {
        ruler.style.fontStretch = `${stretch}%`;
        ruler.textContent = s;
        // The browser puts the tracking after the last letter too; on the page that one is taken back.
        const track = parseFloat(getComputedStyle(ruler).letterSpacing) || 0;
        known.set(key, (w = (ruler.getBoundingClientRect().width - track) / 100));
      }
      return w;
    };
    /** Width of `s` in ems at any stretch: the axis runs straight between the stops. */
    const wide = (s: string, stretch: number) => {
      const i = Math.max(1, STOPS.findIndex((stop) => stop >= stretch));
      const [a, b] = [STOPS[i - 1], STOPS[i]];
      return measure(s, a) + ((stretch - a) / (b - a)) * (measure(s, b) - measure(s, a));
    };
    // One line `width` wide, its capitals `cap` tall at most: the stretch that
    // gives tall letters without squeezing or pulling them much.
    const fit = (s: string, width: number, cap: number): Line & { score: number } => {
      let best: (Line & { score: number }) | null = null;
      for (let stretch = NARROW; stretch <= WIDE; stretch += 3) {
        const size = Math.min(width / wide(s, stretch), cap / CAP);
        // What a very short name still leaves goes between its letters.
        const left = width - wide(s, stretch) * size;
        const gap = Math.min(left / Math.max(1, s.length - 1), size * SPREAD);
        const filled = 1 - (left - gap * (s.length - 1)) / width;
        const score = ((size * CAP) / cap) * 1.2 + filled * 4 - Math.abs(stretch - IDEAL) / 60 - (gap / size) * 4;
        if (!best || score > best.score) best = { text: s, size, stretch, gap: gap < 0.5 ? 0 : gap, score };
      }
      return best!;
    };
    let CAP = 0.7;
    const lay = () => {
      const width = el.clientWidth;
      CAP = parseFloat(getComputedStyle(el).getPropertyValue("--cap")) || 0.7;
      const tall = parseFloat(getComputedStyle(el).getPropertyValue("--name-tall")) * window.innerHeight;
      if (!width || !tall) return;
      el.append(ruler);
      const words = text.trim().split(/\s+/);
      let best: { lines: Line[]; score: number } | null = null;
      for (let rows = 1; rows <= Math.min(3, words.length); rows++) {
        const cap = (tall - (rows - 1) * window.innerHeight * GAP) / rows;
        for (const option of splits(words, rows)) {
          const set = option.map((s) => fit(s, width, cap));
          const score = Math.min(...set.map((l) => l.score)) - (rows - 1) * 0.15;
          if (!best || score > best.score) best = { lines: set, score };
        }
      }
      ruler.remove();
      if (!best) return;
      setLines(best.lines);
      // The picture stands up to a third over the last line, however tall the name came out.
      const last = best.lines[best.lines.length - 1].size * CAP;
      const bottom = el.offsetTop + best.lines.reduce((sum, l) => sum + l.size * CAP, 0) + (best.lines.length - 1) * window.innerHeight * GAP + best.lines.slice(0, -1).reduce((sum, l) => sum + tail(l), 0);
      el.parentElement?.style.setProperty("--meet", `${Math.round(bottom - last * OVER)}px`);
    };
    lay();
    // Again in the real letters once they are here, and whenever the width changes.
    let live = true;
    const again = () => {
      if (!live) return;
      known.clear();
      lay();
    };
    const family = getComputedStyle(el).fontFamily;
    void document.fonts.load(`${getComputedStyle(el).fontWeight} 100px ${family}`, text.toUpperCase()).then(again, () => {});
    let width = el.clientWidth;
    const watch = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      again();
    });
    watch.observe(el);
    return () => {
      live = false;
      watch.disconnect();
    };
  }, [text]);

  return (
    <div ref={box} className="hero-name" data-ready={lines ? "" : undefined} aria-hidden>
      {(lines ?? [{ text, size: 0, stretch: 100, gap: 0 }]).map((l, i) => (
        <div
          key={i}
          className="hero-line"
          style={{ fontSize: l.size ? `${l.size}px` : undefined, fontStretch: `${l.stretch}%`, marginBottom: lines && i < lines.length - 1 ? tail(l) : 0, letterSpacing: `calc(var(--track) + ${l.gap}px)`, "--i": i } as CSSProperties}
        >
          <span style={{ marginRight: `calc(-1 * (var(--track) + ${l.gap}px))` }}>{l.text}</span>
        </div>
      ))}
    </div>
  );
}

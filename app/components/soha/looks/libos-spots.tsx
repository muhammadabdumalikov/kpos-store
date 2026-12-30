"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */

import { useEffect, useState } from "react";
import { useShownPrice } from "@/hooks/useLibosCurrency";
import type { HomeProduct } from "../../HomeContent";
import { toCatalogProduct } from "@/lib/catalog-pages";
import type { StoreInfo } from "@/lib/store-api";
import { sectionOf } from "@/lib/theme-sections";
import { productDetail } from "../motion";
import { focus } from "../parts";
import { Single } from "./libos-motion";

// The wide picture with a dot on each product in it, after Blum's: a dot opens
// the product's name and price and brings its card up beside the picture. The
// picture, the places and the products are the shop's own (section "feature");
// an empty shop's preview shows the sample's. No place is ever guessed.

export type FeatureSection = { picture?: string; title?: string; dots?: { x: number; y: number; product?: string }[] };
type Spot = { x: number; y: number; product: HomeProduct };

const inside = (n: number) => Number.isFinite(n) && n >= 0 && n <= 100;

/** The section to show: a sample only where the whole shop is one, else its goods would stand among real ones. */
export function featureOf(info: StoreInfo | null | undefined): FeatureSection | null {
  const s = sectionOf<FeatureSection>(info, "feature");
  if (!s?.picture || !s.dots?.some((d) => d.product && inside(d.x) && inside(d.y))) return null;
  return s.sample && !info?.samples?.empty ? null : s;
}

/** The dots' products: those already on the page, the rest asked for one by one. One that is gone has no dot. */
function useSpots(section: FeatureSection, known: HomeProduct[]): Spot[] {
  const [asked, setAsked] = useState<Record<string, HomeProduct>>({});
  const dots = (section.dots ?? []).filter((d) => d.product && inside(d.x) && inside(d.y)).slice(0, 5);
  const here = new Map(known.map((p) => [p.id, p]));
  const missing = [...new Set(dots.map((d) => d.product!))].filter((id) => !here.has(id)).join(" ");
  useEffect(() => {
    if (!missing) return;
    let live = true;
    void Promise.all(missing.split(" ").map(productDetail)).then((list) => {
      if (live) setAsked(Object.fromEntries(list.flatMap((p) => (p ? [[p.id, toCatalogProduct(p)]] : []))));
    });
    return () => {
      live = false;
    };
  }, [missing]);
  return dots.flatMap(({ x, y, product }) => {
    const p = here.get(product!) ?? asked[product!];
    return p ? [{ x, y, product: p }] : [];
  });
}

export function Spots({ section, known, title, sharedLead }: { section: FeatureSection; known: HomeProduct[]; title: string; sharedLead: string | null }) {
  const spots = useSpots(section, known);
  const { spoken: format } = useShownPrice();
  const [at, setAt] = useState(0);
  /** Pressed open, until a press elsewhere, Escape or another slide. */
  const [open, setOpen] = useState<number | null>(null);
  /** Under the mouse or the keyboard's focus. */
  const [near, setNear] = useState<number | null>(null);
  const shown = near ?? open;

  useEffect(() => {
    if (shown === null) return;
    const close = () => {
      setOpen(null);
      setNear(null);
    };
    const press = (e: PointerEvent) => {
      if (!(e.target instanceof Element && e.target.closest(".libos-spot"))) close();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("pointerdown", press);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", press);
      document.removeEventListener("keydown", key);
    };
  }, [shown]);

  if (spots.length === 0) return null;
  return (
    <section aria-labelledby="home-feature" className="libos-feature">
      <figure className="libos-feature-photo libos-spots">
        <img src={section.picture} alt="" loading="lazy" decoding="async" />
        {spots.map(({ x, y, product: p }, i) => (
          <div key={p.id} className="libos-spot" data-shown={shown === i || undefined} data-side={x > 60 ? "left" : undefined} style={{ ["--x" as string]: `${x}%`, ["--y" as string]: `${y}%` }}>
            <button
              type="button"
              aria-label={`${p.name}, ${format(p.price)}`}
              aria-current={at === i || undefined}
              className={focus}
              onClick={() => {
                setOpen(i);
                setAt(i);
              }}
              onPointerEnter={(e) => e.pointerType === "mouse" && setNear(i)}
              onPointerLeave={() => setNear(null)}
              onFocus={(e) => e.currentTarget.matches(":focus-visible") && setNear(i)}
              onBlur={() => setNear(null)}
            />
            {/* The button's own name says the same. */}
            <p aria-hidden>
              <strong className="line-clamp-2">{p.name}</strong>
              <span>{format(p.price)}</span>
            </p>
          </div>
        ))}
      </figure>
      <div>
        <h2 id="home-feature" className="sr-only">
          {section.title || title}
        </h2>
        <Single
          list={spots.map((s) => s.product)}
          sharedLead={sharedLead}
          at={Math.min(at, spots.length - 1)}
          onAt={(i) => {
            setAt(i);
            setOpen((o) => (o === i ? o : null));
          }}
        />
      </div>
    </section>
  );
}

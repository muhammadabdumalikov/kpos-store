"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from any host */

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import { toOldPrice } from "@/lib/product-badges";
import { optionGroups } from "@/lib/product-options";
import { priceVaries, valuesOnSale } from "@/lib/product-variants";
import type { StoreInfo, StoreProduct } from "@/lib/store-api";
import { sectionOf } from "@/lib/theme-sections";
import { HomeCard, type HomeProduct } from "../../HomeContent";
import { productDetail } from "../motion";
import { focus } from "../parts";
import { Rise } from "./chinni-bits";

// "Shop this look": the owner's own picture with a number on each product in
// it (section "look"), after Gathergoods. A number brings its product up in the
// panel beside the picture. The places are the owner's: none are guessed, and
// a shop that set none keeps the shelf picture without numbers.

export type LookSection = {
  title?: string;
  picture?: string;
  /** Per cent of the whole picture, from its top left corner. */
  dots?: { x?: number; y?: number; product?: string }[];
};

const MOST = 8;
const inside = (n: number | undefined): n is number => typeof n === "number" && n >= 0 && n <= 100;

function toHome(p: StoreProduct): HomeProduct {
  const price = Math.round(parseFloat(String(p.priceOut)) || 0);
  const groups = optionGroups(p.options);
  return {
    id: p.id,
    name: p.name,
    price,
    image: p.image ?? undefined,
    quantity: p.quantity,
    quantityType: p.quantityType,
    preorder: p.preorder === true,
    leadTime: p.leadTime?.trim() || null,
    hasOptions: groups.length > 0,
    priceFrom: priceVaries(p.variants),
    oldPrice: toOldPrice(p.oldPrice, price),
    isNew: p.isNew === true,
    popular: p.popular === true,
    categoryId: p.categoryId,
    optionValues: valuesOnSale(p, groups[0]),
  };
}

/** The numbered picture, or `children` (the shelf's own) when the owner set none or none of its products is left. */
export function ChinniSpots({ info, known, sharedLead, children }: { info: StoreInfo | null; known: HomeProduct[]; sharedLead: string | null; children: ReactNode }) {
  const { t } = useTranslations();
  const s = sectionOf<LookSection>(info, "look");
  const dots = (s?.picture ? (s.dots ?? []) : []).filter((d) => inside(d.x) && inside(d.y) && d.product).slice(0, MOST);

  // Goods already on the page are used as they are, the rest are asked for one by one; null: gone.
  const [asked, setAsked] = useState<Record<string, HomeProduct | null>>({});
  const here = new Map(known.map((p) => [p.id, p]));
  const away = [...new Set(dots.map((d) => d.product!))].filter((id) => !here.has(id));
  const missing = away.join(" ");
  useEffect(() => {
    if (!missing) return;
    let live = true;
    const ids = missing.split(" ");
    void Promise.all(ids.map(productDetail)).then((list) => {
      if (live) setAsked(Object.fromEntries(ids.map((id, i) => [id, list[i] ? toHome(list[i]) : null])));
    });
    return () => {
      live = false;
    };
  }, [missing]);
  const waiting = away.some((id) => asked[id] === undefined);
  const shown = dots.flatMap((d) => {
    const product = here.get(d.product!) ?? asked[d.product!];
    return product ? [{ x: d.x!, y: d.y!, product }] : [];
  });

  const [at, setAt] = useState(0);
  /** Width by height: the numbers keep to the picture however it is cropped. */
  const [shape, setShape] = useState<number | null>(null);
  const [broken, setBroken] = useState(false);
  const photo = useRef<HTMLImageElement>(null);
  const picture = s?.picture;
  // Heard by hand, not through onLoad: a picture that comes while the page is waking up is not missed.
  useEffect(() => {
    const img = photo.current;
    if (!img) return;
    const read = () => {
      if (img.naturalHeight > 0) setShape(img.naturalWidth / img.naturalHeight);
      else if (img.complete) setBroken(true);
    };
    if (img.complete) read();
    img.addEventListener("load", read);
    img.addEventListener("error", read);
    return () => {
      img.removeEventListener("load", read);
      img.removeEventListener("error", read);
    };
  }, [picture]);

  if (!picture || dots.length === 0 || broken || (shown.length === 0 && !waiting)) return children;
  // Numbers wait for all the goods, so none of them changes under the finger; a product already here stands in the panel meanwhile.
  const ready = waiting ? [] : shown;
  const now = Math.min(at, Math.max(0, ready.length - 1));
  const one = (ready[now] ?? shown[0])?.product;
  return (
    <Rise as="section" aria-labelledby="home-look" className="chinni-block chinni-wide chinni-look chinni-spots">
      <div className="chinni-spots-photo" style={shape ? ({ "--shape": shape } as CSSProperties) : undefined}>
        <div>
          <img ref={photo} src={picture} alt="" loading="lazy" decoding="async" />
          {/* The same numbers stand under the product, for the keyboard and a screen reader. */}
          {shape !== null &&
            ready.map((d, i) => (
              <button key={i} type="button" tabIndex={-1} aria-hidden title={d.product.name} data-on={i === now || undefined} onClick={() => setAt(i)} style={{ left: `${d.x}%`, top: `${d.y}%` }}>
                <span>{i + 1}</span>
              </button>
            ))}
        </div>
      </div>
      <div className="chinni-look-card">
        <h2 id="home-look" className="chinni-h3">
          {s.title || t("home.lookTitle")}
        </h2>
        <div key={one?.id} className="chinni-look-one" data-off={(one?.oldPrice ?? 0) > (one?.price ?? 0) || undefined}>
          {one && <HomeCard product={one} sharedLead={sharedLead} variant="spot" />}
        </div>
        {ready.length > 1 && (
          <div className="chinni-dots">
            {ready.map((d, i) => (
              <button key={i} type="button" aria-label={`${t("home.viewProduct")}: ${d.product.name}`} aria-pressed={i === now} onClick={() => setAt(i)} className={focus}>
                <span>{i + 1}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </Rise>
  );
}

/** The first lines of the product's own description, under its price. */
export function SpotText({ id }: { id: string }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void productDetail(id).then((p) => live && setText(p?.description?.trim() || null));
    return () => {
      live = false;
    };
  }, [id]);
  return text ? <p className="chinni-spot-text">{text}</p> : null;
}

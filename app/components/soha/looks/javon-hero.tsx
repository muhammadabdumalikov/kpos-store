"use client";
/* eslint-disable @next/next/no-img-element -- a cut-out made for its place, or an object URL made in the browser */

import Link from "@/app/components/ShopLink";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import { cutout, type Cutout } from "@/lib/cutout";
import { stockOf } from "@/lib/stock";
import type { StoreInfo } from "@/lib/store-api";
import { useThemeMedia } from "@/lib/preview-media";
import type { HomeProduct } from "../../HomeContent";
import { STORE_HERO_ID } from "../../MobileHeader";
import { ChevronRightIcon } from "../../icons/ShopIcons";
import { focus } from "../parts";
import { JavonName } from "./javon-name";
import { PairLabel, useShotPair } from "./javon-pair";

// The top of the home page: the shop's name in capitals from edge to edge on
// one studio colour, and one of its pairs standing in front of the letters.
//
// The picture is the shop's own pair, alone, standing on the studio's floor
// (the theme's "hero" slot, lib/theme-media). It comes cut out of its backdrop
// with its own shadow, so the studio runs on to any width and the name passes
// behind the shoes. The studio is one colour in every shop, and the server
// stands every product in the same place at the same size (.hero-pair in
// soha/javon.css). Pictures from before that show the pair worn, cut off by the
// lower edge: those carry a `top` (.hero-shot). A shop that has not made the
// picture yet gets the newest pair whose photo can be cut out in the browser
// (lib/cutout), in a light studio: what a quick cut leaves of the photo's white
// ground does not show there.
//
// The shop may put in a photo of its own instead. It keeps its background and
// fills the whole top, darkened a little, and the name and the header are white
// on it.

/** Products tried for the stand-in, newest first. */
const CANDIDATES = 8;

export function JavonHero({ info, products }: { info: StoreInfo; products: HomeProduct[] }) {
  const { t } = useTranslations();
  const shot = useThemeMedia(info).hero ?? null;
  const photo = shot?.own === true;
  const worn = shot && !photo && shot.top != null ? shot.top : null;
  const shown = useShotPair(shot, products);
  const stand = useStandIn(products, shot === null);
  const pair = shot ? shown : (stand?.product ?? null);
  const line = info.tagline?.trim();

  return (
    <section
      id={STORE_HERO_ID}
      aria-label={t("home.newArrivals")}
      className="hero -mx-4 lg:mx-0"
      data-photo={photo || undefined}
    >
      <div className="hero-scene" style={worn !== null ? ({ "--top": worn } as CSSProperties) : undefined}>
        {info.name && <JavonName text={info.name} />}
        {shot && (
          <Picture href={pair && `/products/${pair.id}`} name={pair?.name}>
            <img
              key={shot.src}
              className={photo ? "hero-photo" : worn !== null ? "hero-shot" : "hero-pair"}
              src={shot.src}
              alt={pair?.name ?? ""}
              fetchPriority="high"
              draggable={false}
            />
          </Picture>
        )}
        {!shot && stand && (
          <Picture href={`/products/${stand.product.id}`} name={stand.product.name}>
            <img className="hero-stand" src={stand.cut.url} alt="" draggable={false} style={{ "--ratio": stand.cut.ratio } as CSSProperties} />
          </Picture>
        )}
      </div>
      {pair && <PairLabel key={pair.id} product={pair} />}
      <div className="hero-side">
        {line && <p className="line-clamp-3 break-words">{line}</p>}
        <Link href="/catalog" className={`hero-all ${focus}`}>
          {t("home.wholeCatalog")}
          <ChevronRightIcon className="h-4 w-4" strokeWidth={2} />
        </Link>
      </div>
    </section>
  );
}

function Picture({ href, name, children }: { href: string | null; name?: string; children: ReactNode }) {
  if (!href) return <div className="hero-picture">{children}</div>;
  return (
    <Link href={href} aria-label={name} className="hero-picture outline-none" draggable={false} tabIndex={-1}>
      {children}
    </Link>
  );
}

/** The newest pair in stock whose photo can be cut out well, large. */
function useStandIn(products: HomeProduct[], wanted: boolean): { product: HomeProduct; cut: Cutout } | null {
  const [found, setFound] = useState<{ product: HomeProduct; cut: Cutout } | null>(null);
  const candidates = wanted
    ? products.filter((p) => p.image && p.price > 0 && !stockOf(p.quantity, p.preorder).soldOut).slice(0, CANDIDATES)
    : [];
  const key = candidates.map((p) => `${p.id}:${p.image}`).join("|");
  useEffect(() => {
    let live = true;
    void (async () => {
      for (const product of candidates) {
        const cut = await cutout(product.image!);
        if (!live) return;
        if (cut) return setFound({ product, cut });
      }
    })();
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the candidates are the key
  }, [key]);
  return found;
}

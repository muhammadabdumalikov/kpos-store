"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */

import { useState, type ReactNode } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import { pickAnyHero } from "@/lib/home-picks";
import { placeOf } from "@/lib/sample-place";
import type { StoreBanner } from "@/lib/store-api";
import { HomeCard, type HomeProduct } from "../../HomeContent";
import { STORE_HERO_ID } from "../../MobileHeader";
import { CoverImg, focus, useShopFace, type IntroProps } from "../parts";
import { Go, bannerHref, isSampleCover } from "./chinni-bits";

// The slideshow: the shop's cover with its line on it, then its banners, each
// with one product on a white card in the corner. A thin line beside the slide's
// number fills in five seconds and turns the page; it waits under the pointer
// and while anything inside holds the focus.

type Slide = { id: string; media: ReactNode; title: string; text: string | null; action: { href: string; label: string } | null; product: HomeProduct | null };

// Slides 2 and 3 of the template's sample shop (lib/theme-samples/chinni), for the
// owner trying the theme on. They follow the sample cover, so one cover or banner
// of the shop's own and they are gone.
function SampleImg({ wide, phone }: { wide: string; phone: string | null }) {
  return (
    <picture className="contents">
      {phone && <source media="(max-width: 1023px)" srcSet={phone} />}
      <img src={wide} alt="" loading="lazy" decoding="async" />
    </picture>
  );
}

export function ChinniHero({ info, orderLead, products = [], banners = [] }: IntroProps & { banners?: StoreBanner[] }) {
  const { t } = useTranslations();
  const face = useShopFace(info, orderLead);
  const sampled = banners.length === 0 && isSampleCover(info);
  const [at, setAt] = useState(0);
  const [turned, setTurned] = useState(false);

  const first = pickAnyHero(products);
  // The markdowns first, then whatever has a photo: one for each slide.
  const spare = [...products.filter((p) => p.oldPrice), ...products].filter((p, i, all) => p.image && p.id !== first?.id && all.indexOf(p) === i);
  const productOf = (b: StoreBanner, i: number) => (b.link.type === "product" ? products.find((p) => p.id === b.link.value) : undefined) ?? spare[i] ?? null;

  const slides: Slide[] = [
    {
      id: "cover",
      media: face.cover.url ? <CoverImg cover={face.cover} alt="" fetchPriority="high" /> : null,
      title: face.tagline ?? face.name,
      text: face.tagline ? face.delivery : null,
      action: { href: "/catalog", label: t("nav.catalog") },
      product: first,
    },
    ...banners.map((b, i) => {
      const href = bannerHref(b);
      return {
        id: b.id,
        media: <img src={b.image} alt="" loading="lazy" decoding="async" />,
        title: b.title?.trim() ?? "",
        text: b.subtitle?.trim() || null,
        action: href ? { href, label: b.buttonLabel?.trim() || t("home.viewProduct") } : null,
        product: productOf(b, i),
      };
    }),
    ...(sampled ? [t("home.newArrivals"), t("home.allProducts")] : []).flatMap((title, i) => {
      const wide = placeOf(info, `slide-${i + 2}`);
      if (!wide) return [];
      return {
        id: `sample-${i}`,
        media: <SampleImg wide={wide} phone={placeOf(info, `slide-${i + 2}-phone`)} />,
        title,
        text: null,
        action: { href: "/catalog", label: t("nav.catalog") },
        product: spare[i] ?? null,
      };
    }),
  ];
  const shown = Math.min(at, slides.length - 1);
  const go = (i: number) => {
    setTurned(true);
    setAt((i + slides.length) % slides.length);
  };

  return (
    <section id={STORE_HERO_ID} className="hero chinni-hero chinni-wide" aria-roledescription="carousel" aria-labelledby="store-title" data-turned={turned || undefined}>
      <div className="chinni-slides">
        {slides.map((s, i) => (
          <div key={s.id} className="chinni-slide" data-on={i === shown || undefined} inert={i !== shown} data-plain={s.media === null || undefined}>
            <div className="chinni-slide-frame">
              {s.media && <div className="chinni-slide-media">{s.media}</div>}
              <div className="chinni-slide-words">
                {s.title && (
                  <p className="chinni-slide-title" data-size={s.title.length <= 34 ? "l" : s.title.length <= 72 ? "m" : "s"}>
                    {s.title}
                  </p>
                )}
                {s.text && <p className="chinni-slide-text">{s.text}</p>}
                {s.action && (
                  <Go href={s.action.href} tone="light">
                    {s.action.label}
                  </Go>
                )}
              </div>
            </div>
            {s.product && (
              <div className="chinni-slide-product">
                <HomeCard product={s.product} sharedLead={orderLead} variant="hero" />
              </div>
            )}
          </div>
        ))}
        {slides.length > 1 && (
          <div className="chinni-pages">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => go(i)}
                aria-label={t("home.bannerNth").replace("{n}", String(i + 1))}
                aria-current={i === shown || undefined}
                className={focus}
              >
                {String(i + 1).padStart(2, "0")}.
                {i === shown && (
                  <span className="chinni-pages-line" aria-hidden>
                    <span onAnimationEnd={() => go(i + 1)} />
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

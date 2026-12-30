"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */

import Link from "@/app/components/ShopLink";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import { placeOf } from "@/lib/sample-place";
import type { StoreInfo } from "@/lib/store-api";
import { STORE_HERO_ID } from "../../MobileHeader";
import { ArrowRightIcon } from "../../icons/ShopIcons";
import { ShopVideo } from "../ShopVideo";
import { CoverImg, focus, useShopFace, type IntroProps } from "../parts";
import { Rise, Title } from "./shabnam-bits";

// Shabnam's two moving pictures: the first screen and the wide "about the
// shop" block. A shop has one clip (StoreInfo.coverVideo), so its first screen
// is one slide. A second slide and the block's clip exist only as the theme's
// samples (lib/sample-place), and only in the preview of a shop that is still
// empty: an owner with goods must see the page their shoppers get.

const sampleOf = (info: StoreInfo | null, place: string) => (info?.samples?.empty ? placeOf(info, place) : null);

/** How long a slide stays, ms. */
const TURN = 10000;

/** The large line with the two buttons, low on the picture. */
function Words({ line }: { line: string }) {
  const { t } = useTranslations();
  const size = line.length <= 40 ? "l" : line.length <= 80 ? "m" : "s";
  return (
    <div className="shabnam-hero-words">
      <p className="shabnam-hero-line" data-size={size}>
        <Title text={line} />
      </p>
      <div className="shabnam-hero-go">
        <a href="#home-products" className={`shabnam-btn shabnam-btn--line ${focus}`}>
          {t("home.newArrivals")}
        </a>
        <Link href="/catalog" className={`shabnam-btn shabnam-btn--full ${focus}`}>
          {t("nav.catalog")}
        </Link>
      </div>
    </div>
  );
}

type Slide = { key: string; line: string; clip: string | null; still: string | null; picture: ReactNode };

/** Two slides or more: they turn by themselves until pointed at, focused, or their clip is stopped. */
function Slides({ slides }: { slides: Slide[] }) {
  const { t } = useTranslations();
  const [at, setAt] = useState(0);
  const [over, setOver] = useState(false);
  const [stopped, setStopped] = useState<string[]>([]);
  const run = !over && !stopped.includes(slides[at].key);
  const next = slides[(at + 1) % slides.length];
  const go = (by: number) => setAt((now) => (now + by + slides.length) % slides.length);
  useEffect(() => {
    if (!run || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setTimeout(() => setAt((now) => (now + 1) % slides.length), TURN);
    return () => clearTimeout(id);
  }, [at, run, slides.length]);
  return (
    <section
      id={STORE_HERO_ID}
      className="hero shabnam-hero shabnam-slides shabnam-bleed"
      data-covered
      data-run={run || undefined}
      style={{ "--turn": `${TURN}ms` } as CSSProperties}
      onPointerEnter={(e) => e.pointerType === "mouse" && setOver(true)}
      onPointerLeave={() => setOver(false)}
      onFocus={(e) => e.target.matches(":focus-visible") && setOver(true)}
      onBlur={() => setOver(false)}
      onClickCapture={(e) => {
        // The clip's own button (ShopVideo) stops the turning with it.
        if (!(e.target as Element).closest('[data-part="shop-video-toggle"]')) return;
        const key = slides[at].key;
        setStopped((list) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]));
      }}
    >
      {slides.map((s, i) => (
        <div key={s.key} className="shabnam-slide" data-on={i === at || undefined} data-middle={i % 2 === 1 || undefined} inert={i !== at}>
          <div className="shabnam-hero-photo">
            {s.picture}
            <ShopVideo src={s.clip} toggleClassName="shabnam-hero-stop" />
          </div>
          <Words line={s.line} />
        </div>
      ))}
      <div className="shabnam-slides-go">
        <button type="button" aria-label={t("home.bannerPrev")} onClick={() => go(-1)} className={focus}>
          <ArrowRightIcon className="h-6 w-6 rotate-180" strokeWidth={1.2} />
        </button>
        <button type="button" aria-label={t("home.bannerNext")} onClick={() => go(1)} className={focus}>
          {next.still && <img src={next.still} alt="" />}
          <i key={at} />
          <ArrowRightIcon className="h-6 w-6" strokeWidth={1.2} />
        </button>
      </div>
      <div className="shabnam-slides-bars">
        {slides.map((s, i) => (
          <button key={s.key} type="button" aria-label={t("home.bannerNth").replace("{n}", String(i + 1))} aria-current={i === at || undefined} onClick={() => setAt(i)} className={focus}>
            <i key={`${s.key}-${at}`} />
          </button>
        ))}
      </div>
    </section>
  );
}

/** The first screen: the cover (its photo, with the shop's silent clip over it if it has one) from edge to edge, the shop's line low on its left with two buttons. No cover: the same words on sage. */
export function AfterBar({ info }: IntroProps) {
  const { t } = useTranslations();
  const face = useShopFace(info);
  const line = face.tagline ?? face.name;
  const clip = info?.coverVideo ?? null;
  const picture = face.cover.url ? <CoverImg cover={face.cover} alt="" fetchPriority="high" /> : null;
  const second = sampleOf(info, "video-2");
  if (second && (picture || clip)) {
    const still = sampleOf(info, "video-2-cover");
    return (
      <Slides
        slides={[
          { key: "cover", line, clip, still: face.cover.url, picture },
          { key: "video-2", line: t("home.allProducts"), clip: second, still, picture: still && <img src={still} alt="" /> },
        ]}
      />
    );
  }
  return (
    <section id={STORE_HERO_ID} className="hero shabnam-hero shabnam-bleed" data-covered={picture !== null || Boolean(clip) || undefined}>
      {(picture || clip) && (
        <div className="shabnam-hero-photo">
          {picture}
          <ShopVideo src={clip} toggleClassName="shabnam-hero-stop" />
        </div>
      )}
      <Words line={line} />
    </section>
  );
}

/** A clip as wide as the page with the shop's name on it and the way to its terms. Only where there is a clip or its picture: see the top of the file. */
export function Story({ info }: { info: StoreInfo | null }) {
  const { t } = useTranslations();
  const face = useShopFace(info);
  const clip = sampleOf(info, "story");
  const still = sampleOf(info, "story-cover");
  if (!clip && !still) return null;
  return (
    <section aria-labelledby="shabnam-story" className="shabnam-story shabnam-bleed">
      {still && <img src={still} alt="" loading="lazy" decoding="async" />}
      <ShopVideo src={clip} toggleClassName="shabnam-hero-stop" />
      <Rise className="shabnam-story-words">
        <p>{t("home.about")}</p>
        <h2 id="shabnam-story">{face.name}</h2>
        {(face.facts.length > 0 || face.contacts.length > 0) && (
          <a href="#home-about" className={focus}>
            {t("home.contactsAria")}
          </a>
        )}
      </Rise>
    </section>
  );
}

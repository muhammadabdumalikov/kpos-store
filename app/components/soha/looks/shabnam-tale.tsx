"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */

import { useEffect, useRef, useState } from "react";
import Link from "@/app/components/ShopLink";
import { usePrice } from "@/hooks/usePrice";
import { useTranslations } from "@/hooks/useTranslations";
import { formatAmount } from "@/lib/format";
import type { StoreInfo, StoreProduct } from "@/lib/store-api";
import { storeContacts } from "@/lib/store-contacts";
import { sectionOf, type SectionLink } from "@/lib/theme-sections";
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, InstagramIcon } from "../../icons/ShopIcons";
import { productDetail } from "../motion";
import { categoryHref, focus } from "../parts";
import { Rise, Title } from "./shabnam-bits";

// Shabnam's last blocks, after the Eurus demo: the founder's words that change
// as the page is scrolled, customers' reviews with pictures, questions beside a
// picture, ten pictures from Instagram. Each reads one settings object of the
// shop (lib/theme-sections) and is not there without it; the owner's preview
// shows the theme's samples under a line that says so. The newsletter form is
// in shabnam-letter.tsx. Paint: app/soha/shabnam-tale.css.

export type FounderItem = { label?: string; title: string; text?: string; sign?: string; button?: string; link?: SectionLink; picture?: string };
export type Founder = { picture?: string; items?: FounderItem[] };
export type Review = { name: string; note?: string; stars?: number; heading?: string; text: string; picture?: string; avatar?: string; product?: string };
export type Reviews = { title?: string; items?: Review[] };
export type Faq = { title?: string; picture?: string; items?: { question: string; answer: string }[] };
export type GalleryPost = { picture: string; link?: SectionLink; product?: string; product2?: string };
export type Gallery = { title?: string; items?: GalleryPost[] };

const WORDS = {
  uz: { note: "Namuna: xaridorga koʻrinmaydi", reviewsNote: "Namuna: bular haqiqiy mijozlar fikri emas, xaridorga koʻrinmaydi", reviews: "Mijozlarimiz fikri", faq: "Savol va javoblar", gallery: "Instagram sahifamizdan", follow: "Kuzatib boring", prev: "Oldingi", next: "Keyingi", stars: "5 dan {n} baho", post: "Instagramdagi post" },
  ru: { note: "Образец: покупатели его не видят", reviewsNote: "Образец: это не отзывы настоящих покупателей, покупатели их не видят", reviews: "Отзывы покупателей", faq: "Вопросы и ответы", gallery: "Из нашего Instagram", follow: "Подписаться", prev: "Назад", next: "Вперёд", stars: "Оценка {n} из 5", post: "Публикация в Instagram" },
  en: { note: "Sample: shoppers do not see it", reviewsNote: "Sample: these are not real customer reviews, shoppers do not see them", reviews: "Customers love us", faq: "Questions and answers", gallery: "As seen on Instagram", follow: "Follow us", prev: "Previous", next: "Next", stars: "{n} out of 5", post: "Post on Instagram" },
};
const useWords = () => WORDS[useTranslations().locale];
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Where a setting's link leads; null for an address that is neither a page of the shop nor a web page. */
function hrefOf(link: SectionLink | undefined): string | null {
  const value = link?.value?.trim();
  if (!link || !value) return null;
  if (link.type === "product") return `/products/${encodeURIComponent(value)}`;
  if (link.type === "category") return categoryHref(value);
  return /^(https?:\/\/|\/(?!\/))/i.test(value) ? value : null;
}

function Go({ link, className, children, label }: { link: SectionLink | undefined; className: string; children: React.ReactNode; label?: string }) {
  const href = hrefOf(link);
  if (!href) return null;
  return href.startsWith("/") ? (
    <Link href={href} className={className} aria-label={label}>
      {children}
    </Link>
  ) : (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className} aria-label={label}>
      {children}
    </a>
  );
}

/** The product a setting names, asked for once `on`; null until then and when it is gone. */
function useGood(id: string | undefined, on: boolean): StoreProduct | null {
  const [good, setGood] = useState<StoreProduct | null>(null);
  useEffect(() => {
    if (!id || !on) return;
    let live = true;
    void productDetail(id).then((p) => live && setGood(p));
    return () => {
      live = false;
    };
  }, [id, on]);
  return good?.id === id ? good : null;
}

/** True from the moment the block comes near the window. */
function useNear<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const eye = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "600px" });
    eye.observe(el);
    return () => eye.disconnect();
  }, []);
  return [ref, near] as const;
}

/**
 * On a wide screen each text has a window's height of its own and the picture
 * beside them stays, changing at the half way; a text fades as it leaves the
 * middle. On a phone the texts are swiped under the picture.
 */
function Tale({ founder }: { founder: Founder & { sample?: boolean } }) {
  const words = useWords();
  const row = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(0);
  const items = (founder.items ?? []).filter((i) => i.title);
  const count = items.length;
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      const cells = [...el.children] as HTMLElement[];
      const side = el.scrollWidth > el.clientWidth + 4;
      if (side) {
        setAt(Math.min(cells.length - 1, Math.round(el.scrollLeft / el.clientWidth)));
        for (const c of cells) c.style.removeProperty("--seen");
        return;
      }
      const middle = window.innerHeight / 2;
      let best = 0;
      let least = Infinity;
      cells.forEach((c, i) => {
        const r = c.getBoundingClientRect();
        const off = r.top + r.height / 2 - middle;
        if (Math.abs(off) < least) [best, least] = [i, Math.abs(off)];
        // The first stands clear before the block is reached, the last after it is passed.
        const free = (i === 0 && off > 0) || (i === cells.length - 1 && off < 0);
        c.style.setProperty("--seen", free ? "1" : Math.max(0, 1 - Math.abs(off) / middle).toFixed(3));
      });
      setAt(best);
    };
    const ask = () => {
      frame ||= requestAnimationFrame(read);
    };
    read();
    // Captured: inside Telegram on iOS the body scrolls, not the window.
    document.addEventListener("scroll", ask, { passive: true, capture: true });
    window.addEventListener("resize", ask);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("scroll", ask, { capture: true });
      window.removeEventListener("resize", ask);
    };
  }, [count]);
  if (count === 0) return null;
  // A text without a picture keeps the one before it.
  let shown = Math.min(at, count - 1);
  while (shown > 0 && !items[shown].picture) shown--;
  const pictured = items.some((i) => i.picture);
  return (
    <section aria-label={items[0].label || items[0].title} className="shabnam-tale shabnam-bleed" data-plain={!pictured || undefined}>
      <div className="shabnam-tale-back" aria-hidden>
        {founder.picture && <img src={founder.picture} alt="" loading="lazy" decoding="async" />}
      </div>
      <div className="shabnam-tale-in">
        {pictured && (
          <div className="shabnam-tale-side">
            <div>{items.map((i, n) => i.picture && <img key={n} src={i.picture} alt="" loading="lazy" decoding="async" data-on={n === shown || undefined} />)}</div>
          </div>
        )}
        <ul ref={row} className="no-scrollbar">
          {items.map((i, n) => (
            <li key={n}>
              <div>
                {i.label && <p className="shabnam-tale-label">{i.label}</p>}
                <h2 className="shabnam-h2">
                  <Title text={i.title} />
                </h2>
                {i.text
                  ?.split(/\n+/)
                  .filter((p) => p.trim())
                  .map((p, k) => <p key={k}>{p}</p>)}
                {i.sign && <p className="shabnam-tale-sign">{i.sign}</p>}
                {i.button && (
                  <Go link={i.link} className={`shabnam-btn shabnam-btn--full ${focus}`}>
                    {i.button}
                  </Go>
                )}
              </div>
            </li>
          ))}
        </ul>
        {count > 1 && (
          <div className="shabnam-tale-dots">
            {items.map((i, n) => (
              <button
                key={n}
                type="button"
                aria-label={i.label || i.title}
                aria-current={n === at || undefined}
                onClick={() => row.current?.scrollTo({ left: n * row.current.clientWidth, behavior: calm() ? "auto" : "smooth" })}
                className={focus}
              />
            ))}
          </div>
        )}
      </div>
      {founder.sample && <small className="shabnam-sample">{words.note}</small>}
    </section>
  );
}

function Stars({ count }: { count: number }) {
  const words = useWords();
  const n = Math.round(count);
  if (!(n >= 1 && n <= 5)) return null;
  return (
    <p role="img" aria-label={words.stars.replace("{n}", String(n))} className="shabnam-stars">
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} viewBox="2 2 20 19" data-on={i <= n || undefined} aria-hidden>
          <path d="m12 2.600 2.900 5.900 6.500.95-4.700 4.600 1.100 6.450L12 17.450 6.200 20.500l1.100-6.450-4.700-4.600 6.500-.95Z" />
        </svg>
      ))}
    </p>
  );
}

/** The product a review is about; nothing while it is unknown or once it is gone. */
function ReviewGood({ id, on }: { id: string; on: boolean }) {
  const { t } = useTranslations();
  const { parts } = usePrice();
  const good = useGood(id, on);
  if (!good) return null;
  const price = Number(good.priceOut);
  const was = Number(good.oldPrice);
  const { amount, suffix } = parts(price, (good.quantityType ?? null) as Parameters<typeof parts>[1]);
  return (
    <Link href={`/products/${good.id}`} className={`shabnam-review-good ${focus}`}>
      {good.image && <img src={good.image} alt="" loading="lazy" decoding="async" />}
      <span>
        <b>{good.name}</b>
        <span data-sale={was > price || undefined}>
          {price > 0 ? `${amount} ${suffix}` : t("product.priceOnRequest")}
          {price > 0 && was > price && <s>{formatAmount(was)}</s>}
        </span>
      </span>
    </Link>
  );
}

function ReviewRow({ reviews }: { reviews: Reviews & { sample?: boolean } }) {
  const words = useWords();
  const [box, near] = useNear<HTMLElement>();
  const row = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(0);
  const [stops, setStops] = useState(2);
  const items = (reviews.items ?? []).filter((r) => r.name && r.text);
  const count = items.length;
  const step = () => (row.current?.firstElementChild as HTMLElement | null)?.getBoundingClientRect().width || 1;
  const read = () => {
    const el = row.current;
    if (!el) return;
    const wide = step();
    setStops(Math.max(1, Math.round((el.scrollWidth - el.clientWidth) / wide) + 1));
    setAt(Math.round(el.scrollLeft / wide));
  };
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const size = new ResizeObserver(read);
    size.observe(el);
    return () => size.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `read` holds only refs and setters
  }, [count]);
  if (count === 0) return null;
  const go = (way: number) => row.current?.scrollTo({ left: ((at + way + stops) % stops) * step(), behavior: calm() ? "auto" : "smooth" });
  return (
    <section ref={box} aria-labelledby="home-reviews" className="shabnam-reviews">
      <Rise className="shabnam-reviews-head">
        <h2 id="home-reviews" className="shabnam-h2">
          <Title text={reviews.title || words.reviews} />
        </h2>
        {stops > 1 && (
          <p aria-hidden>
            {at + 1}
            <i />
            {stops}
          </p>
        )}
      </Rise>
      <div className="shabnam-reviews-row">
        <ul ref={row} onScroll={read} tabIndex={0} aria-labelledby="home-reviews" className={`no-scrollbar ${focus}`}>
          {items.map((r, i) => (
            <li key={i}>
              <article data-bare={!r.picture || undefined}>
                {r.picture && <img src={r.picture} alt="" loading="lazy" decoding="async" className="shabnam-review-photo" />}
                <div>
                  <header>
                    {r.avatar ? <img src={r.avatar} alt="" loading="lazy" decoding="async" /> : <span aria-hidden>{[...r.name.trim()][0]?.toUpperCase()}</span>}
                    <p>
                      <b className="break-words">{r.name}</b>
                      {r.note && <span className="break-words">{r.note}</span>}
                    </p>
                  </header>
                  {r.stars ? <Stars count={r.stars} /> : null}
                  {r.heading && <h3>{r.heading}</h3>}
                  <p className="shabnam-review-text">{r.text}</p>
                  {r.product && <ReviewGood id={r.product} on={near} />}
                </div>
              </article>
            </li>
          ))}
        </ul>
        {stops > 1 && (
          <>
            <button type="button" data-side="prev" onClick={() => go(-1)} aria-label={words.prev} className={focus}>
              <ChevronLeftIcon className="h-5 w-5" strokeWidth={1.4} />
            </button>
            <button type="button" data-side="next" onClick={() => go(1)} aria-label={words.next} className={focus}>
              <ChevronRightIcon className="h-5 w-5" strokeWidth={1.4} />
            </button>
          </>
        )}
      </div>
      {reviews.sample && <small className="shabnam-sample">{words.reviewsNote}</small>}
    </section>
  );
}

function Questions({ faq }: { faq: Faq & { sample?: boolean } }) {
  const words = useWords();
  const items = (faq.items ?? []).filter((i) => i.question && i.answer);
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="home-faq" className="shabnam-faq">
      <Rise>
        <h2 id="home-faq" className="shabnam-h2">
          <Title text={faq.title || words.faq} />
        </h2>
      </Rise>
      <div data-plain={!faq.picture || undefined}>
        {faq.picture && (
          <div className="shabnam-faq-photo">
            <img src={faq.picture} alt="" loading="lazy" decoding="async" />
          </div>
        )}
        <div className="shabnam-faq-list">
          {items.map((i, n) => (
            // One name: opening a question closes the one before it.
            <details key={n} name="shabnam-faq" open={n === 0}>
              <summary className={focus}>
                {i.question}
                <ChevronDownIcon className="h-4 w-4" strokeWidth={1.6} />
              </summary>
              <p>{i.answer}</p>
            </details>
          ))}
        </div>
      </div>
      {faq.sample && <small className="shabnam-sample">{words.note}</small>}
    </section>
  );
}

function GoodThumb({ id, on }: { id: string; on: boolean }) {
  const good = useGood(id, on);
  if (!good?.image) return null;
  return (
    <Link href={`/products/${good.id}`} aria-label={good.name} className={focus}>
      <img src={good.image} alt="" loading="lazy" decoding="async" />
    </Link>
  );
}

const MOST_POSTS = 10;

/** Ten squares, five to a row; a phone swipes them. The account is the shop's own from its contacts. */
function Instagram({ gallery, info }: { gallery: Gallery & { sample?: boolean }; info: StoreInfo | null }) {
  const words = useWords();
  const [box, near] = useNear<HTMLElement>();
  const posts = (gallery.items ?? []).filter((p) => p.picture).slice(0, MOST_POSTS);
  const account = storeContacts(info).find((c) => c.key === "instagram")?.href ?? null;
  if (posts.length === 0) return null;
  return (
    <section ref={box} aria-labelledby="home-gram" className="shabnam-gram">
      <Rise>
        <h2 id="home-gram" className="shabnam-h2">
          <Title text={gallery.title || words.gallery} />
        </h2>
        {account && (
          <a href={account} target="_blank" rel="noopener noreferrer" className={`shabnam-gram-follow ${focus}`}>
            {words.follow}
            <InstagramIcon className="h-4 w-4" />
          </a>
        )}
      </Rise>
      <ul className="no-scrollbar">
        {posts.map((p, i) => (
          <li key={i}>
            <img src={p.picture} alt="" loading="lazy" decoding="async" />
            <Go link={p.link} className={`shabnam-gram-open ${focus}`} label={`${words.post} ${i + 1}`}>
              <InstagramIcon className="h-4 w-4" />
            </Go>
            {(p.product || p.product2) && (
              <div>
                {p.product && <GoodThumb id={p.product} on={near} />}
                {p.product2 && <GoodThumb id={p.product2} on={near} />}
              </div>
            )}
          </li>
        ))}
      </ul>
      {gallery.sample && <small className="shabnam-sample">{words.note}</small>}
    </section>
  );
}

/** `galleryOnly`: under a category's list, where only the Instagram pictures stand. */
export default function ShabnamTale({ info, galleryOnly = false }: { info: StoreInfo | null; galleryOnly?: boolean }) {
  const founder = sectionOf<Founder>(info, "founder");
  const reviews = sectionOf<Reviews>(info, "reviews");
  const faq = sectionOf<Faq>(info, "faq");
  const gallery = sectionOf<Gallery>(info, "gallery");
  return (
    <>
      {!galleryOnly && founder && <Tale founder={founder} />}
      {!galleryOnly && reviews && <ReviewRow reviews={reviews} />}
      {!galleryOnly && faq && <Questions faq={faq} />}
      {gallery && <Instagram gallery={gallery} info={info} />}
    </>
  );
}

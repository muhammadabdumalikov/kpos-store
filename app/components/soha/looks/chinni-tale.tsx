"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import Link from "@/app/components/ShopLink";
import { usePrice } from "@/hooks/usePrice";
import { useTranslations } from "@/hooks/useTranslations";
import { formatAmount } from "@/lib/format";
import { isEmail, subscribe } from "@/lib/libos-signup";
import type { StoreInfo, StoreProduct } from "@/lib/store-api";
import { storeContacts } from "@/lib/store-contacts";
import { getStoreSlugClient } from "@/lib/store-slug";
import { sectionOf, type SectionLink } from "@/lib/theme-sections";
import { ArrowRightIcon, InstagramIcon } from "../../icons/ShopIcons";
import { productDetail } from "../motion";
import { categoryHref, focus } from "../parts";
import { ShopVideo } from "../ShopVideo";
import { Arrows, Go, Rise, RowLine, useRow } from "./chinni-bits";

// Chinni's content sections, after the Gathergoods demo: what the papers wrote,
// how to care for the goods, customers' words with pictures or clips, the
// newsletter; the Instagram row stands in the footer. Each reads one settings
// object of the shop (lib/theme-sections) and is not there without it; the
// owner's preview shows the theme's samples under a line that says so.
// Paint: app/soha/chinni-tale.css.

type Press = { title?: string; items?: { name: string; quote: string; logo?: string; link?: SectionLink }[] };
type Care = { title?: string; picture?: string; items?: { icon?: string; title: string; text?: string }[] };
type Review = { name: string; note?: string; layout?: string; text?: string; stars?: number; picture?: string; video?: string; product?: string };
type Reviews = { label?: string; title?: string; text?: string; button?: string; link?: SectionLink; items?: Review[] };
type Gallery = { title?: string; items?: { picture: string; link?: SectionLink }[] };
type Newsletter = { title?: string; text?: string };

const WORDS = {
  uz: { note: "Namuna: xaridorga koʻrinmaydi", pressNote: "Namuna: bu haqiqiy nashrlar soʻzi emas, xaridorga koʻrinmaydi", reviewsNote: "Namuna: bular haqiqiy mijozlar fikri emas, xaridorga koʻrinmaydi", press: "Biz haqimizda yozishdi", source: "Maqolani oʻqish", care: "Parvarish qoidalari", reviews: "Mijozlarimiz fikri", stars: "5 dan {n} baho", gallery: "Instagram sahifamiz", post: "Instagramdagi post", letter: "Yangiliklarga obuna", email: "Email manzilingiz", send: "Obuna boʻlish", bad: "Email manzilni toʻgʻri yozing", failed: "Yuborilmadi. Birozdan keyin qayta urinib koʻring", done: "Rahmat, manzilingiz qabul qilindi", sample: "Namuna: manzil hech qayerga yuborilmadi" },
  ru: { note: "Образец: покупатели его не видят", pressNote: "Образец: это не слова настоящих изданий, покупатели их не видят", reviewsNote: "Образец: это не отзывы настоящих покупателей, покупатели их не видят", press: "О нас пишут", source: "Читать статью", care: "Правила ухода", reviews: "Отзывы покупателей", stars: "Оценка {n} из 5", gallery: "Наш Instagram", post: "Публикация в Instagram", letter: "Подписка на новости", email: "Ваш email", send: "Подписаться", bad: "Проверьте адрес почты", failed: "Не отправлено. Попробуйте чуть позже", done: "Спасибо, адрес принят", sample: "Образец: адрес никуда не отправлен" },
  en: { note: "Sample: shoppers do not see it", pressNote: "Sample: not the words of real publications, shoppers do not see them", reviewsNote: "Sample: these are not real customer reviews, shoppers do not see them", press: "In the press", source: "Read the article", care: "Care guide", reviews: "What our customers say", stars: "{n} out of 5", gallery: "Follow us on Instagram", post: "Post on Instagram", letter: "Subscribe to our news", email: "Enter your email", send: "Subscribe", bad: "Check the email address", failed: "Not sent. Please try again a little later", done: "Thank you, your address is saved", sample: "Sample: the address was not sent anywhere" },
};
const useWords = () => WORDS[useTranslations().locale];

/** Where a setting's link leads; null for an address that is neither a page of the shop nor a web page. */
function hrefOf(link: SectionLink | undefined): string | null {
  const value = link?.value?.trim();
  if (!link || !value) return null;
  if (link.type === "product") return `/products/${encodeURIComponent(value)}`;
  if (link.type === "category") return categoryHref(value);
  return /^(https?:\/\/|\/(?!\/))/i.test(value) ? value : null;
}

function Out({ href, className, label, children }: { href: string; className: string; label?: string; children: ReactNode }) {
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

/** One quotation at a time; the arrows or a paper's mark change it. */
export function ChinniPress({ info }: { info: StoreInfo | null }) {
  const words = useWords();
  const [picked, setAt] = useState(0);
  const press = sectionOf<Press>(info, "press");
  const items = (press?.items ?? []).filter((i) => i.name && i.quote);
  if (!press || items.length === 0) return null;
  const at = Math.min(picked, items.length - 1);
  const many = items.length > 1;
  const go = (way: number) => setAt((at + way + items.length) % items.length);
  return (
    <Rise as="section" aria-labelledby="home-press" className="chinni-block chinni-wide">
      <div className="chinni-press">
        <div className="chinni-press-head">
          <h2 id="home-press" className="chinni-kicker">
            {press.title || words.press}
          </h2>
          {many && <Arrows onPrev={() => go(-1)} onNext={() => go(1)} />}
        </div>
        <div className="chinni-press-body">
          <div className="chinni-press-quotes" aria-live="polite">
            {items.map((i, n) => {
              const href = hrefOf(i.link);
              return (
                <figure key={n} data-on={n === at || undefined}>
                  <blockquote>“{i.quote}”</blockquote>
                  <figcaption className="sr-only">{i.name}</figcaption>
                  {href && (
                    <Out href={href} label={`${words.source}: ${i.name}`} className={`chinni-press-source ${focus}`}>
                      {words.source}
                    </Out>
                  )}
                </figure>
              );
            })}
          </div>
          <ul className="chinni-press-marks">
            {items.map((i, n) => (
              <li key={n} data-on={n === at || undefined}>
                <button type="button" aria-label={i.name} aria-pressed={n === at} onClick={() => setAt(n)} className={focus}>
                  {i.logo ? <img src={i.logo} alt="" loading="lazy" decoding="async" /> : i.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {press.sample && <small className="chinni-sample">{words.pressNote}</small>}
    </Rise>
  );
}

const ICONS: Record<string, ReactNode> = {
  fire: <path d="M26 3c1 8-4 11-8 16-1-2-2-4-2-6C10 18 7 24 7 30c0 9 7 15 17 15s17-6 17-15C41 19 33 13 26 3Zm-2 37c-4 0-7-3-7-7 0-4 4-6 6-11 4 4 8 7 8 11 0 4-3 7-7 7Z" />,
  tools: <path d="M11 4h3v12h2V4h3v12h2V4h3v15c0 4-2 6-4.500 7v18h-5V26C13 25 11 23 11 19V4Zm22 0c4 0 7 5 7 11 0 5-2 9-4.500 10.500V44h-5V25.500C28 24 26 20 26 15c0-6 3-11 7-11Z" />,
  pot: <path d="M21 8h6v4h12v4H9v-4h12V8ZM4 21h40v5h-4v12c0 3-2 5-5 5H13c-3 0-5-2-5-5V26H4v-5Z" />,
  water: <path d="M24 3c8 10 14 18 14 26a14 14 0 0 1-28 0C10 21 16 13 24 3Zm-8 26c0 5 3 8 8 8v-3c-3 0-5-2-5-5h-3Z" />,
  leaf: <path d="M42 5C20 5 8 14 8 28c0 3 1 6 2 8l-5 6 3 3 6-6c2 1 5 2 8 2 14 0 20-14 20-36ZM15 34c4-8 10-14 18-18-6 5-11 11-14 19-1 0-3 0-4-1Z" />,
  shield: <path d="M24 3 41 9v13c0 11-7 19-17 23C14 41 7 33 7 22V9l17-6Zm-3 29 13-14-3-3-10 11-5-5-3 3 8 8Z" />,
};

/** The rules of care on a white panel over a wide picture. */
export function ChinniCare({ info }: { info: StoreInfo | null }) {
  const words = useWords();
  const care = sectionOf<Care>(info, "care");
  const items = (care?.items ?? []).filter((i) => i.title).slice(0, 3);
  if (!care || items.length === 0) return null;
  return (
    <Rise as="section" aria-labelledby="home-care" className="chinni-block chinni-wide chinni-care-host">
      <div className="chinni-care" data-plain={!care.picture || undefined}>
        {care.picture && <img src={care.picture} alt="" loading="lazy" decoding="async" />}
        <div className="chinni-care-panel">
          <h2 id="home-care" className="chinni-h3">
            {care.title || words.care}
          </h2>
          <ul style={{ "--n": items.length } as React.CSSProperties}>
            {items.map((i, n) => (
              <li key={n}>
                <svg viewBox="0 0 48 48" fill="currentColor" fillRule="evenodd" aria-hidden>
                  {ICONS[i.icon ?? "fire"] ?? ICONS.fire}
                </svg>
                <h3>{i.title}</h3>
                {i.text && <p>{i.text}</p>}
              </li>
            ))}
          </ul>
        </div>
      </div>
      {care.sample && <small className="chinni-sample">{words.note}</small>}
    </Rise>
  );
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

/** The product in the photo: its picture, and under a mouse its name and price. Nothing once it is gone. */
function Good({ id, on }: { id: string; on: boolean }) {
  const { t } = useTranslations();
  const { parts } = usePrice();
  const [good, setGood] = useState<StoreProduct | null>(null);
  useEffect(() => {
    if (!on) return;
    let live = true;
    void productDetail(id).then((p) => live && setGood(p));
    return () => {
      live = false;
    };
  }, [id, on]);
  if (good?.id !== id || !good.image) return null;
  const price = Number(good.priceOut);
  const was = Number(good.oldPrice);
  const { amount, suffix } = parts(price, (good.quantityType ?? null) as Parameters<typeof parts>[1]);
  return (
    <Link href={`/products/${good.id}`} className={`chinni-tale-good ${focus}`}>
      <img src={good.image} alt="" loading="lazy" decoding="async" />
      <span>
        <b>{good.name}</b>
        <span data-sale={(price > 0 && was > price) || undefined}>
          {price > 0 && was > price && <s>{formatAmount(was)}</s>} {price > 0 ? `${amount} ${suffix}` : t("product.priceOnRequest")}
        </span>
      </span>
    </Link>
  );
}

function Stars({ count }: { count: number }) {
  const words = useWords();
  const n = Math.round(count);
  if (!(n >= 1 && n <= 5)) return null;
  return (
    <p role="img" aria-label={words.stars.replace("{n}", String(n))} className="chinni-stars">
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} viewBox="2 2 20 19" data-on={i <= n || undefined} aria-hidden>
          <path d="m12 2.600 2.900 5.900 6.500.95-4.700 4.600 1.100 6.450L12 17.450 6.200 20.500l1.100-6.450-4.700-4.600 6.500-.95Z" />
        </svg>
      ))}
    </p>
  );
}

/** Customers' words: a photo with the words under it, or a tall picture or clip with the name on it. */
export function ChinniReviews({ info }: { info: StoreInfo | null }) {
  const words = useWords();
  const [box, near] = useNear<HTMLElement>();
  const { ref, onScroll, by, fits, atStart, atEnd, pos } = useRow();
  const reviews = sectionOf<Reviews>(info, "reviews");
  // A name alone is not a review.
  const items = (reviews?.items ?? []).filter((r) => r.name && (r.text || r.picture || r.video));
  if (!reviews || items.length === 0) return null;
  const href = hrefOf(reviews.link);
  return (
    <section ref={box} aria-labelledby="home-reviews" className="chinni-block chinni-wide chinni-tale">
      <div className="chinni-tale-head">
        {reviews.label && <p className="chinni-kicker">{reviews.label}</p>}
        <h2 id="home-reviews" className="chinni-h2">
          {reviews.title || words.reviews}
        </h2>
        {reviews.text && <p className="chinni-tale-text">{reviews.text}</p>}
        {reviews.button && href && <Go href={href}>{reviews.button}</Go>}
        {reviews.sample && <small className="chinni-sample">{words.reviewsNote}</small>}
      </div>
      <div className="chinni-tale-side">
        <ul ref={ref} onScroll={onScroll} tabIndex={0} aria-labelledby="home-reviews" className={`no-scrollbar ${focus}`}>
          {items.map((r, i) => {
            const cover = Boolean(r.video || (r.layout === "cover" && r.picture));
            const who = (
              <p className="chinni-tale-who">
                <b>{r.name}</b>
                {r.note && <span>{r.note}</span>}
              </p>
            );
            return (
              <li key={i}>
                <article data-cover={cover || undefined}>
                  {(r.picture || r.video) && (
                    <div className="chinni-tale-photo">
                      {r.picture && <img src={r.picture} alt="" loading="lazy" decoding="async" />}
                      {r.video && <ShopVideo src={r.video} toggleClassName="right-2 top-2" />}
                      {cover && who}
                      {r.product && <Good id={r.product} on={near} />}
                    </div>
                  )}
                  {r.stars ? <Stars count={r.stars} /> : null}
                  {r.text && <blockquote>“{r.text}”</blockquote>}
                  {!cover && who}
                </article>
              </li>
            );
          })}
        </ul>
        {!fits && (
          <div className="chinni-tale-foot">
            <RowLine pos={pos} fits={fits} />
            <Arrows onPrev={() => by(-1)} onNext={() => by(1)} atStart={atStart} atEnd={atEnd} />
          </div>
        )}
      </div>
    </section>
  );
}

const MOST_POSTS = 5;

/** Five squares at the foot of the page. The account is the shop's own from its contacts. */
export function ChinniGallery({ info }: { info: StoreInfo | null }) {
  const words = useWords();
  const gallery = sectionOf<Gallery>(info, "gallery");
  const posts = (gallery?.items ?? []).filter((p) => p.picture).slice(0, MOST_POSTS);
  if (!gallery || posts.length === 0) return null;
  const account = storeContacts(info).find((c) => c.key === "instagram")?.href ?? null;
  const name = info?.contacts?.instagram?.trim().replace(/^@/, "");
  return (
    <section aria-labelledby="foot-gram" className="chinni-gram">
      <div>
        <h2 id="foot-gram">{gallery.title || words.gallery}</h2>
        {account && (
          <a href={account} target="_blank" rel="noopener noreferrer" className={focus}>
            <span className="chinni-under">{name && /^[\w.]+$/.test(name) ? `@${name}` : "Instagram"}</span>
          </a>
        )}
        {gallery.sample && <small className="chinni-sample">{words.note}</small>}
      </div>
      <ul className="no-scrollbar">
        {posts.map((p, i) => {
          const href = hrefOf(p.link);
          const photo = <img src={p.picture} alt="" loading="lazy" decoding="async" />;
          return (
            <li key={i}>
              {href ? (
                <Out href={href} label={`${words.post} ${i + 1}`} className={focus}>
                  {photo}
                  <InstagramIcon className="h-6 w-6" />
                </Out>
              ) : (
                photo
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

type State = "idle" | "bad" | "sending" | "done" | "failed" | "sample";
const never = () => () => {};

/**
 * The newsletter. "Done" is said only after the shop's server has taken the
 * address. KPOS has nowhere to keep addresses yet, so a live shop gets the
 * form only once its API says it does (`canSubscribe: true` in /store/info,
 * with POST /store/subscribe); the owner's preview sends nothing and says so.
 */
export function ChinniLetter({ info }: { info: StoreInfo | null }) {
  const words = useWords();
  // Pressed before the page has come alive, the form would reload it: the button waits.
  const ready = useSyncExternalStore(never, () => true, () => false);
  const [email, setEmail] = useState("");
  const [state, setState] = useState<State>("idle");
  const letter = sectionOf<Newsletter>(info, "newsletter");
  const takes = (info as { canSubscribe?: boolean } | null)?.canSubscribe === true;
  if (!letter || !(info?.samples || takes)) return null;
  const sample = letter.sample || !takes;
  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (state === "sending") return;
    const address = email.trim();
    if (!isEmail(address)) return setState("bad");
    if (sample) return setState("sample");
    setState("sending");
    try {
      await subscribe(address, getStoreSlugClient());
      setState("done");
    } catch {
      setState("failed");
    }
  };
  return (
    <Rise as="section" aria-labelledby="home-letter" className="chinni-block chinni-wide chinni-letter">
      <h2 id="home-letter" className="chinni-h3">
        {letter.title || words.letter}
      </h2>
      {state !== "done" && (
        <form noValidate onSubmit={send}>
          <input
            type="email"
            autoComplete="email"
            autoCapitalize="off"
            spellCheck={false}
            maxLength={254}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (state !== "sending") setState("idle");
            }}
            readOnly={state === "sending"}
            placeholder={words.email}
            aria-label={words.email}
            aria-invalid={state === "bad" || undefined}
            aria-describedby="chinni-letter-said"
          />
          <button type="submit" disabled={!ready} aria-disabled={state === "sending" || undefined} aria-label={words.send} className={focus}>
            <ArrowRightIcon className="h-5 w-5" />
          </button>
        </form>
      )}
      <p id="chinni-letter-said" role="status" className="chinni-letter-said">
        {state === "idle" || state === "sending" ? "" : words[state]}
      </p>
      {letter.text && <p>{letter.text}</p>}
      {sample && <small className="chinni-sample">{words.note}</small>}
    </Rise>
  );
}

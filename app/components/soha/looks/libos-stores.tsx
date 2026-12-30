"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import { formatPhone } from "@/lib/format";
import type { LibosReview, LibosStore } from "@/lib/theme-samples/libos-stores";
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from "../../icons/ShopIcons";
import { useReveal } from "../motion";
import { focus } from "../parts";
import { Row } from "./libos-blocks";

// The shop's stores and its customers' words, after Blum's "Visit our stores"
// and "Get To Know Our Customers": four cards, each opening a panel from the
// right with the hours and the way there; then a row of customers that moves
// beside its title. Each stands on the shop's own section ("stores", "reviews"),
// or in the owner's preview on the sample's, under a note. libos.tsx loads this
// file only when there is one of them.

const WORDS = {
  uz: {
    stores: "Doʻkonlarimizga keling",
    details: "Batafsil",
    hours: "Ish vaqti",
    map: "Yoʻlni koʻrsatish",
    close: "Yopish",
    reviews: "Mijozlarimiz bilan tanishing",
    prev: "Oldingi",
    next: "Keyingi",
    storesNote: "Namuna: bu doʻkonlar haqiqiy emas, xaridorga koʻrinmaydi",
    mapNote: "Namuna: haqiqiy filialda bu tugma xaritani ochadi",
    reviewsNote: "Namuna: bular haqiqiy mijozlar fikri emas, xaridorga koʻrinmaydi",
  },
  ru: {
    stores: "Приходите в наши магазины",
    details: "Подробнее",
    hours: "Часы работы",
    map: "Как добраться",
    close: "Закрыть",
    reviews: "Познакомьтесь с нашими покупателями",
    prev: "Назад",
    next: "Вперёд",
    storesNote: "Образец: это не настоящие магазины, покупатели их не видят",
    mapNote: "Образец: у настоящего филиала эта кнопка открывает карту",
    reviewsNote: "Образец: это не отзывы настоящих покупателей, покупатели их не видят",
  },
  en: {
    stores: "Visit our stores",
    details: "View details",
    hours: "Store hours",
    map: "Get directions",
    close: "Close",
    reviews: "Get to know our customers",
    prev: "Previous",
    next: "Next",
    storesNote: "Sample: these are not real stores, shoppers do not see them",
    mapNote: "Sample: for a real branch this button opens the map",
    reviewsNote: "Sample: these are not real customer reviews, shoppers do not see them",
  },
};
type Words = (typeof WORDS)["uz"];

/** "Dushanba: 09:00 – 20:00" is a day and its hours; a line of another kind stays whole. */
const dayOf = (line: string): [string, string] => {
  const m = /^([^:\d]{2,40}):\s*(.+)$/.exec(line);
  return m ? [m[1].trim(), m[2].trim()] : ["", line];
};

/** The map's address, when it is one a browser may open. */
const mapOf = (store: LibosStore) => (store.map?.type === "url" && /^https?:\/\//i.test(store.map.value) ? store.map.value : null);

function Arrow() {
  return (
    <svg viewBox="0 0 20 14" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden className="h-3.5 w-5">
      <path d="M0 7h18M12.500 1.500 18 7l-5.500 5.500" />
    </svg>
  );
}

function Panel({ store, sample, open, onClose, words }: { store: LibosStore | null; sample?: boolean; open: boolean; onClose: () => void; words: Words }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  const lines = (store?.hours ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  const map = store && mapOf(store);
  return (
    <dialog
      ref={ref}
      className="libos-store"
      aria-labelledby="libos-store-name"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {store && (
        <div>
          <header>
            <h2 id="libos-store-name">{store.name}</h2>
            <button type="button" onClick={onClose} aria-label={words.close} className={focus}>
              <CloseIcon className="h-5 w-5" strokeWidth={1.5} />
            </button>
          </header>
          <div>
            {store.photo && <img src={store.photo} alt="" />}
            <p>{store.address}</p>
            {store.phone && <p className="tabular-nums">{formatPhone(store.phone)}</p>}
            {lines.length > 0 && (
              <>
                <h3>{words.hours}</h3>
                <dl>
                  {lines.map((line) => {
                    const [day, time] = dayOf(line);
                    return (
                      <div key={line}>
                        {day && <dt>{day}</dt>}
                        <dd className="tabular-nums">{time}</dd>
                      </div>
                    );
                  })}
                </dl>
              </>
            )}
          </div>
          {(map || sample) && (
            <footer>
              {map ? (
                <a href={map} target="_blank" rel="noopener noreferrer" className={`libos-btn ${focus}`} data-kind="black">
                  <span>
                    {words.map}
                    <Arrow />
                  </span>
                </a>
              ) : (
                <>
                  <button type="button" disabled className="libos-btn" data-kind="black">
                    <span>
                      {words.map}
                      <Arrow />
                    </span>
                  </button>
                  <small>{words.mapNote}</small>
                </>
              )}
            </footer>
          )}
        </div>
      )}
    </dialog>
  );
}

export type StoresSection = { title?: string; items?: LibosStore[] };

export function Stores({ section }: { section: StoresSection & { sample?: boolean } }) {
  const words = WORDS[useTranslations().locale];
  const box = useReveal<HTMLElement>();
  // The store stays while its panel slides away.
  const [store, setStore] = useState<LibosStore | null>(null);
  const [open, setOpen] = useState(false);
  const list = (section.items ?? []).filter((s) => s.name && s.address).slice(0, 4);
  if (list.length === 0) return null;
  return (
    <section ref={box} aria-labelledby="home-stores" className="libos-stores libos-full">
      <h2 id="home-stores" className="libos-h2">
        {section.title || words.stores}
      </h2>
      <ul data-n={list.length}>
        {list.map((s, i) => (
          <li key={i}>
            {s.photo && <img src={s.photo} alt="" loading="lazy" decoding="async" />}
            <h3>{s.name}</h3>
            <p>{s.address}</p>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={`${words.details}: ${s.name}`}
              onClick={() => {
                setStore(s);
                setOpen(true);
              }}
              className={focus}
            >
              {words.details}
            </button>
          </li>
        ))}
      </ul>
      {section.sample && <small>{words.storesNote}</small>}
      <Panel store={store} sample={section.sample} open={open} onClose={() => setOpen(false)} words={words} />
    </section>
  );
}

function Quote() {
  return (
    <svg viewBox="0 0 48 48" fill="currentColor" aria-hidden>
      {[6, 26].map((x) => (
        <path key={x} d={`M${x + 8} 12a8 8 0 1 0 1.600 15.840c-.7 2.700-2.300 5.200-4.600 7.160h3.800c4.600-3.900 7.200-9 7.200-15a8 8 0 0 0-8-8Z`} />
      ))}
    </svg>
  );
}

export type ReviewsSection = { title?: string; items?: LibosReview[] };

/** One customer: the photo in Blum's drop, or the first letter of the name in its place. */
function Customer({ review: r }: { review: LibosReview }) {
  return (
    <>
      <div data-bare={!r.photo || undefined}>
        {r.photo ? <img src={r.photo} alt="" loading="lazy" decoding="async" /> : <span aria-hidden>{[...r.name][0]}</span>}
        <Quote />
      </div>
      <h3>{r.name}</h3>
      {r.place && <small>{r.place}</small>}
      <p>{r.text}</p>
    </>
  );
}

const customersOf = (section: ReviewsSection) => (section.items ?? []).filter((r) => r.name && r.text).slice(0, 12);

export function Reviews({ section }: { section: ReviewsSection & { sample?: boolean } }) {
  const words = WORDS[useTranslations().locale];
  const box = useReveal<HTMLElement>();
  const row = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const read = () => {
    const el = row.current;
    if (!el) return;
    const start = el.scrollLeft < 8;
    const end = el.scrollLeft + el.clientWidth > el.scrollWidth - 8;
    setEdge((was) => (was.start === start && was.end === end ? was : { start, end }));
  };
  const go = (way: 1 | -1) => {
    const el = row.current;
    const card = el?.firstElementChild;
    if (!el || !card) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: way * card.getBoundingClientRect().width, behavior: calm ? "auto" : "smooth" });
  };
  const list = customersOf(section);
  if (list.length === 0) return null;
  return (
    <section ref={box} aria-labelledby="home-reviews" className="libos-reviews libos-full">
      <h2 id="home-reviews" className="libos-h2">
        {section.title || words.reviews}
      </h2>
      <div>
        <ul ref={row} onScroll={read} tabIndex={0} aria-labelledby="home-reviews" className={`no-scrollbar ${focus}`}>
          {list.map((r, i) => (
            <li key={i}>
              <Customer review={r} />
            </li>
          ))}
        </ul>
        <button type="button" data-side="prev" disabled={edge.start} onClick={() => go(-1)} aria-label={words.prev} className={focus}>
          <ChevronLeftIcon className="h-5 w-5" strokeWidth={1.8} />
        </button>
        <button type="button" data-side="next" disabled={edge.end} onClick={() => go(1)} aria-label={words.next} className={focus}>
          <ChevronRightIcon className="h-5 w-5" strokeWidth={1.8} />
        </button>
      </div>
      {section.sample && <small>{words.reviewsNote}</small>}
    </section>
  );
}

/** The same customers under a product, after Blum's product page: four in the middle, the rest a swipe away. */
export function Customers({ section }: { section: ReviewsSection & { sample?: boolean } }) {
  const words = WORDS[useTranslations().locale];
  const box = useReveal<HTMLElement>();
  const list = customersOf(section);
  if (list.length === 0) return null;
  return (
    <section ref={box} aria-labelledby="product-reviews" className="libos-customers libos-full">
      <h2 id="product-reviews" className="libos-h2">
        {section.title || words.reviews}
      </h2>
      <Row label={section.title || words.reviews}>
        {list.map((r, i) => (
          <Customer key={i} review={r} />
        ))}
      </Row>
      {section.sample && <small>{words.reviewsNote}</small>}
    </section>
  );
}

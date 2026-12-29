"use client";

import Link from "@/app/components/ShopLink";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import { summarizeCart, useCart } from "@/lib/cart-store";
import { onPageScroll, pageScrollY } from "@/lib/page-scroll";
import type { StoreCategory, StoreInfo } from "@/lib/store-api";
import { useStoreInfo } from "@/lib/use-store-info";
import { STORE_HERO_ID } from "../../MobileHeader";
import { SearchInput } from "../../SearchInput";
import { ShopMark } from "../../ShopMark";
import { useDeliveryLine } from "../../shop-facts";
import { BagIcon, CloseIcon, ReceiptIcon, SearchIcon } from "../../icons/ShopIcons";
import { DEALS_HREF, categoryHref, focus } from "../parts";
import { LANGUAGE_NAMES, LANGUAGE_ORDER, useCategories, useHasDeals } from "./javon-chrome";
import { useQuick } from "./qator-ask";
import { QatorSheet } from "./qator-sheet";

// Qator's bar on every page, in place of the storefront's header and tab bar:
// two centred rows, the shop's mark between two groups of buttons and its
// categories under it. On the home page it lies on the opening wall, in ink;
// it turns white under the pointer, with a menu open and once the page moves,
// where it shrinks to one low row. A category that finds no room in the row
// waits under "Yana", which opens a white field across the screen. On a phone:
// the menu and the search, the mark, the bag. The footer is Javon's, repainted.

const QatorQuick = dynamic(() => import("./qator-quick").then((m) => m.QatorQuick), { ssr: false });

const HAIR = 1.1; // the stroke of every icon in this theme

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={HAIR} strokeLinecap="round" aria-hidden className="h-6 w-6">
      <path d="M4 7.5h16M4 12h16M4 16.5h16" />
    </svg>
  );
}

/** About how wide the name is in these capitals, in ems: a little over, never under. */
export function capsWidth(name: string): number {
  let ems = 0;
  for (const c of name.toUpperCase()) ems += /[\s.,'’ʻʼ·|!:IJІ]/.test(c) ? 0.36 : /[MWШЩЖЮФЫ@&]/.test(c) ? 0.98 : 0.74;
  return Math.max(1, ems);
}

// ── The strip above the bar: the delivery terms, put away for the visit ─────

const STRIP_KEY = "kpos-qator-strip";
let stripShut: boolean | null = null;
const stripListeners = new Set<() => void>();
function readStrip(): boolean {
  if (stripShut === null) {
    try {
      stripShut = window.sessionStorage.getItem(STRIP_KEY) === "1";
    } catch {
      stripShut = false; // storage is blocked: the strip only comes back sooner
    }
  }
  return stripShut;
}
function shutStrip() {
  stripShut = true;
  try {
    window.sessionStorage.setItem(STRIP_KEY, "1");
  } catch {
    // as above
  }
  stripListeners.forEach((f) => f());
}
function useStripShut(): boolean {
  return useSyncExternalStore(
    (f) => {
      stripListeners.add(f);
      return () => stripListeners.delete(f);
    },
    readStrip,
    () => false
  );
}

/**
 * How many of a row's first links fit in it, measured as drawn. Every link
 * stays in the row; those past the count are taken out of the flow and hidden,
 * so they can still be measured when the window, the letters or the language
 * change. `keep` are the links after them, which always stay.
 */
function useFit(count: number, keep: number) {
  const row = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(0);
  useEffect(() => {
    const el = row.current;
    if (!el || count === 0) return;
    const look = () => {
      const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
      const widths = [...el.children].map((c) => (c as HTMLElement).offsetWidth);
      const links = widths.slice(0, count);
      const kept = widths.slice(count, count + keep).reduce((n, w) => n + w + gap, 0);
      const more = (widths[count + keep] ?? 0) + gap;
      const room = el.clientWidth;
      const all = links.reduce((n, w) => n + w + gap, -gap) + kept;
      if (all <= room) return setFit(count);
      let used = kept + more - gap;
      let n = 0;
      while (n < count && used + links[n] + gap <= room) used += links[n++] + gap;
      setFit(n);
    };
    const seen = new ResizeObserver(look);
    seen.observe(el);
    for (const c of el.children) seen.observe(c);
    return () => seen.disconnect();
  }, [count, keep]);
  return { row, fit: Math.min(fit, count) };
}

/** Up to five columns of the categories that are not in the row. */
function columnsOf<T>(list: T[]): T[][] {
  const tall = Math.max(5, Math.ceil(list.length / 5));
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += tall) out.push(list.slice(i, i + tall));
  return out;
}

export function QatorBar({ store, home = false }: { store?: StoreInfo | null; home?: boolean }) {
  const { t, locale, setLocale } = useTranslations();
  const info = useStoreInfo(store);
  const path = usePathname();
  const categories = useCategories();
  const deals = useHasDeals(true);
  const units = summarizeCart(useCart()).units;
  const terms = useDeliveryLine(info);
  const shut = useStripShut();
  const strip = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLElement>(null);
  const [sheet, setSheet] = useState<"menu" | "search" | null>(null);
  const [langs, setLangs] = useState(false);
  const [lit, setLit] = useState(false); // the pointer is on the categories
  const [more, setMore] = useState(false);
  const [moved, setMoved] = useState(false); // the page has moved
  const [over, setOver] = useState(home); // still on the opening wall
  const quick = useQuick() !== null;

  useEffect(() => {
    const look = () => {
      setMoved(pageScrollY() > (strip.current?.offsetHeight ?? 0));
      const wall = home ? document.getElementById(STORE_HERO_ID) : null;
      setOver(wall !== null && wall.getBoundingClientRect().bottom > (bar.current?.offsetHeight ?? 72));
    };
    look();
    const stop = onPageScroll(look);
    window.addEventListener("resize", look);
    return () => {
      stop();
      window.removeEventListener("resize", look);
    };
  }, [home]);

  const leave = useCallback(() => {
    setLit(false);
    setMore(false);
  }, []);
  useEffect(() => {
    if (!langs && !more) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent) {
        if (e.key !== "Escape") return;
        setLangs(false);
        leave();
        return;
      }
      const at = e.target as Element;
      if (!at.closest(".qator-lang")) setLangs(false);
      if (!at.closest(".qator-nav, .qator-drop")) leave();
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", close);
    };
  }, [langs, more, leave]);

  const { row, fit } = useFit(categories.length, deals ? 1 : 0);
  const rest = categories.slice(fit);
  const name = info?.name ?? null;
  const mark = <ShopMark info={info} logoClassName="qator-logo" className="qator-name" />;
  const close = () => setSheet(null);
  const count = units > 99 ? "99+" : String(units);
  const cartLabel = `${t("nav.cart")}${units ? `: ${t("cartBar.items").replace("{count}", String(units))}` : ""}`;

  const tabs = (go?: () => void) => (
    <>
      <Link href="/" onClick={go} aria-current={path === "/" ? "page" : undefined} className={`qator-tab ${focus}`}>
        {t("nav.home")}
      </Link>
      <Link href="/catalog" onClick={go} aria-current={path.startsWith("/catalog") ? "page" : undefined} className={`qator-tab ${focus}`}>
        {t("nav.catalog")}
      </Link>
    </>
  );
  const link = (c: StoreCategory, i: number) => {
    const out = i >= fit;
    return (
      <Link key={c.id} href={categoryHref(c.id)} data-out={out || undefined} tabIndex={out ? -1 : undefined} aria-hidden={out || undefined} onPointerEnter={() => setMore(false)} className={`qator-line ${focus}`}>
        {c.name}
      </Link>
    );
  };

  return (
    <>
      {terms && !shut && (
        <div ref={strip} className="qator-strip">
          <p>{terms}</p>
          <button type="button" onClick={shutStrip} aria-label={t("common.close")} className={`qator-icon ${focus}`}>
            <CloseIcon className="h-6 w-6" strokeWidth={HAIR} />
          </button>
        </div>
      )}
      <header
        ref={bar}
        className="qator-bar top-cap"
        data-home={home || undefined}
        data-over={(home && over) || undefined}
        data-moved={moved || undefined}
        data-lit={lit || langs || sheet !== null || undefined}
        data-bare={(categories.length === 0 && !deals) || undefined}
        onPointerLeave={(e) => e.pointerType === "mouse" && leave()}
      >
        <div className="qator-top">
          <div className="qator-side">
            <button type="button" onClick={() => setSheet("menu")} aria-label={t("nav.menu")} className={`qator-icon ${focus}`}>
              <MenuIcon />
            </button>
            <button type="button" onClick={() => setSheet("search")} aria-label={t("header.searchAria")} className={`qator-icon qator-phone ${focus}`}>
              <SearchIcon className="h-6 w-6" strokeWidth={HAIR} />
            </button>
            <nav aria-label={t("nav.mainNav")} className="qator-tabs qator-wide">
              {tabs()}
            </nav>
          </div>
          {home ? (
            <h1 id="store-title" className="qator-mark" style={name ? ({ "--ems": capsWidth(name).toFixed(2) } as CSSProperties) : undefined}>
              {name && mark}
            </h1>
          ) : (
            <Link href="/" className={`qator-mark ${focus}`} style={name ? ({ "--ems": capsWidth(name).toFixed(2) } as CSSProperties) : undefined}>
              {name && mark}
            </Link>
          )}
          <div className="qator-side qator-side--end">
            <button type="button" onClick={() => setSheet("search")} aria-label={t("header.searchAria")} className={`qator-icon qator-wide ${focus}`}>
              <SearchIcon className="h-6 w-6" strokeWidth={HAIR} />
            </button>
            <div className="qator-lang qator-wide">
              <button type="button" onClick={() => setLangs((v) => !v)} aria-expanded={langs} aria-label={t("common.selectLanguage")} className={focus}>
                {locale.toUpperCase()}
              </button>
              {langs && (
                <div className="qator-pop">
                  {LANGUAGE_ORDER.map((l) => (
                    <button
                      key={l}
                      type="button"
                      aria-pressed={l === locale}
                      onClick={() => {
                        setLocale(l);
                        setLangs(false);
                      }}
                    >
                      {LANGUAGE_NAMES[l]}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <Link href="/orders" aria-label={t("nav.orders")} className={`qator-icon qator-wide ${focus}`}>
              <ReceiptIcon className="h-6 w-6" strokeWidth={HAIR} />
            </Link>
            <Link href="/cart" aria-label={cartLabel} className={`qator-icon ${focus}`}>
              <BagIcon className="h-6 w-6" strokeWidth={HAIR} />
              {units > 0 && <b aria-hidden>{count}</b>}
            </Link>
          </div>
        </div>
        {(categories.length > 0 || deals) && (
          <nav aria-label={t("home.categoriesAria")} className="qator-nav qator-wide">
            <div ref={row} onPointerEnter={(e) => e.pointerType === "mouse" && setLit(true)}>
              {categories.map(link)}
              {deals && (
                <Link href={DEALS_HREF} onPointerEnter={() => setMore(false)} className={`qator-line ${focus}`}>
                  {t("home.deals")}
                </Link>
              )}
              <button
                type="button"
                data-out={rest.length === 0 || undefined}
                tabIndex={rest.length === 0 ? -1 : undefined}
                aria-hidden={rest.length === 0 || undefined}
                aria-expanded={more}
                onPointerEnter={(e) => e.pointerType === "mouse" && setMore(true)}
                onClick={(e) => {
                  // A mouse has opened it already; a finger and the keyboard do it here.
                  if (e.detail === 0 || !window.matchMedia("(hover: hover)").matches) {
                    setLit(!more);
                    setMore(!more);
                  }
                }}
                className={`qator-line ${focus}`}
              >
                {t("nav.more")}
              </button>
            </div>
          </nav>
        )}
        {more && rest.length > 0 && (
          <div className="qator-drop qator-wide">
            <div>
              {columnsOf(rest).map((list) => (
                <ul key={list[0].id}>
                  {list.map((c) => (
                    <li key={c.id}>
                      <Link href={categoryHref(c.id)} onClick={leave} className={`qator-line ${focus}`}>
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        )}
      </header>

      <QatorSheet from="left" open={sheet === "menu"} onClose={close} label={t("nav.menu")} head={<div className="qator-tabs">{tabs(close)}</div>}>
        <ul className="qator-menu">
          {categories.map((c) => (
            <li key={c.id}>
              <Link href={categoryHref(c.id)} onClick={close} className={`qator-line ${focus}`}>
                {c.name}
              </Link>
            </li>
          ))}
          {deals && (
            <li>
              <Link href={DEALS_HREF} onClick={close} className={`qator-line ${focus}`}>
                {t("home.deals")}
              </Link>
            </li>
          )}
        </ul>
        <ul className="qator-menu qator-menu--own">
          <li>
            <Link href="/orders" onClick={close} className={`qator-line ${focus}`}>
              {t("nav.orders")}
            </Link>
          </li>
          <li>
            <Link href="/cart" onClick={close} className={`qator-line ${focus}`}>
              {t("nav.cart")}
            </Link>
          </li>
        </ul>
        <div role="group" aria-label={t("common.selectLanguage")} className="qator-tabs qator-menu-langs">
          {LANGUAGE_ORDER.map((l) => (
            <button key={l} type="button" aria-pressed={l === locale} onClick={() => setLocale(l)} className={`qator-tab ${focus}`}>
              {LANGUAGE_NAMES[l]}
            </button>
          ))}
        </div>
      </QatorSheet>

      <QatorSheet from="top" open={sheet === "search"} onClose={close} label={t("nav.search")}>
        {sheet === "search" && (
          <div className="qator-find" onSubmit={close}>
            <SearchInput autoFocus />
          </div>
        )}
      </QatorSheet>

      {quick && <QatorQuick />}
    </>
  );
}

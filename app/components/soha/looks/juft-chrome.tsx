"use client";
/* eslint-disable @next/next/no-img-element -- shop photos come from whatever host the shop's storage uses */

import Link from "@/app/components/ShopLink";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import { summarizeCart, useCart } from "@/lib/cart-store";
import { formatPhone } from "@/lib/format";
import { onPageScroll, pageScrollY } from "@/lib/page-scroll";
import { platformCreditUrl } from "@/lib/platform-credit";
import { getStoreProducts, type StoreCategory, type StoreInfo } from "@/lib/store-api";
import { sellerChatHref, storeContacts } from "@/lib/store-contacts";
import { getStoreSlugClient } from "@/lib/store-slug";
import { useStoreInfo } from "@/lib/use-store-info";
import { CreditWords } from "../../PlatformCredit";
import { SearchInput } from "../../SearchInput";
import { ShopMark } from "../../ShopMark";
import { useFulfilmentLines } from "../../shop-facts";
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from "../../icons/ShopIcons";
import { DEALS_HREF, categoryHref, focus } from "../parts";
import { LANGUAGE_NAMES, LANGUAGE_ORDER, useCategories, useHasDeals } from "./javon-chrome";
import { useQuick } from "./qator-ask";
import { capsWidth } from "./qator-chrome";
import { QatorSheet } from "./qator-sheet";

// Juft's frame on every page, in place of the storefront's header, tab bar and
// footer. One bar of words around the shop's mark: on the home page it lies on
// the opening pair in the colour that is read there; it leaves while the page
// goes down and comes back on a white blur when it goes up. "Katalog" unrolls a
// sheet from it: the categories in two columns and two of their photos. On a
// phone the menu is a panel whose catalogue slides in from the right.

const QatorQuick = dynamic(() => import("./qator-quick").then((m) => m.QatorQuick), { ssr: false });

/** Toteme's marks are 16 px and one pixel thin. */
function Mark({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" aria-hidden>
      <path d={d} />
    </svg>
  );
}
const MENU = "M1 5h14M1 11h14";
const SEARCH = "M13.5 7.5a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM11.8 11.8l3.3 3.3";
const BAG = "M1.5 5.5h13l1 9H.5zM5 7V3.8C5 2.3 6.3 1.5 8 1.5s3 .8 3 2.3V7";

// ── The two photos of the catalogue sheet ──────────────────────────────────

type Face = { id: string; image: string };
let facesJob: Promise<Face[]> | null = null;

/** The first two categories that have a photo: their own, else their newest product's. Fetched when the sheet first opens. */
function useFaces(categories: StoreCategory[], asked: boolean): Face[] {
  const [faces, setFaces] = useState<Face[]>([]);
  useEffect(() => {
    if (!asked || categories.length === 0) return;
    let live = true;
    const slug = getStoreSlugClient();
    facesJob ??= Promise.all(
      categories.slice(0, 4).map(async (c) => {
        const image = c.image ?? (await getStoreProducts({ category: c.id, limit: 1, slug }).catch(() => null))?.products[0]?.image;
        return image ? [{ id: c.id, image }] : [];
      })
    ).then((found) => found.flat().slice(0, 2));
    void facesJob.then((v) => live && setFaces(v));
    return () => {
      live = false;
    };
  }, [categories, asked]);
  return faces;
}

export function JuftBar({ store, home = false }: { store?: StoreInfo | null; home?: boolean }) {
  const { t, locale, setLocale } = useTranslations();
  const info = useStoreInfo(store);
  const path = usePathname();
  const categories = useCategories();
  const deals = useHasDeals(true);
  const units = summarizeCart(useCart()).units;
  const quick = useQuick() !== null;
  const bar = useRef<HTMLElement>(null);
  /** At the page's top; gone while it goes down; back once it goes up. */
  const [place, setPlace] = useState<"top" | "away" | "back">("top");
  /** The catalogue sheet: opening, or closing. */
  const [drop, setDrop] = useState<"on" | "off" | null>(null);
  const [asked, setAsked] = useState(false);
  const [langs, setLangs] = useState(false);
  const [sheet, setSheet] = useState<"menu" | "search" | null>(null);
  const [inner, setInner] = useState(false); // a phone's catalogue, over the menu
  const leaving = useRef<ReturnType<typeof setTimeout>>(undefined);
  const faces = useFaces(categories, asked);

  useEffect(() => {
    const height = () => bar.current?.offsetHeight ?? 72;
    let last = pageScrollY();
    const look = () => {
      const y = pageScrollY();
      const by = y - last;
      const top = y <= height();
      if (!top && Math.abs(by) <= 4) return;
      last = y;
      setPlace(top ? "top" : by < 0 ? "back" : "away");
    };
    // A page opened further down (Back) starts with the bar in sight.
    const frame = requestAnimationFrame(() => pageScrollY() > height() && setPlace("back"));
    const stop = onPageScroll(look);
    return () => {
      cancelAnimationFrame(frame);
      stop();
    };
  }, []);

  const openDrop = useCallback(() => {
    clearTimeout(leaving.current);
    setAsked(true);
    setLangs(false);
    setDrop("on");
  }, []);
  const shutDrop = useCallback(() => {
    clearTimeout(leaving.current);
    setDrop((v) => (v === "on" ? "off" : v));
  }, []);
  useEffect(() => () => clearTimeout(leaving.current), []);

  useEffect(() => {
    if (!langs && drop !== "on") return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key !== "Escape" : (e.target as Element).closest(".juft-lang, .juft-drop, .juft-has")) return;
      setLangs(false);
      shutDrop();
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", close);
    };
  }, [langs, drop, shutDrop]);

  const name = info?.name ?? null;
  const mark = name && <ShopMark info={info} logoClassName="juft-logo" className="juft-name" />;
  const ems = name ? ({ "--ems": capsWidth(name).toFixed(2) } as CSSProperties) : undefined;
  const close = () => setSheet(null);
  const cartLabel = `${t("nav.cart")}${units ? `: ${t("cartBar.items").replace("{count}", String(units))}` : ""}`;
  const word = `juft-word ${focus}`;
  const half = Math.ceil((categories.length + 1) / 2);

  // Each place that lists them shuts itself on a click.
  const kinds = [
    <Link key="all" href="/catalog" className={`juft-fade ${focus}`}>
      {t("home.allProducts")}
    </Link>,
    ...categories.map((c) => (
      <Link key={c.id} href={categoryHref(c.id)} className={`juft-fade ${focus}`}>
        {c.name}
      </Link>
    )),
  ];
  const column = (list: ReactNode[], after: number) => (
    <ul>
      {list.map((link, i) => (
        <li key={i} style={{ "--i": i + after } as CSSProperties}>
          {link}
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <header
        ref={bar}
        className="juft-bar"
        data-home={home || undefined}
        data-place={place}
        data-open={drop === "on" || undefined}
        data-lit={langs || undefined}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") leaving.current = setTimeout(shutDrop, 60);
        }}
        onPointerEnter={() => clearTimeout(leaving.current)}
        onBlur={(e) => {
          if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) shutDrop();
        }}
      >
        <div aria-hidden className="juft-veil" />
        <div className="juft-barin top-cap">
          <nav aria-label={t("nav.mainNav")} className="juft-side">
            <button type="button" onClick={() => setSheet("menu")} aria-label={t("nav.menu")} className={`${word} juft-phone`}>
              <Mark d={MENU} />
            </button>
            <button type="button" onClick={() => setSheet("search")} aria-label={t("header.searchAria")} className={`${word} juft-phone`}>
              <Mark d={SEARCH} />
            </button>
            <Link
              href="/catalog"
              onClick={shutDrop}
              onPointerEnter={(e) => e.pointerType === "mouse" && categories.length > 0 && openDrop()}
              onFocus={(e) => categories.length > 0 && e.currentTarget.matches(":focus-visible") && openDrop()}
              aria-expanded={categories.length > 0 ? drop === "on" : undefined}
              aria-current={path.startsWith("/catalog") ? "page" : undefined}
              className={`${word} juft-has juft-wide`}
            >
              {t("nav.catalog")}
            </Link>
            {deals && (
              <Link href={DEALS_HREF} onPointerEnter={shutDrop} className={`${word} juft-wide`}>
                {t("home.deals")}
              </Link>
            )}
            <Link href="/orders" onPointerEnter={shutDrop} className={`${word} juft-wide`}>
              {t("nav.orders")}
            </Link>
          </nav>
          {home ? (
            <h1 id="store-title" className="juft-mark" style={ems} onPointerEnter={shutDrop}>
              {mark}
            </h1>
          ) : (
            <Link href="/" className={`juft-mark ${focus}`} style={ems} onPointerEnter={shutDrop}>
              {mark}
            </Link>
          )}
          <div className="juft-side juft-side--end" onPointerEnter={shutDrop}>
            <button type="button" onClick={() => setSheet("search")} className={`${word} juft-wide`}>
              {t("header.searchAria")}
            </button>
            <div className="juft-lang juft-wide">
              <button type="button" onClick={() => setLangs((v) => !v)} aria-expanded={langs} aria-label={`${t("common.selectLanguage")}: ${LANGUAGE_NAMES[locale]}`} className={word}>
                {LANGUAGE_NAMES[locale]}
              </button>
              {langs && (
                <div className="juft-pop">
                  {LANGUAGE_ORDER.map((l) => (
                    <button
                      key={l}
                      type="button"
                      aria-pressed={l === locale}
                      onClick={() => {
                        setLocale(l);
                        setLangs(false);
                      }}
                      className={`juft-fade ${focus}`}
                    >
                      {LANGUAGE_NAMES[l]}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <Link href="/cart" aria-label={cartLabel} className={word}>
              <span className="juft-bag">
                <Mark d={BAG} />
                {units > 0 && <b aria-hidden>{units > 99 ? "99+" : units}</b>}
              </span>
            </Link>
          </div>
        </div>
        {categories.length > 0 && (
          <div
            className="juft-drop juft-wide"
            data-state={drop ?? undefined}
            inert={drop !== "on"}
            onAnimationEnd={(e) => e.target === e.currentTarget && setDrop((v) => (v === "off" ? null : v))}
          >
            <nav aria-label={t("home.categoriesAria")} onClick={(e) => (e.target as Element).closest("a") && shutDrop()}>
              {column(kinds.slice(0, half), 0)}
              {column(kinds.slice(half), 2)}
              {faces.map((f) => (
                <Link key={f.id} href={categoryHref(f.id)} className={`juft-face ${focus}`}>
                  <img src={f.image} alt="" decoding="async" draggable={false} />
                  <span>
                    {categories.find((c) => c.id === f.id)?.name}
                    <ChevronRightIcon className="h-4 w-4" strokeWidth={1.5} />
                  </span>
                </Link>
              ))}
            </nav>
          </div>
        )}
      </header>

      <QatorSheet from="left" open={sheet === "menu"} onClose={() => (close(), setInner(false))} label={t("nav.menu")} head={<span className="juft-mark" style={ems}>{mark}</span>}>
        <div className="juft-menu">
          <ul>
            <li>
              <button type="button" onClick={() => setInner(true)} aria-expanded={inner} className={focus}>
                {t("nav.catalog")}
                <ChevronRightIcon className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </li>
            {deals && (
              <li>
                <Link href={DEALS_HREF} onClick={close} className={focus}>
                  {t("home.deals")}
                </Link>
              </li>
            )}
            <li>
              <Link href="/orders" onClick={close} className={focus}>
                {t("nav.orders")}
              </Link>
            </li>
            <li>
              <Link href="/cart" onClick={close} className={focus}>
                {t("nav.cart")}
              </Link>
            </li>
          </ul>
          <div role="group" aria-label={t("common.selectLanguage")} className="juft-menu-langs">
            {LANGUAGE_ORDER.map((l) => (
              <button key={l} type="button" aria-pressed={l === locale} onClick={() => setLocale(l)} className={focus}>
                {LANGUAGE_NAMES[l]}
              </button>
            ))}
          </div>
          <div className="juft-inner" data-on={inner || undefined} inert={!inner} onClick={(e) => (e.target as Element).closest("a") && close()}>
            <button type="button" onClick={() => setInner(false)} className={focus}>
              <ChevronLeftIcon className="h-4 w-4" strokeWidth={1.5} />
              {t("common.back")}
            </button>
            {column(kinds, 0)}
          </div>
        </div>
      </QatorSheet>

      <QatorSheet from="right" open={sheet === "search"} onClose={close} label={t("nav.search")} head={<span>{t("nav.search")}</span>}>
        {sheet === "search" && (
          <div className="juft-find" onSubmit={close} onClick={(e) => (e.target as Element).closest("a") && close()}>
            <SearchInput autoFocus />
            {categories.length > 0 && (
              <>
                <h3>{t("home.categories")}</h3>
                {column(kinds, 0)}
              </>
            )}
          </div>
        )}
      </QatorSheet>

      {quick && <QatorQuick />}
    </>
  );
}

// ── The footer ──────────────────────────────────────────────────────────────

/** A column of the footer; on a phone its title opens it. */
function Column({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <div className="juft-foot-col">
      <h2>
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls={id} className={focus}>
          {title}
          <ChevronDownIcon className="h-4 w-4" strokeWidth={1.5} />
        </button>
      </h2>
      <div id={id} className="juft-foot-fold">
        <div>{children}</div>
      </div>
    </div>
  );
}

export function JuftFooter({ store }: { store?: StoreInfo | null }) {
  const { t } = useTranslations();
  const info = useStoreInfo(store);
  const facts = useFulfilmentLines(info);
  const deals = useHasDeals(true);
  const contacts = storeContacts(info);
  const phone = info?.contacts?.phone?.trim();
  const chat = sellerChatHref(info);
  const name = info?.name ?? null;
  const link = `juft-fade ${focus}`;
  return (
    <footer className="juft-foot">
      <div>
        <Link href="/" aria-label={name ?? t("nav.home")} className={`juft-mono ${focus}`}>
          {name?.trim().charAt(0).toUpperCase()}
        </Link>
        {contacts.length > 0 && (
          <Column title={t("footer.contacts")}>
            {contacts.map((c) => (
              <a key={c.key} href={c.href} {...(c.key === "phone" ? {} : { target: "_blank", rel: "noopener noreferrer" })} className={link}>
                {c.key === "phone" ? phone && formatPhone(phone) : c.key === "instagram" ? "Instagram" : "Telegram"}
              </a>
            ))}
          </Column>
        )}
        <Column title={t("footer.shoppers")}>
          <Link href="/catalog" className={link}>
            {t("nav.catalog")}
          </Link>
          {deals && (
            <Link href={DEALS_HREF} className={link}>
              {t("home.deals")}
            </Link>
          )}
          <Link href="/orders" className={link}>
            {t("nav.orders")}
          </Link>
          <Link href="/cart" className={link}>
            {t("nav.cart")}
          </Link>
        </Column>
        {facts.length > 0 && (
          <Column title={t("footer.shop")}>
            {facts.map((f) => (
              <p key={f.key} className="break-words">
                {f.label}
                {f.detail && `: ${f.detail}`}
              </p>
            ))}
          </Column>
        )}
      </div>
      <div>
        {chat && (
          <a href={chat} target="_blank" rel="noopener noreferrer" className={`juft-foot-chat ${link}`}>
            {t("product.askSeller")}
          </a>
        )}
        {name && (
          <small>
            © {new Date().getFullYear()} {name}
          </small>
        )}
        <a href={platformCreditUrl(info?.slug)} target="_blank" rel="noopener noreferrer" className={link}>
          <CreditWords />
        </a>
      </div>
    </footer>
  );
}

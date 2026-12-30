"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */

import Link from "@/app/components/ShopLink";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { reportShopRate } from "@/hooks/useLibosCurrency";
import { usePrice } from "@/hooks/usePrice";
import { useTranslations } from "@/hooks/useTranslations";
import { summarizeCart, useCart } from "@/lib/cart-store";
import { formatAmount } from "@/lib/format";
import { normalizeFulfillment } from "@/lib/fulfillment";
import { useInkLogo } from "@/lib/ink-logo";
import { platformCreditUrl } from "@/lib/platform-credit";
import type { StoreInfo } from "@/lib/store-api";
import { storeContacts } from "@/lib/store-contacts";
import { useStoreInfo } from "@/lib/use-store-info";
import { STORE_HERO_ID } from "../../MobileHeader";
import { CreditWords } from "../../PlatformCredit";
import { SearchInput } from "../../SearchInput";
import { ShopMark, isLogoOnly } from "../../ShopMark";
import { PhoneIcon, StoreIcon } from "../../icons/DeliveryIcons";
import { BagIcon, CheckLineIcon, ChevronDownIcon, CloseIcon, InstagramIcon, SearchIcon, TelegramIcon } from "../../icons/ShopIcons";
import { useDeliveryLine } from "../../shop-facts";
import { categoryHref, focus } from "../parts";
import { LANGUAGE_NAMES, LANGUAGE_ORDER, useCategories } from "./javon-chrome";
import { LibosCart, openCart } from "./libos-cart";
import { CurrencyMenu, CurrencyNote, CurrencyRow } from "./libos-currency";
import { onAdded, type NoticeItem } from "./libos-notice";

// Libos's own frame around every page, after Blum's (the owner's wish of
// 2026-12-29: the theme matches its sample):
// - the delivery terms on a dark strip above everything;
// - the bar in two rows: search and language, the mark in the middle, orders
//   and the bag; under them the pages. On a phone one row with a menu button.
//   Clear over the hero, white under the pointer; it slides away while the
//   page goes down and comes back as soon as it goes up;
// - the search drops from the top, the menu comes from the left;
// - a notice under the bag after something is added;
// - a dark footer.

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" aria-hidden className="h-6 w-6">
      <path d="M4 6.5h16M4 12h16M4 17.5h10" />
    </svg>
  );
}

function PersonIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" aria-hidden className="h-[22px] w-[22px]">
      <circle cx="12" cy="8" r="4" />
      <path d="M5 20c.6-4 3.300-6 7-6s6.400 2 7 6" />
    </svg>
  );
}

/** A dialog that slides in from the top (search) or the left (menu). */
export function Sheet({ side, open, onClose, title, children }: { side: "top" | "left" | "all"; open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="libos-sheet"
      data-side={side}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {open && children}
    </dialog>
  );
}

function Languages({ up = false }: { up?: boolean }) {
  const { t, locale, setLocale } = useTranslations();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);
  return (
    <div ref={box} className="libos-lang" data-up={up || undefined}>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={t("common.selectLanguage")} className={`libos-langbtn ${focus}`}>
        {locale.toUpperCase()}
        <ChevronDownIcon className="h-3.5 w-3.5" strokeWidth={1.6} />
      </button>
      {open && (
        <div className="libos-langlist">
          {LANGUAGE_ORDER.map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={l === locale}
              onClick={() => {
                setLocale(l);
                setOpen(false);
              }}
            >
              {LANGUAGE_NAMES[l]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** How far the goods are from free delivery. */
export function Free({ from, subtotal }: { from: number; subtotal: number }) {
  const { t } = useTranslations();
  const short = Math.max(0, from - subtotal);
  const part = Math.min(100, Math.round((subtotal / from) * 100));
  const currency = t("common.currency");
  return (
    <div className="libos-free">
      <p>{short > 0 ? t("cart.freeDeliveryHint").replace("{amount}", `${formatAmount(short)} ${currency}`) : t("home.shipFree")}</p>
      <p>
        <span role="progressbar" aria-label={t("cart.deliveryFee")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={part}>
          <i style={{ width: `${part}%` }} />
        </span>
        <small>
          {formatAmount(from)} {currency}
        </small>
      </p>
    </div>
  );
}

/** What was just added, under the bag; it leaves on its own unless it is being read. */
function Notice({ items, units, free, onClose }: { items: NoticeItem[]; units: number; free: { from: number; subtotal: number } | null; onClose: () => void }) {
  const { t } = useTranslations();
  const { parts } = usePrice();
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (held) return;
    const timer = setTimeout(onClose, 8000);
    return () => clearTimeout(timer);
  }, [held, items, onClose]);
  // It may lie over the product's own button: a press anywhere else puts it away.
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const press = (e: PointerEvent) => !box.current?.contains(e.target as Node) && onClose();
    document.addEventListener("pointerdown", press);
    return () => document.removeEventListener("pointerdown", press);
  }, [onClose]);
  return (
    <div ref={box} className="libos-notice" role="status" onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      <div className="libos-notice-head">
        <CheckLineIcon className="h-5 w-5" strokeWidth={1.6} />
        <p>{t("home.added").replace("{count}", String(items.length))}</p>
        <button type="button" onClick={onClose} aria-label={t("common.close")} className={`libos-round ${focus}`}>
          <CloseIcon className="h-5 w-5" strokeWidth={1.6} />
        </button>
      </div>
      {free && <Free {...free} />}
      <ul>
        {items.map((p) => {
          const { amount, suffix } = parts(p.price);
          return (
            <li key={p.id}>
              {p.image ? <img src={p.image} alt="" /> : <span />}
              <p>
                <strong>{p.name}</strong>
                {p.choice && <small>{p.choice}</small>}
              </p>
              <b>
                {amount} {suffix}
              </b>
            </li>
          );
        })}
      </ul>
      <Link
        href="/cart"
        onClick={(e) => {
          onClose();
          openCart(e);
        }}
        className={`libos-btn ${focus}`}
        data-kind="black"
      >
        <span>
          {t("cartBar.open")} ({units})
        </span>
      </Link>
    </div>
  );
}

export function LibosBar({ store, home = false }: { store?: StoreInfo | null; home?: boolean }) {
  const { t, locale, setLocale } = useTranslations();
  const info = useStoreInfo(store);
  const categories = useCategories();
  const delivery = useDeliveryLine(info);
  const contacts = storeContacts(info);
  const cart = summarizeCart(useCart());
  const units = cart.units;
  const f = info ? normalizeFulfillment(info) : null;
  const free = f?.deliveryEnabled && f.deliveryFee > 0 && f.freeDeliveryFrom && cart.total ? { from: f.freeDeliveryFrom, subtotal: cart.total } : null;
  const [sheet, setSheet] = useState<"menu" | "search" | null>(null);
  // Clear over the first screen, unless a cover with words of its own opens the page: that one stands under the bar.
  const clear = home && !info?.coverWhole;
  const [over, setOver] = useState(clear);
  const [away, setAway] = useState(false);
  const [added, setAdded] = useState<NoticeItem[] | null>(null);
  const bar = useRef<HTMLElement>(null);
  const strip = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (info) reportShopRate(info);
  }, [info]);

  useEffect(() => {
    let last = window.scrollY;
    const update = () => {
      const y = window.scrollY;
      const top = strip.current?.offsetHeight ?? 0;
      setOver(clear && y <= top + 2 && Boolean(document.getElementById(STORE_HERO_ID)));
      // A few pixels either way are the finger, not a wish.
      if (y <= top + (bar.current?.offsetHeight ?? 0)) setAway(false);
      else if (Math.abs(y - last) > 4) setAway(y > last);
      last = y;
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [clear]);

  useEffect(
    () =>
      onAdded((items) => {
        setAway(false);
        setAdded(items);
      }),
    [],
  );

  const inkLogo = useInkLogo(isLogoOnly(info) ? info?.logo : null);
  const mark = info?.name ? <ShopMark info={info} logoClassName="libos-logo-img" className="libos-wordmark" /> : null;
  const [close] = useState(() => () => setSheet(null));
  const [dismiss] = useState(() => () => setAdded(null));

  return (
    <>
      <div ref={strip}>
        {delivery && <p className="libos-strip top-cap">{delivery}</p>}
        <CurrencyNote />
      </div>
      <header
        ref={bar}
        className="libos-bar"
        data-home={clear || undefined}
        data-over={(clear && over) || undefined}
        data-away={(away && !added) || undefined}
        data-ink-logo={inkLogo || undefined}
      >
        <div className="libos-barin">
          <div className="libos-bar-left">
            <button type="button" onClick={() => setSheet("menu")} aria-label={t("nav.menu")} className={`libos-icon libos-phone ${focus}`}>
              <MenuIcon />
            </button>
            <button type="button" onClick={() => setSheet("search")} aria-label={t("header.searchAria")} className={`libos-icon libos-wide ${focus}`}>
              <SearchIcon className="h-[22px] w-[22px]" strokeWidth={1.6} />
            </button>
            <div className="libos-wide libos-choices">
              <CurrencyMenu />
              <Languages />
            </div>
          </div>
          {home ? (
            <h1 id="store-title" className="libos-logo">
              {mark}
            </h1>
          ) : (
            <Link href="/" className={`libos-logo ${focus}`}>
              {mark}
            </Link>
          )}
          <div className="libos-bar-right">
            <button type="button" onClick={() => setSheet("search")} aria-label={t("header.searchAria")} className={`libos-icon libos-phone ${focus}`}>
              <SearchIcon className="h-[22px] w-[22px]" strokeWidth={1.6} />
            </button>
            <Link href="/orders" aria-label={t("nav.orders")} className={`libos-icon libos-wide ${focus}`}>
              <PersonIcon />
            </Link>
            <Link
              href="/cart"
              onClick={(e) => {
                dismiss();
                openCart(e);
              }}
              aria-label={`${t("nav.cart")}${units ? `: ${t("cartBar.items").replace("{count}", String(units))}` : ""}`}
              className={`libos-icon ${focus}`}
            >
              <BagIcon className="h-[22px] w-[22px]" strokeWidth={1.6} />
              {units > 0 && <b aria-hidden>{units > 99 ? "99+" : units}</b>}
            </Link>
          </div>
          <nav className="libos-nav libos-wide" aria-label={t("nav.mainNav")}>
            <div className="libos-drop">
              <Link href="/catalog" className={focus}>
                {t("nav.catalog")}
                {categories.length > 0 && <ChevronDownIcon className="h-3.5 w-3.5" strokeWidth={1.6} />}
              </Link>
              {categories.length > 0 && (
                <ul>
                  {categories.map((c) => (
                    <li key={c.id}>
                      <Link href={categoryHref(c.id)} className={focus}>
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {categories.slice(0, 3).map((c) => (
              <Link key={c.id} href={categoryHref(c.id)} className={focus}>
                <span className="truncate">{c.name}</span>
              </Link>
            ))}
          </nav>
        </div>
        {added && <Notice items={added} units={units} free={free} onClose={dismiss} />}
      </header>

      <Sheet side="left" open={sheet === "menu"} onClose={close} title={t("nav.menu")}>
        <div className="libos-sheet-head">
          <Link href="/" onClick={close} className={`libos-sheet-mark ${focus}`}>
            {info?.name && <ShopMark info={info} logoClassName="libos-logo-img" className="libos-wordmark" />}
          </Link>
          <button type="button" onClick={close} aria-label={t("common.close")} className={`libos-icon ${focus}`}>
            <CloseIcon className="h-6 w-6" strokeWidth={1.5} />
          </button>
        </div>
        <div className="libos-menu">
          <nav className="libos-menu-pages" aria-label={t("nav.mainNav")}>
            {[
              { href: "/catalog", name: t("nav.catalog") },
              { href: "/orders", name: t("nav.orders") },
              { href: "/cart", name: t("nav.cart") },
            ].map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={(e) => {
                  close();
                  if (l.href === "/cart") openCart(e);
                }}
                className={focus}
              >
                {l.name}
              </Link>
            ))}
          </nav>
          {categories.length > 0 && (
            <nav aria-label={t("home.categories")}>
              {/* The ones with a picture as tiles, the rest as lines under them. */}
              <div className="libos-menu-tiles">
                {categories.map((c) =>
                  c.image ? (
                    <Link key={c.id} href={categoryHref(c.id)} onClick={close} className={focus}>
                      <img src={c.image} alt="" loading="lazy" decoding="async" />
                      <span>{c.name}</span>
                    </Link>
                  ) : null,
                )}
              </div>
              {categories.map((c) =>
                c.image ? null : (
                  <Link key={c.id} href={categoryHref(c.id)} onClick={close} className={`libos-menu-line ${focus}`}>
                    {c.name}
                  </Link>
                ),
              )}
            </nav>
          )}
          {contacts.length > 0 && (
            <div className="libos-menu-contacts">
              <h2>{t("home.contactsAria")}</h2>
              {contacts.map((c) => (
                <a key={c.key} href={c.href} {...(c.key === "phone" ? {} : { target: "_blank", rel: "noopener noreferrer" })} className={focus}>
                  {c.key === "phone" ? <PhoneIcon className="h-5 w-5" /> : c.key === "instagram" ? <InstagramIcon className="h-5 w-5" /> : <TelegramIcon className="h-5 w-5" />}
                  {c.key === "phone" ? info?.contacts?.phone?.trim() : c.key === "instagram" ? "Instagram" : "Telegram"}
                </a>
              ))}
            </div>
          )}
        </div>
        <CurrencyRow />
        <div className="libos-menu-langs" role="group" aria-label={t("common.selectLanguage")}>
          {LANGUAGE_ORDER.map((l) => (
            <button key={l} type="button" aria-pressed={l === locale} onClick={() => setLocale(l)} className={focus}>
              {LANGUAGE_NAMES[l]}
            </button>
          ))}
        </div>
      </Sheet>

      <Sheet side="top" open={sheet === "search"} onClose={close} title={t("nav.search")}>
        <div className="libos-search">
          <SearchInput autoFocus className="min-w-0 flex-1" />
          <button type="button" onClick={close} aria-label={t("common.close")} className={`libos-icon ${focus}`}>
            <CloseIcon className="h-5 w-5" strokeWidth={1.6} />
          </button>
        </div>
      </Sheet>

      <LibosCart info={info} />
    </>
  );
}

export function LibosFooter({ store }: { store?: StoreInfo | null }) {
  const { t } = useTranslations();
  const info = useStoreInfo(store);
  const categories = useCategories();
  const f = info ? normalizeFulfillment(info) : null;
  const pickup = f?.pickupEnabled ? [f.pickupBranchName, f.pickupAddress].filter(Boolean).join(", ") : "";
  const contacts = storeContacts(info);
  const phone = info?.contacts?.phone?.trim() || null;
  const tel = contacts.find((c) => c.key === "phone");
  const social = contacts.filter((c) => c.key !== "phone");
  const name = info?.name ?? null;
  const tagline = info?.tagline?.trim();

  return (
    <footer className="libos-footer">
      <a
        href="#"
        className={`libos-up ${focus}`}
        onClick={(e) => {
          e.preventDefault();
          window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
        }}
      >
        <span>{t("footer.up")}</span>
        <i aria-hidden>↑</i>
      </a>
      <div className="libos-foot-cols">
        <div className="libos-foot-brand">
          <Link href="/" className={`libos-foot-logo ${focus}`}>
            {name && <ShopMark info={info} logoClassName="libos-logo-img" className="libos-wordmark" />}
          </Link>
          {tagline && <p>{tagline}</p>}
          {phone && tel && (
            <a href={tel.href} className={`libos-foot-fact ${focus}`}>
              <i>
                <PhoneIcon className="h-4 w-4" />
              </i>
              {phone}
            </a>
          )}
          {pickup && (
            <p className="libos-foot-fact">
              <i>
                <StoreIcon className="h-4 w-4" />
              </i>
              <span>{pickup}</span>
            </p>
          )}
        </div>
        <nav aria-labelledby="libos-foot-shop">
          <h2 id="libos-foot-shop">{t("nav.catalog")}</h2>
          <Link href="/catalog" className={focus}>
            {t("home.allProducts")}
          </Link>
          {categories.slice(0, 5).map((c) => (
            <Link key={c.id} href={categoryHref(c.id)} className={focus}>
              {c.name}
            </Link>
          ))}
        </nav>
        <nav aria-label={name ?? t("nav.menu")}>
          <h2>{t("nav.menu")}</h2>
          <Link href="/" className={focus}>
            {t("nav.home")}
          </Link>
          <Link href="/orders" className={focus}>
            {t("nav.orders")}
          </Link>
          <Link href="/cart" className={focus}>
            {t("nav.cart")}
          </Link>
        </nav>
        {social.length > 0 && (
          <div className="libos-foot-social">
            <h2>{t("home.contactsAria")}</h2>
            <p>
              {social.map((c) => (
                <a key={c.key} href={c.href} target="_blank" rel="noopener noreferrer" aria-label={c.key === "instagram" ? "Instagram" : "Telegram"} className={focus}>
                  {c.key === "instagram" ? <InstagramIcon className="h-5 w-5" /> : <TelegramIcon className="h-5 w-5" />}
                </a>
              ))}
            </p>
          </div>
        )}
      </div>
      <div className="libos-foot-legal">
        <div className="libos-choices">
          <CurrencyMenu up />
          <Languages up />
        </div>
        <p>
          {name && (
            <small>
              © {name} {new Date().getFullYear()}
            </small>
          )}
          <a href={platformCreditUrl(info?.slug)} target="_blank" rel="noopener noreferrer" className={focus}>
            <CreditWords />
          </a>
        </p>
      </div>
    </footer>
  );
}

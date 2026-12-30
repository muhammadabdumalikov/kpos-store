"use client";

import Link from "@/app/components/ShopLink";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePreviewTheme } from "@/context/StoreThemeContext";
import { useTranslations } from "@/hooks/useTranslations";
import { summarizeCart, useCart } from "@/lib/cart-store";
import { useInkLogo } from "@/lib/ink-logo";
import { platformCreditUrl } from "@/lib/platform-credit";
import type { StoreInfo } from "@/lib/store-api";
import { CONTACT_LABEL, hasContact } from "@/lib/shabnam-contact";
import { useStoreInfo } from "@/lib/use-store-info";
import { STORE_HERO_ID } from "../../MobileHeader";
import { CreditWords } from "../../PlatformCredit";
import { ShopMark, isLogoOnly } from "../../ShopMark";
import { BagIcon, ChevronDownIcon, ChevronRightIcon, CloseIcon, InstagramIcon, SearchIcon, TelegramIcon } from "../../icons/ShopIcons";
import { categoryHref, focus, useShopFace } from "../parts";
import { LANGUAGE_NAMES, LANGUAGE_ORDER, useCategories } from "./javon-chrome";
import { CatalogMenu } from "./shabnam-katalog";
import { ShabnamSearch } from "./shabnam-search";
import { Letter, letterOf } from "./shabnam-letter";
import { ShabnamCart, openCart } from "./shabnam-cart";
import { ShabnamColours } from "./shabnam-ranglar";

// Shabnam's own frame around every page, in place of the storefront's header,
// bottom tab bar, cart bar and footer:
// - a charcoal line: the shop's terms by turns, the way to the catalogue, its
//   social links and the language;
// - one bar: the mark on the left, the pages in the middle, search and the bag
//   on the right (and the menu, on a phone). On the home page it lies over the
//   photo; further down it slides away while the page moves down and returns
//   in white when it moves up;
// - the menu as a panel, the search in the bar's place (shabnam-search.tsx);
// - a charcoal footer.
// Paint: app/soha/shabnam.css.

const TURN_MS = 5000;

function SocialLinks({ info, className }: { info: StoreInfo | null; className: string }) {
  const social = useShopFace(info).contacts.filter((c) => c.key !== "phone");
  if (social.length === 0) return null;
  return (
    <div className={className}>
      {social.map((c) => (
        <a key={c.key} href={c.href} target="_blank" rel="noopener noreferrer" aria-label={c.key === "instagram" ? "Instagram" : "Telegram"} className={focus}>
          {c.key === "instagram" ? <InstagramIcon className="h-5 w-5" /> : <TelegramIcon className="h-5 w-5" />}
        </a>
      ))}
    </div>
  );
}

function Languages() {
  const { t, locale, setLocale } = useTranslations();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);
  return (
    <div ref={ref} className="shabnam-lang">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={`${t("common.selectLanguage")}: ${LANGUAGE_NAMES[locale]}`} className={focus}>
        {LANGUAGE_NAMES[locale]}
        <ChevronDownIcon className="h-3.5 w-3.5" strokeWidth={1.6} />
      </button>
      {open && (
        <div className="shabnam-drop">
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

/** The charcoal line. Its messages are the shop's own terms; with none it keeps only the links and the language, on a wide screen. */
function TopLine({ info }: { info: StoreInfo | null }) {
  const { t } = useTranslations();
  const face = useShopFace(info);
  const pickup = face.facts.find((f) => f.key === "pickup");
  const pickupLine = pickup ? [pickup.label, pickup.detail].filter(Boolean).join(": ") : null;
  // A shop that only hands over in person already says so in its delivery line.
  const lines = face.delivery ? [face.delivery, ...(pickupLine && face.facts.some((f) => f.key === "delivery") ? [pickupLine] : [])] : [];
  const count = lines.length;
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (count < 2 || held || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setAt((i) => (i + 1) % count), TURN_MS);
    return () => window.clearInterval(timer);
  }, [count, held]);

  const turn = (step: number) => setAt((i) => (i + step + count) % count);
  return (
    <div className="shabnam-top" data-quiet={count === 0 || undefined}>
      <div className="shabnam-top-mid" onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
        {count > 1 && (
          <button type="button" onClick={() => turn(-1)} aria-label={t("home.outfitPrev")} className={`shabnam-top-turn shabnam-top-turn--back ${focus}`}>
            <ChevronRightIcon className="h-5 w-5" strokeWidth={1.4} />
          </button>
        )}
        {count > 0 && (
          <p key={at % count} className="shabnam-top-line">
            <span>{lines[at % count]}</span>
            <Link href="/catalog" className={`shabnam-top-go ${focus}`}>
              {t("nav.catalog")}
            </Link>
          </p>
        )}
        {count > 1 && (
          <button type="button" onClick={() => turn(1)} aria-label={t("home.outfitNext")} className={`shabnam-top-turn ${focus}`}>
            <ChevronRightIcon className="h-5 w-5" strokeWidth={1.4} />
          </button>
        )}
      </div>
      <SocialLinks info={info} className="shabnam-top-social" />
      <Languages />
    </div>
  );
}

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" aria-hidden className="h-6 w-6">
      <path d="M3 8.5h18M3 15.5h18" />
    </svg>
  );
}

function Panel({ open, onClose, title, kind, children }: { open: boolean; onClose: () => void; title: string; kind: "menu" | "search"; children: ReactNode }) {
  const { t } = useTranslations();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // The field asks for focus before the panel is on screen; ask again now.
      dialog.querySelector("input")?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="shabnam-panel"
      data-kind={kind}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="shabnam-panel-head">
        <h2>{title}</h2>
        <button type="button" onClick={onClose} aria-label={t("common.close")} className={`shabnam-icon ${focus}`}>
          <CloseIcon className="h-[22px] w-[22px]" strokeWidth={1.5} />
        </button>
      </div>
      {open && children}
    </dialog>
  );
}

export function ShabnamBar({ store, home = false }: { store?: StoreInfo | null; home?: boolean }) {
  const { t, locale, setLocale } = useTranslations();
  const info = useStoreInfo(store);
  const categories = useCategories();
  const units = summarizeCart(useCart()).units;
  const [panel, setPanel] = useState<"menu" | "search" | null>(null);
  // Over the photo at the very top; past it white. Hidden while the page moves down.
  const [over, setOver] = useState(home);
  const [away, setAway] = useState(false);
  // The Katalog menu: while it is open the bar is white and stays.
  const [mega, setMega] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    const update = () => {
      const y = window.scrollY;
      setOver(home && y < 60 && document.getElementById(STORE_HERO_ID) !== null);
      if (y < 200) setAway(false);
      else if (Math.abs(y - last) > 5) setAway(y > last);
      if (Math.abs(y - last) > 5) last = y;
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [home]);

  const name = info?.name ?? null;
  const inkLogo = useInkLogo(isLogoOnly(info) ? info?.logo : null);
  const mark = <ShopMark info={info} logoClassName="shabnam-logo-img" className="shabnam-wordmark" />;
  const close = () => setPanel(null);

  return (
    <>
      <TopLine info={info} />
      <ShabnamColours />
      <header
        className="shabnam-bar top-cap"
        data-home={home || undefined}
        data-over={(home && over && !mega) || undefined}
        data-away={(away && !mega) || undefined}
        data-ink-logo={inkLogo || undefined}
      >
        {home ? (
          <h1 id="store-title" className="shabnam-logo">
            {name && mark}
          </h1>
        ) : (
          <Link href="/" className={`shabnam-logo ${focus}`}>
            {name && mark}
          </Link>
        )}
        <nav className="shabnam-nav" aria-label={t("nav.mainNav")}>
          <CatalogMenu info={info} open={mega} onOpen={setMega} />
          {categories.slice(0, 3).map((c) => (
            <Link key={c.id} href={categoryHref(c.id)} className={focus}>
              <span className="truncate">{c.name}</span>
            </Link>
          ))}
          <Link href="/orders" className={focus}>
            {t("nav.orders")}
          </Link>
        </nav>
        <div className="shabnam-tools">
          <button type="button" onClick={() => setPanel("search")} aria-label={t("header.searchAria")} className={`shabnam-icon ${focus}`}>
            <SearchIcon className="h-6 w-6" strokeWidth={1.5} />
          </button>
          <Link href="/cart" onClick={openCart} aria-label={`${t("nav.cart")}${units ? `: ${t("cartBar.items").replace("{count}", String(units))}` : ""}`} className={`shabnam-icon ${focus}`}>
            <BagIcon className="h-6 w-6" strokeWidth={1.5} />
            {units > 0 && <b aria-hidden>{units > 99 ? "99+" : units}</b>}
          </Link>
          <button type="button" onClick={() => setPanel("menu")} aria-label={t("nav.menu")} className={`shabnam-icon shabnam-menu-btn ${focus}`}>
            <MenuIcon />
          </button>
        </div>
      </header>
      {mega && <div className="shabnam-mega-dim" aria-hidden />}

      <Panel open={panel === "menu"} onClose={close} title={t("nav.menu")} kind="menu">
        <nav className="shabnam-menu" aria-label={t("nav.menu")}>
          <Link href="/catalog" onClick={close} className={focus}>
            {t("nav.catalog")}
          </Link>
          {categories.map((c) => (
            <Link key={c.id} href={categoryHref(c.id)} onClick={close} className={focus}>
              {c.name}
            </Link>
          ))}
          <Link href="/orders" onClick={close} className={focus}>
            {t("nav.orders")}
          </Link>
          <Link
            href="/cart"
            onClick={(e) => {
              close();
              openCart(e);
            }}
            className={focus}
          >
            {t("nav.cart")}
          </Link>
        </nav>
        <div className="shabnam-menu-foot">
          <div role="group" aria-label={t("common.selectLanguage")}>
            {LANGUAGE_ORDER.map((l) => (
              <button key={l} type="button" aria-pressed={l === locale} onClick={() => setLocale(l)} className={focus}>
                {LANGUAGE_NAMES[l]}
              </button>
            ))}
          </div>
          <SocialLinks info={info} className="shabnam-rings" />
        </div>
      </Panel>

      <ShabnamSearch open={panel === "search"} onClose={close} info={info} categories={categories} />

      <ShabnamCart info={info} />
    </>
  );
}

export function ShabnamFooter({ store }: { store?: StoreInfo | null }) {
  const { t, locale } = useTranslations();
  // A preview always has the page (app/contact); a live shop once it can be reached somehow.
  const preview = usePreviewTheme();
  const info = useStoreInfo(store);
  const contactPage = preview !== null || hasContact(info);
  const categories = useCategories();
  const face = useShopFace(info);
  const phone = info?.contacts?.phone?.trim() || null;
  const tel = face.contacts.find((c) => c.key === "phone");
  const pickup = face.facts.find((f) => f.key === "pickup")?.detail ?? null;
  const contact = Boolean((phone && tel) || pickup || face.contacts.length > 0);
  // With a newsletter the last column is the form's, as in the demo; phone and address stand under the shop's name.
  const letter = letterOf(info);
  const lines = (
    <>
      {phone && tel && (
        <a href={tel.href} className={focus}>
          {phone}
        </a>
      )}
      {pickup && <p>{pickup}</p>}
    </>
  );
  return (
    <footer className="shabnam-footer">
      <div className="shabnam-foot">
        <div className="shabnam-foot-brand">
          <Link href="/" className={`shabnam-logo ${focus}`}>
            {info?.name && <ShopMark info={info} logoClassName="shabnam-logo-img" className="shabnam-wordmark" />}
          </Link>
          {face.tagline && <p>{face.tagline}</p>}
          {letter && <div className="shabnam-foot-lines">{lines}</div>}
        </div>
        {categories.length > 0 && (
          <nav aria-label={t("home.categories")}>
            <h2>{t("home.categories")}</h2>
            {categories.slice(0, 5).map((c) => (
              <Link key={c.id} href={categoryHref(c.id)} className={focus}>
                {c.name}
              </Link>
            ))}
          </nav>
        )}
        <nav aria-label={t("home.sections")}>
          <h2>{t("home.sections")}</h2>
          <Link href="/catalog" className={focus}>
            {t("nav.catalog")}
          </Link>
          <Link href="/orders" className={focus}>
            {t("nav.orders")}
          </Link>
          <Link href="/cart" className={focus}>
            {t("nav.cart")}
          </Link>
          {contactPage && (
            <Link href="/contact" className={focus}>
              {CONTACT_LABEL[locale]}
            </Link>
          )}
        </nav>
        {letter ? (
          <div className="shabnam-foot-letter">
            <Letter letter={letter} />
            <SocialLinks info={info} className="shabnam-rings" />
          </div>
        ) : (
          contact && (
            <div>
              <h2>{t("home.contactsAria")}</h2>
              {lines}
              <SocialLinks info={info} className="shabnam-rings" />
            </div>
          )
        )}
      </div>
      <div className="shabnam-foot-legal">
        {info?.name && (
          <small>
            © {new Date().getFullYear()}, {info.name}
          </small>
        )}
        <a href={platformCreditUrl(info?.slug)} target="_blank" rel="noopener noreferrer" className={focus}>
          <CreditWords />
        </a>
      </div>
    </footer>
  );
}

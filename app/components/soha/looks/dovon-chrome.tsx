"use client";

import Link from "@/app/components/ShopLink";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useShelves } from "@/hooks/useShelves";
import { useTranslations } from "@/hooks/useTranslations";
import { cartLineKey, getCart, summarizeCart, useCart } from "@/lib/cart-store";
import { formatPhone } from "@/lib/format";
import { useInkLogo } from "@/lib/ink-logo";
import { onPageScroll, pageScrollY, scrollPageTo } from "@/lib/page-scroll";
import { platformCreditUrl } from "@/lib/platform-credit";
import type { StoreInfo } from "@/lib/store-api";
import { useStoreInfo } from "@/lib/use-store-info";
import { CreditWords } from "../../PlatformCredit";
import { SearchInput } from "../../SearchInput";
import { ShopMark, isLogoOnly } from "../../ShopMark";
import { BagIcon, ChevronDownIcon, ChevronRightIcon, CloseIcon, InstagramIcon, ReceiptIcon, SearchIcon, TelegramIcon } from "../../icons/ShopIcons";
import { CoverPhoto, categoryHref, focus, useDeliveryLine, useShopFace } from "../parts";
import { CartPanel } from "./dovon-cart";
import { DovonMenu, useWideMenu } from "./dovon-menu";
import { LANGUAGE_NAMES, LANGUAGE_ORDER, useCategories } from "./javon-chrome";

// Dovon's frame around every page, after Shopify's Taiga demo and in code of
// our own: an amber strip with the delivery terms; a bar that lies on the home
// page's photo, leaves when the page is scrolled down and returns when it is
// scrolled up; the menu in a panel from the left and the search in one from
// the right, the page blurred behind them; a black footer under a wave.
// Paint: app/soha/dovon.css.

/** Two hills over the next block, the strip between them running amber to olive. */
export function Wave({ id }: { id: string }) {
  return (
    <svg aria-hidden viewBox="0 0 1440 120" preserveAspectRatio="none" className="dovon-wave">
      <defs>
        <linearGradient id={id}>
          <stop offset="0" stopColor="#ffb100" />
          <stop offset=".3" stopColor="#ffb100" stopOpacity=".72" />
          <stop offset=".8" stopColor="#656e30" stopOpacity=".82" />
          <stop offset="1" stopColor="#40492d" />
        </linearGradient>
      </defs>
      <path fill={`url(#${id})`} d="M0 50 C 190 92 400 104 610 82 C 850 56 1060 4 1290 6 C 1350 7 1400 12 1440 20 V 121 H 0 Z" />
      <path className="dovon-wave-next" d="M0 82 C 180 104 400 112 620 96 C 860 78 1050 48 1240 52 C 1320 54 1390 70 1440 88 V 121 H 0 Z" />
    </svg>
  );
}

export function Drawer({ open, onClose, side, title, head, kind, children }: { open: boolean; onClose: () => void; side: "left" | "right"; title: string; head?: ReactNode; kind?: "cart"; children: ReactNode }) {
  const { t } = useTranslations();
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
      className="dovon-drawer"
      data-side={side}
      data-kind={kind}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="dovon-drawer-head">
        {head ?? <h2 className="dovon-drawer-title">{title}</h2>}
        <button type="button" onClick={onClose} aria-label={t("common.close")} className={`dovon-icon ${focus}`}>
          <CloseIcon className="h-6 w-6" strokeWidth={1.4} />
        </button>
      </div>
      {open && <div className="dovon-drawer-body">{children}</div>}
    </dialog>
  );
}

/** The languages as a small list under a button; closes on Escape and on a click elsewhere. */
function Languages({ className = "", up = false, long = false }: { className?: string; up?: boolean; long?: boolean }) {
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
    <div ref={box} className={`dovon-languages ${className}`} data-up={up || undefined}>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={t("common.selectLanguage")} className={`dovon-language ${focus}`}>
        {long ? LANGUAGE_NAMES[locale] : locale.toUpperCase()}
        <ChevronDownIcon className="h-4 w-4" strokeWidth={1.8} />
      </button>
      {open && (
        <div className="dovon-language-list">
          {LANGUAGE_ORDER.map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={l === locale}
              className={focus}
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

export function DovonBar({ store, home = false }: { store?: StoreInfo | null; home?: boolean }) {
  const { t, locale, setLocale } = useTranslations();
  const pathname = usePathname();
  const info = useStoreInfo(store);
  const delivery = useDeliveryLine(info);
  const categories = useCategories();
  const lines = useCart();
  const units = summarizeCart(lines).units;
  // "shop": the menu with its first group open.
  const [panel, setPanel] = useState<"menu" | "shop" | "search" | "cart" | null>(null);
  const wideMenu = useWideMenu();
  // The menu's goods are read as the pointer comes, so its groups stand there when it opens.
  const [near, setNear] = useState(false);
  useShelves([], wideMenu && near);
  // "top": the page stands at its top. Then down puts the bar away, up brings it back.
  const [state, setState] = useState<"top" | "away" | "back">("top");

  useEffect(() => {
    let last = pageScrollY();
    const read = () => {
      const y = pageScrollY();
      const by = y - last;
      last = y;
      if (y < 60) setState("top");
      else if (Math.abs(by) > 3) setState(by > 0 ? "away" : "back");
      else setState((s) => (s === "top" ? "back" : s));
    };
    read();
    return onPageScroll(read);
  }, []);

  // A line that was not in the cart opens the panel, on this tab only; the
  // first read is the cart as it was left, and the cart's own page needs none.
  const known = useRef<Set<string> | null>(null);
  useEffect(() => {
    const keys = new Set(lines.map(cartLineKey));
    const before = known.current;
    // While the page takes over from the server's empty cart, what counts is what the browser holds.
    known.current = before ? keys : new Set(getCart().map(cartLineKey));
    if (!before) return;
    const added = [...keys].some((k) => !before.has(k));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the cart is a store outside React; this answers its change
    if (added && pathname !== "/cart" && document.hasFocus()) setPanel("cart");
  }, [lines, pathname]);

  const inkLogo = useInkLogo(isLogoOnly(info) ? info?.logo : null);
  const mark = info?.name ? <ShopMark info={info} logoClassName="dovon-logo-img" className="dovon-wordmark" /> : null;
  const close = () => setPanel(null);
  // The catalogue's banner is the shop's cover; where the cover itself is the preview's sample, the sample banner.
  const banner = info?.cover?.startsWith("/theme-media/") ? (info.samples?.places.banner ?? null) : null;
  const { cover } = useShopFace(info && banner ? { ...info, cover: banner, coverPhone: null } : info);
  const orders = pathname.startsWith("/orders");

  return (
    <>
      {delivery && <p className="dovon-note">{delivery}</p>}
      <header className="dovon-bar top-cap" data-state={state} data-home={home || undefined} data-ink-logo={inkLogo || undefined}>
        <div className="dovon-bar-in">
          <div className="dovon-bar-side">
            <button type="button" onClick={() => setPanel("menu")} onPointerEnter={() => setNear(true)} onFocus={() => setNear(true)} aria-label={t("nav.menu")} className={`dovon-icon ${focus}`}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.4} aria-hidden className="h-6 w-6">
                <path d="M3 6.5h18M3 12h18M3 17.5h18" />
              </svg>
            </button>
            {/* A phone has the search beside the menu, a wide screen with the other tools. */}
            <button type="button" onClick={() => setPanel("search")} aria-label={t("header.searchAria")} className={`dovon-icon dovon-narrow ${focus}`}>
              <SearchIcon className="h-6 w-6" strokeWidth={1.4} />
            </button>
          </div>
          {home ? (
            <h1 id="store-title" className="dovon-logo">
              {mark}
            </h1>
          ) : (
            <Link href="/" className={`dovon-logo ${focus}`}>
              {mark}
            </Link>
          )}
          <nav aria-label={t("nav.mainNav")} className="dovon-nav">
            {categories.length > 0 ? (
              <button type="button" onClick={() => setPanel("shop")} onPointerEnter={() => setNear(true)} onFocus={() => setNear(true)} aria-haspopup="dialog" className={focus}>
                {t("nav.catalog")}
                <ChevronDownIcon className="h-4 w-4" strokeWidth={1.8} />
              </button>
            ) : (
              <Link href="/catalog" className={focus}>
                {t("nav.catalog")}
              </Link>
            )}
            {categories.slice(0, 2).map((c) => (
              <Link key={c.id} href={categoryHref(c.id)} className={focus}>
                <span className="truncate">{c.name}</span>
              </Link>
            ))}
          </nav>
          <div className="dovon-bar-side dovon-bar-tools">
            <Languages className="dovon-wide" />
            <button type="button" onClick={() => setPanel("search")} aria-label={t("header.searchAria")} className={`dovon-icon dovon-wide ${focus}`}>
              <SearchIcon className="h-6 w-6" strokeWidth={1.4} />
            </button>
            <Link href="/orders" aria-label={t("nav.orders")} aria-current={orders ? "page" : undefined} className={`dovon-icon ${focus}`}>
              <ReceiptIcon className="h-6 w-6" strokeWidth={1.4} />
            </Link>
            <Link
              href="/cart"
              onClick={(e) => {
                // With a key held it opens as the link it is; the cart's own page needs no panel.
                if (e.metaKey || e.ctrlKey || e.shiftKey || pathname === "/cart") return;
                e.preventDefault();
                setPanel("cart");
              }}
              aria-label={`${t("nav.cart")}${units ? `: ${t("cartBar.items").replace("{count}", String(units))}` : ""}`} className={`dovon-icon ${focus}`}>
              <BagIcon className="h-6 w-6" strokeWidth={1.4} />
              {units > 0 && (
                <b aria-hidden className="dovon-count">
                  {units > 99 ? "99+" : units}
                </b>
              )}
            </Link>
          </div>
        </div>
      </header>

      {/* The catalogue opens on the shop's photo too; the page's own title lies on it. */}
      {pathname === "/catalog" && cover.url && (
        <div className="dovon-head">
          <CoverPhoto cover={cover} className="dovon-hero-photo" />
          <nav aria-label={t("nav.catalog")} className="dovon-crumbs">
            <Link href="/" className={focus}>
              {t("nav.home")}
            </Link>
            <span aria-hidden>/</span>
            <span aria-current="page">{t("nav.catalog")}</span>
          </nav>
          <Wave id="dovon-dusk-head" />
        </div>
      )}

      <Drawer open={panel === "menu" || panel === "shop"} onClose={close} side="left" title={t("nav.menu")} head={<span className="dovon-logo">{mark}</span>}>
        {wideMenu ? (
          <DovonMenu info={info} start={panel === "shop"} leave={close} />
        ) : (
          <nav aria-label={t("nav.menu")} className="dovon-menu">
            <Link href="/catalog" onClick={close} className={focus}>
              {t("home.allProducts")}
              <ChevronRightIcon className="h-5 w-5" strokeWidth={1.3} />
            </Link>
            {categories.map((c) => (
              <Link key={c.id} href={categoryHref(c.id)} onClick={close} className={focus}>
                <span className="min-w-0 break-words">{c.name}</span>
                <ChevronRightIcon className="h-5 w-5" strokeWidth={1.3} />
              </Link>
            ))}
            <hr />
            <Link href="/orders" onClick={close} className={focus}>
              {t("nav.orders")}
            </Link>
            <Link href="/cart" onClick={close} className={focus}>
              {t("nav.cart")}
            </Link>
          </nav>
        )}
        <div role="group" aria-label={t("common.selectLanguage")} className="dovon-menu-languages">
          {LANGUAGE_ORDER.map((l) => (
            <button key={l} type="button" aria-pressed={l === locale} onClick={() => setLocale(l)} className={focus}>
              {LANGUAGE_NAMES[l]}
            </button>
          ))}
        </div>
      </Drawer>

      <Drawer open={panel === "cart"} onClose={close} side="right" title={t("cart.title")} kind="cart">
        <CartPanel info={info} leave={close} />
      </Drawer>

      <Drawer open={panel === "search"} onClose={close} side="right" title={t("nav.search")}>
        {/* A search from the catalogue only changes the address: the panel closes by hand. */}
        <div className="dovon-search" onSubmit={close}>
          <SearchInput autoFocus />
        </div>
        {categories.length > 0 && (
          <nav aria-label={t("home.sections")} className="dovon-search-ways">
            <p>{t("home.sections")}</p>
            {categories.slice(0, 8).map((c) => (
              <Link key={c.id} href={categoryHref(c.id)} onClick={close} className={focus}>
                {c.name}
              </Link>
            ))}
          </nav>
        )}
      </Drawer>
    </>
  );
}

export function DovonFooter({ store }: { store?: StoreInfo | null }) {
  const { t } = useTranslations();
  const info = useStoreInfo(store);
  const categories = useCategories();
  const { facts, contacts } = useShopFace(info);
  const call = contacts.find((c) => c.key === "phone");
  const phone = info?.contacts?.phone?.trim() ? formatPhone(info.contacts.phone) : null;
  const social = contacts.filter((c) => c.key !== "phone");
  const link = `dovon-foot-link ${focus}`;
  return (
    <footer className="dovon-footer">
      <Wave id="dovon-dusk-foot" />
      <div className="dovon-footer-in">
        <div className="dovon-foot-cols">
          <nav aria-label={t("nav.menu")}>
            <h2>{t("nav.menu")}</h2>
            <Link href="/catalog" className={link}>
              {t("nav.catalog")}
            </Link>
            <Link href="/orders" className={link}>
              {t("nav.orders")}
            </Link>
            <Link href="/cart" className={link}>
              {t("nav.cart")}
            </Link>
          </nav>
          {categories.length > 0 && (
            <nav aria-label={t("home.sections")}>
              <h2>{t("home.sections")}</h2>
              {categories.slice(0, 5).map((c) => (
                <Link key={c.id} href={categoryHref(c.id)} className={link}>
                  {c.name}
                </Link>
              ))}
            </nav>
          )}
          {facts.length > 0 && (
            <div>
              <h2>{t("home.about")}</h2>
              {facts.map((f) => (
                <p key={f.key}>
                  {f.label}
                  {f.detail && <span className="block">{f.detail}</span>}
                </p>
              ))}
            </div>
          )}
          {(call || social.length > 0) && (
            <div>
              <h2>{t("home.contactsAria")}</h2>
              {call && phone && (
                <a href={call.href} className={`${link} tabular-nums`}>
                  {phone}
                </a>
              )}
              {social.map((c) => (
                <a key={c.key} href={c.href} target="_blank" rel="noopener noreferrer" className={link}>
                  {c.key === "instagram" ? "Instagram" : "Telegram"}
                </a>
              ))}
            </div>
          )}
        </div>
        <div className="dovon-foot-end">
          <div className="dovon-foot-social">
            {social.map((c) => (
              <a key={c.key} href={c.href} target="_blank" rel="noopener noreferrer" aria-label={c.key === "instagram" ? "Instagram" : "Telegram"} className={`dovon-icon ${focus}`}>
                {c.key === "instagram" ? <InstagramIcon className="h-6 w-6" strokeWidth={1.4} /> : <TelegramIcon className="h-6 w-6" strokeWidth={1.4} />}
              </a>
            ))}
          </div>
          <div className="dovon-foot-credit">
            <Languages up long />
            <a href={platformCreditUrl(info?.slug)} target="_blank" rel="noopener noreferrer" className={focus}>
              <CreditWords />
            </a>
          </div>
        </div>
        <button
          type="button"
          aria-label={t("footer.up")}
          className={`dovon-up ${focus}`}
          onClick={() => {
            const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            if (calm || document.documentElement.hasAttribute("data-tg-browser")) scrollPageTo(0);
            else window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        >
          <ChevronDownIcon className="h-5 w-5 rotate-180" strokeWidth={1.8} />
        </button>
      </div>
    </footer>
  );
}

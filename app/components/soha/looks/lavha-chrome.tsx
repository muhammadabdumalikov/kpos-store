"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */

import Link from "@/app/components/ShopLink";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { isWeighed, usePrice } from "@/hooks/usePrice";
import { useTranslations } from "@/hooks/useTranslations";
import { cartLineKey, setLineQty, summarizeCart, useCart, type CartLine } from "@/lib/cart-store";
import { formatPhone, toAmount } from "@/lib/format";
import { normalizeFulfillment } from "@/lib/fulfillment";
import { platformCreditUrl } from "@/lib/platform-credit";
import { choicesText } from "@/lib/product-options";
import { cartVariant } from "@/lib/product-variants";
import { stockOf } from "@/lib/stock";
import type { StoreCategory, StoreInfo, StoreProduct } from "@/lib/store-api";
import { storeContacts, type StoreContact } from "@/lib/store-contacts";
import { useStoreInfo } from "@/lib/use-store-info";
import { CreditWords } from "../../PlatformCredit";
import { SearchInput } from "../../SearchInput";
import { ShopMark } from "../../ShopMark";
import { ChevronDownIcon, CloseIcon, InstagramIcon, MinusIcon, PlusIcon, SearchIcon, TelegramIcon } from "../../icons/ShopIcons";
import { useFulfilmentLines } from "../../shop-facts";
import { productDetail } from "../motion";
import { categoryHref, focus } from "../parts";
import { LANGUAGE_NAMES, LANGUAGE_ORDER, useCategories } from "./javon-chrome";
import { LavhaDialog } from "./lavha-dialog";

// Lavha's own frame around every page, laid out as Shopify's Impulse demo is:
// - a pale strip with the shop's terms, one after another;
// - a thin row of small links, the shop's channels and the language;
// - the bar: search on the left, the shop's name in the middle with the menu
//   on both sides of it, orders and the bag on the right. On the home page it
//   lies see-through on the cover; once it has scrolled off, a white bar
//   slides in and stays;
// - the menu and the cart as panels from the sides, the search over the bar;
// - a dark footer in columns, which fold on a phone.
// Paint and motion: app/soha/lavha.css.

const Hamburger = () => (
  <svg viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" aria-hidden className="h-7 w-7">
    <path d="M3 6h22M3 14h22M3 22h22" />
  </svg>
);
const Person = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" aria-hidden className="h-6 w-6">
    <circle cx="12" cy="8.5" r="4.6" />
    <path d="M9.6 12.6c-.2 2.6-6.1 2.6-6.6 7.4h18c-.5-4.8-6.4-4.8-6.6-7.4" />
  </svg>
);
const Bag = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden className="h-6 w-6">
    <path d="M3 7.5h18v13.8H3zM8 7.3V5.9a4 4 0 0 1 8 0v1.4" />
  </svg>
);

/** The strip's messages take turns; they hold still under the pointer and for reduced motion. */
const TURN = 7000;

function Terms({ info }: { info: StoreInfo | null }) {
  const lines = useFulfilmentLines(info).filter((l) => l.detail);
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);
  const many = lines.length > 1;
  useEffect(() => {
    if (!many || held || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setAt((i) => i + 1), TURN);
    return () => clearInterval(timer);
  }, [many, held]);
  if (lines.length === 0) return null;
  const now = at % lines.length;
  return (
    <div className="lv-terms" onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)}>
      <ul style={{ transform: `translateX(${-100 * now}%)` }}>
        {lines.map((l) => (
          <li key={l.key}>
            <b>{l.label}</b> <span>{l.detail}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Language({ up = false }: { up?: boolean }) {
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
    <div ref={box} className="lv-lang" data-up={up || undefined}>
      <button type="button" aria-expanded={open} aria-label={t("common.selectLanguage")} onClick={() => setOpen((v) => !v)} className={focus}>
        {LANGUAGE_NAMES[locale]}
        <ChevronDownIcon className="h-3.5 w-3.5" strokeWidth={1.8} />
      </button>
      {open && (
        <div>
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

const NAMES: Record<StoreContact["key"], string> = { instagram: "Instagram", telegram: "Telegram", phone: "" };

function Channels({ contacts, className }: { contacts: StoreContact[]; className: string }) {
  const list = contacts.filter((c) => c.key !== "phone");
  if (list.length === 0) return null;
  return (
    <ul className={className}>
      {list.map((c) => (
        <li key={c.key}>
          <a href={c.href} target="_blank" rel="noopener noreferrer" aria-label={NAMES[c.key]} className={focus}>
            {c.key === "instagram" ? <InstagramIcon className="h-full w-full" /> : <TelegramIcon className="h-full w-full" />}
          </a>
        </li>
      ))}
    </ul>
  );
}

/** How many names stand in one column of the wide menu. */
const COLUMN = 5;
const COLUMNS = 3;

/** The wide menu under "Katalog": the categories in columns, two of them as pictures under an arch. */
function Mega({ categories, leave }: { categories: StoreCategory[]; leave: () => void }) {
  const { t } = useTranslations();
  const shown = categories.slice(0, COLUMN * COLUMNS);
  const columns = Array.from({ length: Math.ceil(shown.length / COLUMN) }, (_, i) => shown.slice(i * COLUMN, (i + 1) * COLUMN));
  const pictured = categories.filter((c) => c.image).slice(0, 2);
  return (
    <div className="lv-mega" onClick={leave}>
      <div className="lv-mega-in">
        {columns.map((list, i) => (
          <div key={list[0].id} className="lv-mega-col">
            {i === 0 && <b>{t("home.categories")}</b>}
            <ul data-first={i === 0 || undefined}>
              {list.map((c) => (
                <li key={c.id}>
                  <Link href={categoryHref(c.id)} className={focus}>
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="lv-mega-col">
          <b>{t("nav.catalog")}</b>
          <ul data-first>
            <li>
              <Link href="/catalog" className={focus}>
                {t("home.allProducts")}
              </Link>
            </li>
            <li>
              <Link href="/orders" className={focus}>
                {t("orders.title")}
              </Link>
            </li>
            <li>
              <Link href="/cart" className={focus}>
                {t("nav.cart")}
              </Link>
            </li>
          </ul>
        </div>
        {pictured.map((c, i) => (
          <Link key={c.id} href={categoryHref(c.id)} className={`lv-mega-promo ${i === 0 ? "lv-mega-first" : ""} ${focus}`}>
            <span>
              <img src={c.image!} alt="" loading="lazy" />
            </span>
            <b>{c.name}</b>
          </Link>
        ))}
      </div>
    </div>
  );
}

const blur = () => (document.activeElement as HTMLElement | null)?.blur();

export function LavhaBar({ store, home = false }: { store?: StoreInfo | null; home?: boolean }) {
  const { t } = useTranslations();
  const info = useStoreInfo(store);
  const categories = useCategories();
  const units = summarizeCart(useCart()).units;
  const contacts = storeContacts(info);
  const call = contacts.find((c) => c.key === "phone");
  const phone = info?.contacts?.phone?.trim() ? formatPhone(info.contacts.phone) : null;
  const [panel, setPanel] = useState<"menu" | "cart" | "search" | null>(null);
  const [stuck, setStuck] = useState(false);
  const frame = useRef<HTMLElement>(null);
  const close = () => setPanel(null);

  // Once the bar has scrolled off, its white twin slides in from above.
  useEffect(() => {
    const el = frame.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const seen = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting && e.boundingClientRect.bottom <= 60), { rootMargin: "-37px 0px 0px 0px" });
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  useEffect(() => {
    if (panel !== "search") return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPanel(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [panel]);

  const name = info?.name ?? null;
  const mark = name && <ShopMark info={info} logoClassName="lv-logo-img" className={`lv-wordmark ${name.length > 14 ? "lv-wordmark-long" : ""}`} />;
  const left = categories.slice(0, 2);
  const right = categories.slice(2, 5);
  const item = (c: StoreCategory) => (
    <li key={c.id}>
      <Link href={categoryHref(c.id)} className={focus}>
        <span>{c.name}</span>
      </Link>
    </li>
  );

  return (
    <>
      <Terms info={info} />
      <header ref={frame} className="lv-head" data-home={home || undefined} data-stuck={stuck || undefined} data-search={panel === "search" || undefined}>
        <div className="lv-tools">
          <div>
            <Link href="/orders" className={focus}>
              {t("orders.title")}
            </Link>
            <Link href="/cart" className={focus}>
              {t("nav.cart")}
            </Link>
            {call && phone && (
              <a href={call.href} className={`tabular-nums ${focus}`}>
                {phone}
              </a>
            )}
          </div>
          <Channels contacts={contacts} className="lv-tool-channels" />
          <Language />
        </div>
        <div className="lv-bar top-cap">
          <div className="lv-bar-in">
            <div className="lv-side">
              <button type="button" onClick={() => setPanel("menu")} aria-label={t("nav.menu")} className={`lv-icon lv-phone ${focus}`}>
                <Hamburger />
              </button>
              <button type="button" onClick={() => setPanel("search")} aria-label={t("header.searchAria")} className={`lv-icon lv-wide ${focus}`}>
                <SearchIcon className="h-6 w-6" strokeWidth={1.5} />
              </button>
            </div>
            <nav className="lv-nav lv-nav-left" aria-label={t("nav.mainNav")}>
              <ul>
                <li className="lv-has-mega">
                  <Link href="/catalog" className={focus}>
                    <span>{t("nav.catalog")}</span>
                    {categories.length > 0 && <ChevronDownIcon className="h-3 w-3" strokeWidth={2} />}
                  </Link>
                  {categories.length > 0 && <Mega categories={categories} leave={blur} />}
                </li>
                {left.map(item)}
              </ul>
            </nav>
            {home ? (
              <h1 id="store-title" className="lv-logo">
                {mark}
              </h1>
            ) : (
              <Link href="/" className={`lv-logo ${focus}`}>
                {mark}
              </Link>
            )}
            <nav className="lv-nav lv-nav-right" aria-label={t("home.categoriesAria")}>
              <ul>{right.map(item)}</ul>
            </nav>
            <div className="lv-side lv-side-right">
              <Link href="/orders" aria-label={t("orders.title")} className={`lv-icon lv-wide ${focus}`}>
                <Person />
              </Link>
              <button type="button" onClick={() => setPanel("search")} aria-label={t("header.searchAria")} className={`lv-icon lv-phone ${focus}`}>
                <SearchIcon className="h-7 w-7" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={() => setPanel("cart")}
                aria-label={`${t("nav.cart")}${units ? `: ${t("cartBar.items").replace("{count}", String(units))}` : ""}`}
                className={`lv-icon ${focus}`}
              >
                <Bag />
                {units > 0 && <b aria-hidden>{units > 99 ? "99+" : units}</b>}
              </button>
            </div>
          </div>
          {panel === "search" && (
            <div className="lv-search">
              <div>
                <SearchInput autoFocus />
                <button type="button" onClick={close} aria-label={t("common.close")} className={`lv-icon ${focus}`}>
                  <CloseIcon className="h-5 w-5" strokeWidth={1.7} />
                </button>
              </div>
            </div>
          )}
        </div>
        {panel === "search" && <div className="lv-search-shade" onClick={close} />}
      </header>

      <LavhaDialog open={panel === "menu"} onClose={close} label={t("nav.menu")} place="left">
        <ul className="lv-menu">
          <li>
            <Link href="/catalog" onClick={close} className={focus}>
              {t("nav.catalog")}
            </Link>
          </li>
          {categories.map((c) => (
            <li key={c.id}>
              <Link href={categoryHref(c.id)} onClick={close} className={focus}>
                {c.name}
              </Link>
            </li>
          ))}
          <li>
            <Link href="/orders" onClick={close} className={focus}>
              <Person />
              {t("orders.title")}
            </Link>
          </li>
        </ul>
        <div className="lv-menu-small">
          <Link href="/cart" onClick={close} className={focus}>
            {t("nav.cart")}
          </Link>
          {call && phone && (
            <a href={call.href} className={`tabular-nums ${focus}`}>
              {phone}
            </a>
          )}
          <Language />
        </div>
        <Channels contacts={contacts} className="lv-menu-channels" />
      </LavhaDialog>

      <LavhaDialog open={panel === "cart"} onClose={close} label={t("cart.title")} title={t("cart.title")} place="right">
        <Cart open={panel === "cart"} leave={close} />
      </LavhaDialog>
    </>
  );
}

/** The cart in its panel: the lines with their counts, the sum, and the way to the order (the cart page). */
function Cart({ open, leave }: { open: boolean; leave: () => void }) {
  const { t } = useTranslations();
  const { format } = usePrice();
  const lines = useCart();
  const { total } = summarizeCart(lines);
  if (lines.length === 0) return <p className="lv-cart-empty">{t("cart.empty")}</p>;
  return (
    <>
      <ul className="lv-cart">
        {lines.map((l) => (
          <Line key={cartLineKey(l)} line={l} open={open} leave={leave} />
        ))}
      </ul>
      <div className="lv-cart-foot">
        {total !== null && (
          <p>
            <span>{t("cart.totalPrice")}</span>
            <span className="tabular-nums">{format(total)}</span>
          </p>
        )}
        <Link href="/cart" onClick={leave} className={`lv-btn lv-btn-dark ${focus}`}>
          {t("cart.checkout")}
        </Link>
      </div>
    </>
  );
}

function Line({ line, open, leave }: { line: CartLine; open: boolean; leave: () => void }) {
  const { t } = useTranslations();
  const { format } = usePrice();
  const [product, setProduct] = useState<StoreProduct | null | undefined>(undefined);
  useEffect(() => {
    if (!open || product) return;
    let live = true;
    void productDetail(line.id).then((p) => live && setProduct(p));
    return () => {
      live = false;
    };
  }, [open, product, line.id]);

  const variant = product ? cartVariant(product, line) : null;
  const image = variant?.image ?? product?.image ?? null;
  const price = variant?.price ?? (product ? toAmount(product.priceOut) : line.price);
  const max = product ? stockOf(variant ? variant.quantity : product.quantity, product.preorder).max : Infinity;
  const words = choicesText(line.options ?? variant?.options);
  const name = product?.name ?? "";
  const set = (qty: number) => setLineQty(line.id, qty, price, line.options);
  return (
    <li>
      <Link href={`/products/${product?.id ?? line.id}`} onClick={leave} tabIndex={-1} aria-hidden className="lv-line-photo">
        {image && <img src={image} alt="" />}
      </Link>
      <div>
        <Link href={`/products/${product?.id ?? line.id}`} onClick={leave} className={focus}>
          {product === null ? t("product.notFoundTitle") : name}
        </Link>
        {words && <small>{words}</small>}
        <div className="lv-line-row">
          <div role="group" aria-label={`${t("cart.quantity")}: ${name}`} className="lv-qty">
            <button type="button" onClick={() => set(line.qty - 1)} aria-label={`${t("cart.decrease")}: ${name}`} className={focus}>
              <MinusIcon className="h-3 w-3" strokeWidth={2} />
            </button>
            <span className="tabular-nums">
              {line.qty}
              {isWeighed(product?.quantityType) ? ` ${t("common.unitKg")}` : ""}
            </span>
            <button type="button" disabled={line.qty >= max || product === null} onClick={() => set(line.qty + 1)} aria-label={`${t("cart.increase")}: ${name}`} className={focus}>
              <PlusIcon className="h-3 w-3" strokeWidth={2} />
            </button>
          </div>
          {price !== undefined && product !== null && <span className="tabular-nums">{format(price * line.qty)}</span>}
        </div>
      </div>
    </li>
  );
}

/** A footer column; on a phone its title folds it. */
function Fold({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="lv-fold" data-open={open || undefined}>
      <h2>
        <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className={focus}>
          {title}
          <ChevronDownIcon className="h-3.5 w-3.5" strokeWidth={2} />
        </button>
        <span>{title}</span>
      </h2>
      <div>
        <div>{children}</div>
      </div>
    </div>
  );
}

export function LavhaFooter({ store }: { store?: StoreInfo | null }) {
  const { t } = useTranslations();
  const info = useStoreInfo(store);
  const categories = useCategories();
  const contacts = storeContacts(info);
  const call = contacts.find((c) => c.key === "phone");
  const phone = info?.contacts?.phone?.trim() ? formatPhone(info.contacts.phone) : null;
  const f = info ? normalizeFulfillment(info) : null;
  const pickup = f?.pickupEnabled ? [f.pickupBranchName, f.pickupAddress].filter(Boolean).join(", ") : "";
  const links = (list: { href: string; label: string }[]) => (
    <ul>
      {list.map((l) => (
        <li key={l.href}>
          <Link href={l.href} className={focus}>
            {l.label}
          </Link>
        </li>
      ))}
    </ul>
  );
  return (
    <footer className="lv-foot">
      <div className="lv-foot-in">
        {categories.length > 0 && <Fold title={t("home.categories")}>{links(categories.slice(0, 6).map((c) => ({ href: categoryHref(c.id), label: c.name })))}</Fold>}
        <Fold title={t("nav.menu")}>
          {links([
            { href: "/", label: t("nav.home") },
            { href: "/catalog", label: t("nav.catalog") },
            { href: "/orders", label: t("orders.title") },
            { href: "/cart", label: t("nav.cart") },
          ])}
        </Fold>
        {pickup && (
          <Fold title={t("home.pickup")}>
            <p>{pickup}</p>
          </Fold>
        )}
        {contacts.length > 0 && (
          <Fold title={t("home.contactsAria")}>
            {call && phone && (
              <a href={call.href} className={`lv-foot-call tabular-nums ${focus}`}>
                {phone}
              </a>
            )}
            <Channels contacts={contacts} className="lv-foot-channels" />
          </Fold>
        )}
      </div>
      <p className="lv-foot-credit">
        <a href={platformCreditUrl(info?.slug)} target="_blank" rel="noopener noreferrer" className={focus}>
          <CreditWords />
        </a>
      </p>
    </footer>
  );
}

"use client";

import Link from "@/app/components/ShopLink";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import { summarizeCart, useCart } from "@/lib/cart-store";
import { useInkLogo } from "@/lib/ink-logo";
import { platformCreditUrl } from "@/lib/platform-credit";
import { loadImage, readable } from "@/lib/readable-image";
import { pagePreview } from "@/lib/theme-preview";
import { formatPhone, toAmount } from "@/lib/format";
import { placeOf } from "@/lib/sample-place";
import { getStoreProducts, type StoreCategory, type StoreInfo, type StoreProduct } from "@/lib/store-api";
import { useStoreInfo } from "@/lib/use-store-info";
import { STORE_HERO_ID } from "../../MobileHeader";
import { CreditWords } from "../../PlatformCredit";
import { SearchInput } from "../../SearchInput";
import { ShopMark, isLogoOnly } from "../../ShopMark";
import { BagIcon, ChevronDownIcon, ChevronRightIcon, InstagramIcon, ReceiptIcon, SearchIcon, TelegramIcon } from "../../icons/ShopIcons";
import { PhoneIcon, StoreIcon } from "../../icons/DeliveryIcons";
import { usePrice } from "@/hooks/usePrice";
import { getStoreSlugClient } from "@/lib/store-slug";
import { CategoryPhoto, categoryHref, focus, useShopFace } from "../parts";
import { CartSheet, Drawer, useCartSheet } from "./sado-cart";
import { LANGUAGE_NAMES, LANGUAGE_ORDER, useCategories } from "./javon-chrome";

// Sado's own frame around every page, after Shopify's Impact demo:
// - a dark strip where the ways of delivery run past;
// - the bar: the mark, the pages in bold in the middle, the tools on the right;
//   on a phone the menu and search, the mark in the middle, the bag. At the top
//   of the home page it lies see-through on the hero's ground; it leaves
//   with the hero and slides down again in the page's grey once the hero is past;
// - the menu from the left, the search from the top;
// - on the catalogue, a wide picture of the department and the others as tiles;
// - a white footer.
// Paint and movement: app/soha/sado.css.

const SCENES = new Map<string, Promise<boolean>>();

/** A photo of a place, dark or varied up to its edges; not goods on a plain light or see-through ground. */
async function isScene(src: string): Promise<boolean> {
  const img = await loadImage(readable(src, 128));
  const side = 48;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = side;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return false;
  ctx.drawImage(img, 0, 0, side, side);
  const { data } = ctx.getImageData(0, 0, side, side);
  const light: number[] = [];
  let blank = 0;
  const look = (x: number, y: number) => {
    const i = (y * side + x) * 4;
    if (data[i + 3] < 200 || Math.min(data[i], data[i + 1], data[i + 2]) > 235) blank++;
    light.push(0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2]);
  };
  // Not the lower edge: goods and their shadow often stand on it.
  for (let k = 1; k < side - 1; k++) {
    look(k, 1);
    look(1, k);
    look(side - 2, k);
  }
  if (blank > light.length * 0.3) return false;
  const mean = light.reduce((a, b) => a + b, 0) / light.length;
  const spread = Math.sqrt(light.reduce((a, b) => a + (b - mean) ** 2, 0) / light.length);
  return mean < 120 || spread > 12;
}

/**
 * A photo in a tile or a poster. As in the demo, a scene fills the tile with
 * the name in white on it, and goods on white stand above a dark name. The
 * mark before the photo tells sado.css which one it is; unknown is goods.
 */
export function SadoPhoto({ src, fit, className = "sado-zoom" }: { src: string | null; fit?: "contain"; className?: string }) {
  const [scene, setScene] = useState<string | null>(null);
  useEffect(() => {
    if (!src) return;
    let live = true;
    let known = SCENES.get(src);
    if (!known) {
      // On a slow line the small copy may fail once: two more tries, else the tile would stay plain.
      const again = (ms: number) => new Promise((done) => setTimeout(done, ms)).then(() => isScene(src));
      known = isScene(src)
        .catch(() => again(1500))
        .catch(() => again(6000))
        .catch(() => false);
      SCENES.set(src, known);
    }
    known.then((yes) => {
      if (live && yes) setScene(src);
    });
    return () => {
      live = false;
    };
  }, [src]);
  return (
    <>
      {src && scene === src && <i hidden data-scene />}
      <CategoryPhoto src={src} fit={scene === src ? "cover" : fit} className={className} />
    </>
  );
}

/** One text running sideways without an end; read out once. */
export function Running({ children, chars, perChar, speed, className }: { children: ReactNode; chars: number; perChar: number; speed: number; className: string }) {
  const row = useRef<HTMLDivElement>(null);
  // `speed` is px a second on a desktop, half of it on a phone, as in the demo:
  // the estimate below only holds until the text's real width is known.
  useEffect(() => {
    const first = row.current?.firstElementChild;
    if (!first) return;
    const seen = new ResizeObserver(() => {
      const width = first.getBoundingClientRect().width;
      if (width > 0) row.current?.style.setProperty("--run", `${(width / (window.innerWidth < 700 ? speed / 2 : speed)).toFixed(1)}s`);
    });
    seen.observe(first);
    return () => seen.disconnect();
  }, [speed]);
  // Enough copies to fill the widest window whatever the text's length.
  const copies = Math.min(14, Math.max(2, Math.ceil(2800 / (chars * perChar)) + 1));
  return (
    <div ref={row} className={`sado-run ${className}`} style={{ "--run": `${Math.max(6, Math.round((chars * perChar) / speed))}s` } as CSSProperties}>
      {Array.from({ length: copies }, (_, i) => (
        <span key={i} aria-hidden={i > 0 || undefined}>
          {children}
        </span>
      ))}
    </div>
  );
}

function News({ info }: { info: StoreInfo | null }) {
  const { facts, tagline } = useShopFace(info);
  const items = [...facts.map((f) => (f.detail ? `${f.label}: ${f.detail}` : f.label)), ...(tagline && tagline.length <= 60 ? [tagline] : [])];
  if (items.length === 0) return null;
  return (
    <div className="sado-news">
      <Running chars={items.join("").length + items.length * 24} perChar={6} speed={78} className="sado-news-run">
        {[...new Set(items)].map((x) => (
          <span key={x} className="sado-news-item">
            {x}
          </span>
        ))}
      </Running>
    </div>
  );
}

function Languages({ className }: { className: string }) {
  const { t, locale, setLocale } = useTranslations();
  return (
    <div role="group" aria-label={t("common.selectLanguage")} className={className}>
      {LANGUAGE_ORDER.map((l) => (
        <button key={l} type="button" aria-pressed={l === locale} onClick={() => setLocale(l)} className={focus}>
          {LANGUAGE_NAMES[l]}
        </button>
      ))}
    </div>
  );
}

/** The banner's own product, on glass in its corner: the department's most ordered. Wide windows only. */
function Featured({ category }: { category: string | null }) {
  const { t } = useTranslations();
  const { format } = usePrice();
  const [pick, setPick] = useState<StoreProduct | null>(null);
  useEffect(() => {
    if (pagePreview() || !window.matchMedia("(min-width: 1024px)").matches) return;
    const stop = new AbortController();
    getStoreProducts({ category: category ?? undefined, limit: 24, slug: getStoreSlugClient(), signal: stop.signal })
      .then(({ products }) => setPick(products.find((p) => p.popular && p.image && toAmount(p.priceOut) > 0) ?? null))
      .catch(() => {});
    return () => stop.abort();
  }, [category]);
  if (!pick) return null;
  return (
    <Link href={`/products/${pick.id}`} className={`sado-featured ${focus}`}>
      <small>{t("product.badgePopular")}</small>
      <span>
        <CategoryPhoto src={pick.image} fit="contain" className="sado-featured-photo" />
        <span className="min-w-0">
          <strong className="line-clamp-2 break-words">{pick.name}</strong>
          <span>{format(Math.round(toAmount(pick.priceOut)))}</span>
        </span>
      </span>
    </Link>
  );
}

/** Where to find the shop: under every page, over the footer. On a phone one at a time, with dots, as in the demo. */
export function SadoContacts({ info }: { info: StoreInfo | null }) {
  const { t } = useTranslations();
  const { contacts } = useShopFace(info);
  const list = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(0);
  if (contacts.length === 0) return null;
  const phone = info?.contacts?.phone?.trim();
  const pickup = Boolean(info?.fulfilment?.pickupEnabled && info.fulfilment.pickupAddress);
  const count = contacts.length + (pickup ? 1 : 0);
  return (
    <section aria-label={t("home.contactsAria")} className="sado-sec">
      <ul ref={list} className="sado-icons no-scrollbar" onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}>
        {pickup && (
          <li>
            <div>
              <StoreIcon className="h-6 w-6" />
              <strong>{t("home.pickup")}</strong>
              <span className="break-words">{info?.fulfilment?.pickupAddress}</span>
            </div>
          </li>
        )}
        {contacts.map((c) => (
          <li key={c.key}>
            <a href={c.href} {...(c.key === "phone" ? {} : { target: "_blank", rel: "noopener noreferrer" })} className={focus}>
              {c.key === "phone" ? <PhoneIcon className="h-6 w-6" /> : c.key === "instagram" ? <InstagramIcon className="h-6 w-6" /> : <TelegramIcon className="h-6 w-6" />}
              <strong>{c.key === "phone" ? t("home.call") : c.key === "instagram" ? "Instagram" : "Telegram"}</strong>
              <span className="break-words tabular-nums">{c.key === "phone" && phone ? formatPhone(phone) : t("product.askSeller")}</span>
            </a>
          </li>
        ))}
      </ul>
      {count > 1 && (
        <div aria-hidden className="sado-icons-dots">
          {Array.from({ length: count }, (_, i) => (
            <button key={i} type="button" tabIndex={-1} data-on={i === at || undefined} onClick={() => list.current?.scrollTo({ left: i * list.current.clientWidth, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })} />
          ))}
        </div>
      )}
    </section>
  );
}

/**
 * The top of the catalogue: the department's photo from edge to edge under its
 * name, then the other departments as small tiles. The page's own title stays
 * for assistive tech (sado.css hides it from sight), so this one is a paragraph.
 */
function CatalogTop({ info, categories }: { info: StoreInfo | null; categories: StoreCategory[] }) {
  const { t } = useTranslations();
  const query = useSearchParams();
  const face = useShopFace(info);
  const current = query.get("category");
  const here = categories.find((c) => c.id === current) ?? null;
  if (query.get("q") || categories.length === 0) return null;
  const photo = here ? here.image : placeOf(info, "catalog", face.cover.url ?? null);
  return (
    <>
      <div className="sado-cat" data-photo={photo ? (here ? "goods" : "cover") : undefined}>
        {photo && (here ? <SadoPhoto key={photo} src={photo} className="sado-cat-img" /> : <CategoryPhoto key={photo} src={photo} className="sado-cat-img" />)}
        <div className="sado-cat-words">
          <p aria-hidden className="line-clamp-2 break-words">
            {here ? here.name : t("catalog.title")}
          </p>
          {face.tagline && !here && <span className="line-clamp-3 break-words">{face.tagline}</span>}
        </div>
        <Featured key={current ?? ""} category={here?.id ?? null} />
      </div>
      <ul aria-label={t("home.categories")} className="sado-subs no-scrollbar">
        {here && (
          <li>
            <Link href="/catalog" className={`sado-sub-tile ${focus}`} data-all>
              <span>{t("home.wholeCatalog")}</span>
            </Link>
          </li>
        )}
        {categories
          .filter((c) => c.id !== current)
          .map((c) => (
            <li key={c.id}>
              <Link href={categoryHref(c.id)} className={`sado-sub-tile ${focus}`}>
                <SadoPhoto src={c.image} />
                <span className="sado-sub-name">
                  <span className="line-clamp-2 break-words">{c.name}</span>
                  <i aria-hidden className="sado-arrow">
                    <ChevronRightIcon className="h-3 w-3" strokeWidth={3} />
                  </i>
                </span>
              </Link>
            </li>
          ))}
      </ul>
    </>
  );
}

export function SadoBar({ store, home = false }: { store?: StoreInfo | null; home?: boolean }) {
  const { t, locale } = useTranslations();
  const info = useStoreInfo(store);
  const categories = useCategories();
  const units = summarizeCart(useCart()).units;
  const pathname = usePathname();
  const [panel, setPanel] = useState<"menu" | "search" | null>(null);
  // "top": on the hero's ground, scrolling with it; "on": the page's grey; "in": the same, just slid in.
  const [state, setState] = useState<"top" | "on" | "in">(home ? "top" : "on");
  const bar = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!home) return;
    const update = () => {
      const hero = document.getElementById(STORE_HERO_ID);
      const over = Boolean(hero) && hero!.getBoundingClientRect().bottom > (bar.current?.offsetHeight ?? 94);
      setState((was) => (over ? "top" : was === "top" ? (window.scrollY > 0 ? "in" : "on") : was));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [home]);

  const name = info?.name ?? null;
  const inkLogo = useInkLogo(isLogoOnly(info) ? info?.logo : null);
  const mark = name && <ShopMark info={info} logoClassName="sado-logo-img" className="sado-wordmark" />;
  const close = () => setPanel(null);
  const sheet = useCartSheet(pathname);

  return (
    <>
      <News info={info} />
      <header ref={bar} data-state={state} data-home={home || undefined} data-ink-logo={inkLogo || undefined} className="sado-bar">
        <div className="sado-barin">
          <div className="sado-bar-start">
            <button type="button" onClick={() => setPanel("menu")} aria-label={t("nav.menu")} className={`sado-icon ${focus}`}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden className="h-[22px] w-[22px]">
                <path d="M2 6h20M2 12h20M2 18h20" />
              </svg>
            </button>
            <button type="button" onClick={() => setPanel("search")} aria-label={t("header.searchAria")} className={`sado-icon ${focus}`}>
              <SearchIcon className="h-[22px] w-[22px]" strokeWidth={2} />
            </button>
          </div>
          {home ? (
            <h1 id="store-title" className="sado-logo">
              {mark}
            </h1>
          ) : (
            <Link href="/" className={`sado-logo ${focus}`}>
              {mark}
            </Link>
          )}
          <nav className="sado-nav" aria-label={t("nav.mainNav")}>
            <div className="sado-drop">
              <Link href="/catalog" className={focus}>
                {t("nav.catalog")}
                {categories.length > 0 && <ChevronDownIcon className="h-3 w-3" strokeWidth={3} />}
              </Link>
              {categories.length > 0 && (
                <ul className="sado-drop-list">
                  {categories.slice(0, 12).map((c) => (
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
              <Link key={c.id} href={categoryHref(c.id)} className={`truncate ${focus}`}>
                {c.name}
              </Link>
            ))}
          </nav>
          <div className="sado-tools">
            <div className="sado-drop sado-wide">
              <button type="button" aria-label={t("common.selectLanguage")} aria-haspopup="true" className={focus}>
                {locale.toUpperCase()}
                <ChevronDownIcon className="h-3 w-3" strokeWidth={3} />
              </button>
              <Languages className="sado-drop-list" />
            </div>
            <button type="button" onClick={() => setPanel("search")} aria-label={t("header.searchAria")} className={`sado-icon sado-wide ${focus}`}>
              <SearchIcon className="h-[22px] w-[22px]" strokeWidth={2} />
            </button>
            <Link href="/orders" aria-label={t("nav.orders")} className={`sado-icon sado-wide ${focus}`}>
              <ReceiptIcon className="h-[22px] w-[22px]" strokeWidth={2} />
            </Link>
            <Link
              href="/cart"
              onClick={(e) => {
                // A plain press opens the sheet; on the cart page, or for a new tab, it is a link.
                if (pathname === "/cart" || e.metaKey || e.ctrlKey || e.shiftKey) return;
                e.preventDefault();
                sheet.ask();
              }}
              aria-label={`${t("nav.cart")}${units ? `: ${t("cartBar.items").replace("{count}", String(units))}` : ""}`}
              className={`sado-icon ${focus}`}
            >
              <BagIcon className="h-[22px] w-[22px]" strokeWidth={2} />
              {units > 0 && (
                <b key={units} aria-hidden>
                  {units > 99 ? "99+" : units}
                </b>
              )}
            </Link>
          </div>
        </div>
      </header>

      {pathname === "/catalog" && (
        <Suspense fallback={null}>
          <CatalogTop info={info} categories={categories} />
        </Suspense>
      )}

      <CartSheet info={info} open={sheet.open} onClose={sheet.close} />

      <Drawer open={panel === "menu"} onClose={close} title={t("nav.menu")} side="left">
        <nav aria-label={t("nav.menu")} className="sado-menu">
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
          <Link href="/cart" onClick={close} className={focus}>
            {t("nav.cart")}
          </Link>
        </nav>
        <Languages className="sado-menu-languages" />
      </Drawer>

      <Drawer open={panel === "search"} onClose={close} title={t("nav.search")} side="top">
        <SearchInput autoFocus />
        {categories.length > 0 && (
          <nav aria-labelledby="sado-search-sections" className="sado-search-sections">
            <p id="sado-search-sections">{t("home.categories")}</p>
            {categories.slice(0, 6).map((c) => (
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

export function SadoFooter({ store }: { store?: StoreInfo | null }) {
  const { t } = useTranslations();
  const info = useStoreInfo(store);
  const categories = useCategories();
  const face = useShopFace(info);
  const social = face.contacts.filter((c) => c.key !== "phone");
  const tel = face.contacts.find((c) => c.key === "phone");
  const phone = info?.contacts?.phone?.trim() || null;
  const address = info?.fulfilment?.pickupEnabled ? info.fulfilment.pickupAddress : null;
  const name = info?.name ?? null;
  const pathname = usePathname();
  return (
    <>
      {pathname !== "/" && (
        <div className="sado-contacts">
          <SadoContacts info={info} />
        </div>
      )}
      <footer className="sado-footer">
        <div className="sado-foot">
          <div className="sado-foot-brand">
            <Link href="/" className={`sado-logo ${focus}`}>
              {name && <ShopMark info={info} logoClassName="sado-logo-img" className="sado-wordmark" />}
            </Link>
            {face.tagline && <p className="break-words">{face.tagline}</p>}
            {social.length > 0 && (
              <div className="sado-foot-social">
                {social.map((c) => (
                  <a key={c.key} href={c.href} target="_blank" rel="noopener noreferrer" aria-label={c.key === "instagram" ? "Instagram" : "Telegram"} className={focus}>
                    {c.key === "instagram" ? <InstagramIcon className="h-6 w-6" /> : <TelegramIcon className="h-6 w-6" />}
                  </a>
                ))}
              </div>
            )}
          </div>
          <div className="sado-foot-col">
            <strong>{t("nav.catalog")}</strong>
            <Link href="/catalog" className={focus}>
              {t("home.wholeCatalog")}
            </Link>
            {categories.slice(0, 5).map((c) => (
              <Link key={c.id} href={categoryHref(c.id)} className={focus}>
                {c.name}
              </Link>
            ))}
          </div>
          <div className="sado-foot-col">
            <strong>{t("nav.menu")}</strong>
            <Link href="/orders" className={focus}>
              {t("nav.orders")}
            </Link>
            <Link href="/cart" className={focus}>
              {t("nav.cart")}
            </Link>
            {phone && tel && (
              <a href={tel.href} className={`tabular-nums ${focus}`}>
                {formatPhone(phone)}
              </a>
            )}
            {address && <p className="break-words">{address}</p>}
          </div>
        </div>
        <div className="sado-foot-legal">
          {name && (
            <small>
              © {new Date().getFullYear()}, {name}
            </small>
          )}
          <a href={platformCreditUrl(info?.slug)} target="_blank" rel="noopener noreferrer" className={focus}>
            <CreditWords />
          </a>
        </div>
      </footer>
    </>
  );
}

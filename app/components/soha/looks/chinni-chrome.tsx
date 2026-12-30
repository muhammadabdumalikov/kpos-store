"use client";

import dynamic from "next/dynamic";
import Link from "@/app/components/ShopLink";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import { getCart, summarizeCart, useCart } from "@/lib/cart-store";
import { formatPhone } from "@/lib/format";
import { normalizeFulfillment } from "@/lib/fulfillment";
import { platformCreditUrl } from "@/lib/platform-credit";
import type { StoreInfo } from "@/lib/store-api";
import { storeContacts } from "@/lib/store-contacts";
import { sectionOf } from "@/lib/theme-sections";
import { useStoreInfo } from "@/lib/use-store-info";
import { CreditWords } from "../../PlatformCredit";
import { SearchInput } from "../../SearchInput";
import { ShopMark } from "../../ShopMark";
import { ArrowRightIcon, BagIcon, ChevronDownIcon, InstagramIcon, PlusIcon, SearchIcon, TelegramIcon } from "../../icons/ShopIcons";
import { CategoryPhoto, categoryHref, focus, useDeliveryLine } from "../parts";
import { Panel } from "./chinni-bits";
import { ChinniCart } from "./chinni-cart";
import { bringsCart } from "./chinni-pages";
import { LANGUAGE_NAMES, LANGUAGE_ORDER, useCategories } from "./javon-chrome";

// Chinni's own frame, after Gathergoods (the owner's pick of 2026-12-28): a
// green strip with the delivery terms that scrolls away, a cream bar with the
// pages on the left, the shop's mark in the middle and the cart on the right,
// a wide menu that opens under it, and a brown footer with the mark set large.
// Paint: app/soha/chinni.css.

const ChinniGallery = dynamic(() => import("./chinni-tale").then((m) => m.ChinniGallery));

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden className="h-6 w-6">
      <path d="M3 6.5h18M3 12h18M3 17.5h18" />
    </svg>
  );
}

export function ChinniBar({ store, home = false }: { store?: StoreInfo | null; home?: boolean }) {
  const { t, locale, setLocale } = useTranslations();
  const info = useStoreInfo(store);
  const categories = useCategories();
  const delivery = useDeliveryLine(info);
  const units = summarizeCart(useCart()).units;
  const [panel, setPanel] = useState<"menu" | "search" | "cart" | null>(null);
  const [mega, setMega] = useState(false);
  const [langs, setLangs] = useState(false);
  const [moved, setMoved] = useState(false);
  const bar = useRef<HTMLElement>(null);

  useEffect(() => {
    const update = () => setMoved((bar.current?.getBoundingClientRect().top ?? 1) <= 0 && window.scrollY > 2);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  // What a press adds brings the cart in from the right. The cart also changes
  // when the page wakes up or in another tab: only a press counts.
  useEffect(() => {
    let pressed: Element | null = null;
    let lines = 0;
    const press = (e: MouseEvent) => {
      pressed = e.target instanceof Element ? e.target : null;
      lines = getCart().length;
      setTimeout(() => (pressed = null));
    };
    const changed = () => {
      if (bringsCart(pressed, lines)) setPanel("cart");
    };
    document.addEventListener("click", press, true);
    window.addEventListener("kpos:cart", changed);
    return () => {
      document.removeEventListener("click", press, true);
      window.removeEventListener("kpos:cart", changed);
    };
  }, []);

  // Escape or a press elsewhere shuts what is open.
  useEffect(() => {
    if (!langs && !mega) return;
    const shut = (e: PointerEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key !== "Escape" : (e.target as Element).closest("[data-chinni-pop]")) return;
      setLangs(false);
      setMega(false);
    };
    document.addEventListener("pointerdown", shut);
    document.addEventListener("keydown", shut);
    return () => {
      document.removeEventListener("pointerdown", shut);
      document.removeEventListener("keydown", shut);
    };
  }, [langs, mega]);

  const name = info?.name ?? null;
  const contacts = storeContacts(info);
  const phone = info?.contacts?.phone?.trim() || null;
  const tel = contacts.find((c) => c.key === "phone");
  const telegram = contacts.find((c) => c.key === "telegram");
  const mark = name && <ShopMark info={info} logoClassName="chinni-logo-img" className="chinni-wordmark" />;
  const count = units > 99 ? "99+" : String(units);
  const close = () => setPanel(null);
  const cartLabel = `${t("nav.cart")}${units ? `: ${t("cartBar.items").replace("{count}", String(units))}` : ""}`;
  const pictured = categories.filter((c) => c.image).slice(0, 2);

  return (
    <>
      <div className="chinni-strip top-cap">
        <div className="chinni-strip-in">
          <div className="chinni-strip-side">
            {tel && phone && (
              <a href={tel.href} className={focus}>
                {formatPhone(phone)}
              </a>
            )}
            {telegram && (
              <a href={telegram.href} target="_blank" rel="noopener noreferrer" className={focus}>
                Telegram
              </a>
            )}
          </div>
          <p className="chinni-strip-line">{delivery ?? name}</p>
          <div className="chinni-strip-side chinni-langs" data-chinni-pop>
            <button type="button" onClick={() => setLangs((v) => !v)} aria-expanded={langs} aria-label={t("common.selectLanguage")} className={focus}>
              {LANGUAGE_NAMES[locale]}
              <ChevronDownIcon className="h-4 w-4" strokeWidth={2} />
            </button>
            {langs && (
              <div className="chinni-langlist">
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
        </div>
      </div>

      <header ref={bar} className="chinni-bar" data-home={home || undefined} data-moved={moved || mega || undefined}>
        <div className="chinni-bar-in">
          <button type="button" onClick={() => setPanel("menu")} aria-label={t("nav.menu")} className={`chinni-tool chinni-burger ${focus}`}>
            <MenuIcon />
          </button>
          <nav className="chinni-nav" aria-label={t("nav.mainNav")}>
            {categories.length > 0 ? (
              <div
                data-chinni-pop
                className="chinni-mega-host"
                onPointerEnter={(e) => e.pointerType === "mouse" && setMega(true)}
                onPointerLeave={(e) => e.pointerType === "mouse" && setMega(false)}
                onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setMega(false)}
              >
                <button type="button" aria-expanded={mega} onClick={(e) => setMega(e.detail === 0 ? !mega : true)} className={focus}>
                  <span className="chinni-under">{t("nav.catalog")}</span>
                  <ChevronDownIcon className="h-4 w-4" strokeWidth={1.8} />
                </button>
                {mega && (
                  <>
                    <div className="chinni-dim" aria-hidden onPointerEnter={() => setMega(false)} />
                    <div className="chinni-mega" onClick={(e) => (e.target as Element).closest("a") && setMega(false)}>
                      <div className="chinni-mega-lead">
                        <Link href="/catalog" className={focus}>
                          <span className="chinni-under">{t("home.allProducts")}</span>
                        </Link>
                        <Link href="/orders" className={focus}>
                          <span className="chinni-under">{t("nav.orders")}</span>
                        </Link>
                      </div>
                      <div className="chinni-mega-list">
                        <p>{t("home.categories")}</p>
                        <ul>
                          {categories.slice(0, 12).map((c) => (
                            <li key={c.id}>
                              <Link href={categoryHref(c.id)} className={focus}>
                                <span className="chinni-under">{c.name}</span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                      {pictured.map((c) => (
                        <Link key={c.id} href={categoryHref(c.id)} className={`chinni-mega-card ${focus}`}>
                          <span className="chinni-zoom">
                            <CategoryPhoto src={c.image} className="h-full w-full" />
                          </span>
                          <span className="chinni-mega-name">
                            {c.name}
                            <span className="chinni-mega-go" aria-hidden>
                              <ArrowRightIcon className="h-4 w-4" strokeWidth={1.4} />
                            </span>
                          </span>
                        </Link>
                      ))}
                    </div>
                  </>
                )}
              </div>
            ) : (
              <Link href="/catalog" className={focus}>
                <span className="chinni-under">{t("nav.catalog")}</span>
              </Link>
            )}
            {categories.slice(0, 3).map((c) => (
              <Link key={c.id} href={categoryHref(c.id)} className={`chinni-nav-cat ${focus}`}>
                <span className="chinni-under">{c.name}</span>
              </Link>
            ))}
          </nav>
          {home ? (
            <h1 id="store-title" className="chinni-logo">
              {mark}
            </h1>
          ) : (
            <Link href="/" className={`chinni-logo ${focus}`}>
              {mark}
            </Link>
          )}
          <div className="chinni-tools">
            <button type="button" onClick={() => setPanel("search")} aria-label={t("header.searchAria")} className={`chinni-tool ${focus}`}>
              <SearchIcon className="h-6 w-6" strokeWidth={1.6} />
            </button>
            <Link href="/orders" className={`chinni-word ${focus}`}>
              <span className="chinni-under">{t("nav.orders")}</span>
            </Link>
            <Link
              href="/cart"
              aria-label={cartLabel}
              onClick={(e) => {
                if (window.location.pathname === "/cart" || e.metaKey || e.ctrlKey || e.shiftKey) return;
                e.preventDefault();
                setPanel("cart");
              }}
              className={`chinni-cart ${focus}`}
            >
              <span className="chinni-under chinni-cart-word">{t("nav.cart")}</span>
              <BagIcon className="chinni-cart-icon h-6 w-6" strokeWidth={1.6} />
              <b aria-hidden>{count}</b>
            </Link>
          </div>
        </div>
      </header>

      <Panel side="left" open={panel === "menu"} onClose={close} title={t("nav.menu")}>
        <nav className="chinni-menu" aria-label={t("nav.menu")}>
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
        <div className="chinni-menu-langs" role="group" aria-label={t("common.selectLanguage")}>
          {LANGUAGE_ORDER.map((l) => (
            <button key={l} type="button" aria-pressed={l === locale} onClick={() => setLocale(l)} className={focus}>
              {LANGUAGE_NAMES[l]}
            </button>
          ))}
        </div>
      </Panel>

      <Panel side="top" open={panel === "search"} onClose={close} title={t("nav.search")}>
        <div className="chinni-searchbox">
          <p>{t("nav.search")}</p>
          <SearchInput autoFocus />
        </div>
      </Panel>

      <ChinniCart open={panel === "cart"} onClose={close} info={info} />
    </>
  );
}

/** Back to the top, in a ring that fills as the page is read. */
function UpButton() {
  const { t } = useTranslations();
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const update = () => {
      const el = ref.current;
      if (!el) return;
      const room = document.documentElement.scrollHeight - window.innerHeight;
      el.style.setProperty("--read", String(room > 0 ? Math.min(1, window.scrollY / room) : 0));
      el.toggleAttribute("data-shown", window.scrollY > 500);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  return (
    <button
      ref={ref}
      type="button"
      aria-label={t("footer.up")}
      className={`chinni-up ${focus}`}
      onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
    >
      <svg viewBox="0 0 40 40" aria-hidden>
        <circle cx="20" cy="20" r="18.5" pathLength={1} />
      </svg>
      <ChevronDownIcon className="h-5 w-5 rotate-180" strokeWidth={1.6} />
    </button>
  );
}

/** One column of the footer; on a phone its title folds it. */
function FootGroup({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div data-open={open || undefined}>
      <h2>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={focus}>
          {title}
          <PlusIcon className="h-5 w-5" strokeWidth={1.6} />
        </button>
      </h2>
      {children}
    </div>
  );
}

export function ChinniFooter({ store }: { store?: StoreInfo | null }) {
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
  const tagline = info?.tagline?.trim() || null;
  const link = `chinni-foot-link ${focus}`;

  return (
    <footer className="chinni-footer">
      <div className="chinni-foot-top">
        <div className="chinni-foot-brand">
          <Link href="/" className={`chinni-foot-logo ${focus}`}>
            {name && <ShopMark info={info} logoClassName="chinni-foot-img" className="chinni-foot-name" />}
          </Link>
          {tagline && <p className="chinni-foot-line">{tagline}</p>}
        </div>
        <div className="chinni-foot-cols">
          {categories.length > 0 && (
            <FootGroup title={t("home.categories")}>
              {categories.slice(0, 5).map((c) => (
                <Link key={c.id} href={categoryHref(c.id)} className={link}>
                  <span className="chinni-under">{c.name}</span>
                </Link>
              ))}
            </FootGroup>
          )}
          <FootGroup title={t("nav.menu")}>
            <Link href="/catalog" className={link}>
              <span className="chinni-under">{t("nav.catalog")}</span>
            </Link>
            <Link href="/orders" className={link}>
              <span className="chinni-under">{t("nav.orders")}</span>
            </Link>
            <Link href="/cart" className={link}>
              <span className="chinni-under">{t("nav.cart")}</span>
            </Link>
          </FootGroup>
          {((tel && phone) || pickup) && (
            <FootGroup title={t("home.about")}>
              {tel && phone && (
                <a href={tel.href} className={link}>
                  <span className="chinni-under">{formatPhone(phone)}</span>
                </a>
              )}
              {pickup && <p className="chinni-foot-address">{pickup}</p>}
            </FootGroup>
          )}
        </div>
      </div>
      <div className="chinni-foot-end">
        <small>
          © {new Date().getFullYear()} {name}
        </small>
        <a href={platformCreditUrl(info?.slug)} target="_blank" rel="noopener noreferrer" className={`chinni-foot-credit ${focus}`}>
          <CreditWords />
        </a>
        {social.length > 0 && (
          <div className="chinni-foot-social">
            {social.map((c) => (
              <a key={c.key} href={c.href} target="_blank" rel="noopener noreferrer" aria-label={c.key === "instagram" ? "Instagram" : "Telegram"} className={focus}>
                {c.key === "instagram" ? <InstagramIcon className="h-5 w-5" /> : <TelegramIcon className="h-5 w-5" />}
              </a>
            ))}
          </div>
        )}
      </div>
      {sectionOf(info, "gallery") && <ChinniGallery info={info} />}
      <UpButton />
    </footer>
  );
}

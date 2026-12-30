"use client";

import Link from "@/app/components/ShopLink";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useSohaLook } from "@/context/StoreThemeContext";
import { useCategoryNames } from "@/hooks/useCategoryNames";
import { useTranslations } from "@/hooks/useTranslations";
import { locales, type Locale } from "@/i18n/config";
import { summarizeCart, useCart } from "@/lib/cart-store";
import { normalizeFulfillment } from "@/lib/fulfillment";
import { useInkLogo } from "@/lib/ink-logo";
import { platformCreditUrl } from "@/lib/platform-credit";
import { apiBase, getStoreProducts, type StoreCategory, type StoreInfo } from "@/lib/store-api";
import { storeContacts } from "@/lib/store-contacts";
import { getStoreSlugClient } from "@/lib/store-slug";
import { pagePreview } from "@/lib/theme-preview";
import { useStoreInfo } from "@/lib/use-store-info";
import { STORE_HERO_ID } from "../../MobileHeader";
import { CreditWords } from "../../PlatformCredit";
import { SearchInput } from "../../SearchInput";
import { ShopMark, isLogoOnly } from "../../ShopMark";
import { useDeliveryLine } from "../../shop-facts";
import { BagIcon, ChevronDownIcon, CloseIcon, SearchIcon } from "../../icons/ShopIcons";
import { DEALS_HREF, categoryHref, focus } from "../parts";

// Javon's own frame around every page, in place of the storefront's header,
// bottom tab bar, cart bar and footer:
// - one bar on top: the shop's mark, the catalogue and the shop's first
//   categories in the middle, the language, search and the bag on
//   the right; on a phone a menu button before the mark and only search and
//   the bag after it. On the home page it lies over the hero, where the name
//   itself stands large, and turns black once the page moves. A `shopBar`
//   theme (Rasta) has it as an ordinary shop's bar instead: lib/soha-looks;
//   a `rows` theme (Qator) has a bar and a menu of its own, qator-chrome.tsx;
// - the menu and the search as a panel from the right;
// - a footer with the shop's mark, phone and pickup address, its pages and
//   its social links.

/** The shop's categories for the bar and the menu, fetched once per page load. */
let categoriesJob: Promise<StoreCategory[]> | null = null;
export function useCategories(): StoreCategory[] {
  const [list, setList] = useState<StoreCategory[]>([]);
  useEffect(() => {
    let live = true;
    if (!categoriesJob) {
      const slug = getStoreSlugClient();
      const query = slug ? `?store=${encodeURIComponent(slug)}` : "";
      categoriesJob = fetch(`${apiBase()}/store/categories${query}`)
        .then((r) => (r.ok ? (r.json() as Promise<StoreCategory[]>) : []))
        .catch(() => []);
      const preview = pagePreview();
      if (preview) {
        // The owner's shop has no categories yet: the theme's sample ones.
        categoriesJob = categoriesJob.then(async (all) =>
          Array.isArray(all) && all.length > 0 ? all : (await import("@/lib/theme-samples")).categoriesOf(preview),
        );
      }
    }
    void categoriesJob.then((all) => live && setList(Array.isArray(all) ? all : []));
    return () => {
      live = false;
    };
  }, []);
  return useCategoryNames(list);
}

export const LANGUAGE_NAMES: Record<Locale, string> = { uz: "Oʻzbekcha", ru: "Русский", en: "English" };
/** The menu lists them the way the shop's shoppers read: Uzbek first. */
export const LANGUAGE_ORDER: Locale[] = ["uz", "ru", "en"].filter((l): l is Locale => (locales as readonly string[]).includes(l));

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.65} strokeLinecap="round" aria-hidden className="h-[22px] w-[22px]">
      <path d="M4 8.5h16M4 15.5h16" />
    </svg>
  );
}

/** A panel from the right over a blurred page: the menu or the search. */
function Panel({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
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
      className="javon-panel"
      aria-label={title}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="javon-panel-head">
        <h2>{title}</h2>
        <button type="button" onClick={onClose} aria-label={t("common.close")} className={`javon-icon ${focus}`}>
          <CloseIcon className="h-[22px] w-[22px]" strokeWidth={1.65} />
        </button>
      </div>
      {open && children}
    </dialog>
  );
}

/** Whether the shop has marked-down goods to lead to; asked once per page load, and only by a bar that shows the way. */
let dealsJob: Promise<boolean> | null = null;
export function useHasDeals(asked: boolean): boolean {
  const [has, setHas] = useState(false);
  useEffect(() => {
    if (!asked) return;
    let live = true;
    dealsJob ??= getStoreProducts({ sale: true, limit: 1, slug: getStoreSlugClient() })
      // A backend that predates the filter answers with everything.
      .then((r) => r.products.some((p) => Boolean(p.oldPrice)))
      .catch(() => false);
    void dealsJob.then((v) => live && setHas(v));
    return () => {
      live = false;
    };
  }, [asked]);
  return has;
}

export function JavonBar({ store, home = false }: { store?: StoreInfo | null; home?: boolean }) {
  const { t, locale, setLocale } = useTranslations();
  const info = useStoreInfo(store);
  const categories = useCategories();
  const units = summarizeCart(useCart()).units;
  const [panel, setPanel] = useState<"menu" | "search" | null>(null);
  const [langs, setLangs] = useState(false);
  // Over the hero: see-through; smoked once the page moves; the page's black past it.
  const [over, setOver] = useState(home);
  const [smoked, setSmoked] = useState(false);
  const bar = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!home) return;
    const update = () => {
      const hero = document.getElementById(STORE_HERO_ID);
      const height = bar.current?.offsetHeight ?? 66;
      setOver(Boolean(hero) && hero!.getBoundingClientRect().bottom > height);
      setSmoked(window.scrollY > 30);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [home]);

  useEffect(() => {
    if (!langs) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !(e.target as Element).closest(".javon-language")) setLangs(false);
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", close);
    };
  }, [langs]);

  const name = info?.name ?? null;
  const inkLogo = useInkLogo(isLogoOnly(info) ? info?.logo : null);
  const mark = <ShopMark info={info} logoClassName="javon-logo-img" className="javon-wordmark" />;
  const look = useSohaLook();
  const shopBar = look?.shopBar === true;
  const terms = useDeliveryLine(info);
  const deals = useHasDeals(look?.deals === true);
  // A shop bar cuts the row where it ends (its CSS); the menu has them all.
  const top = categories.slice(0, shopBar ? 8 : 3);
  const close = () => setPanel(null);
  const count = units > 99 ? "99+" : String(units);

  return (
    <>
      {shopBar && home && terms && <p className="javon-strip">{terms}</p>}
      <header
        ref={bar}
        data-over={(home && over) || undefined}
        data-smoked={(home && over && smoked) || undefined}
        data-home={home || undefined}
        data-ink-logo={inkLogo || undefined}
        data-dark={(home && over && !smoked) || undefined}
        className="javon-bar top-cap"
      >
        <div className="javon-barin">
          <button type="button" onClick={() => setPanel("menu")} aria-label={t("nav.menu")} className={`javon-icon javon-mobile ${focus}`}>
            <MenuIcon />
          </button>
          {home ? (
            <h1 id="store-title" className="javon-logo">
              {name && mark}
            </h1>
          ) : (
            <Link href="/" className={`javon-logo ${focus}`}>
              {name && mark}
            </Link>
          )}
          <nav className="javon-nav javon-desktop" aria-label={t("nav.mainNav")}>
            <Link href="/catalog" className={focus}>
              {t("nav.catalog")}
            </Link>
            {deals && (
              <Link href={DEALS_HREF} className={`javon-deals ${focus}`}>
                {t("home.deals")}
              </Link>
            )}
            {top.map((c) => (
              <Link key={c.id} href={categoryHref(c.id)} className={focus}>
                {c.name}
              </Link>
            ))}
            {!shopBar && (
              <Link href="/orders" className={focus}>
                {t("nav.orders")}
              </Link>
            )}
          </nav>
          <div className="javon-bar-tools">
            {shopBar && (
              <>
                <div className="javon-field javon-desktop">
                  <SearchInput />
                </div>
                <Link href="/orders" className={`javon-orders javon-desktop ${focus}`}>
                  {t("nav.orders")}
                </Link>
              </>
            )}
            <div className="javon-language javon-desktop">
              <button
                type="button"
                onClick={() => setLangs((v) => !v)}
                aria-expanded={langs}
                aria-label={t("common.selectLanguage")}
                className={`javon-langbtn ${focus}`}
              >
                <span>{locale.toUpperCase()}</span>
                <ChevronDownIcon className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>
              {langs && (
                <div className="javon-langlist">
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
            <button type="button" onClick={() => setPanel("search")} aria-label={t("header.searchAria")} className={`javon-icon javon-finder ${focus}`}>
              <SearchIcon className="h-[22px] w-[22px]" strokeWidth={1.65} />
            </button>
            <Link
              href="/cart"
              aria-label={`${t("nav.cart")}${units ? `: ${t("cartBar.items").replace("{count}", String(units))}` : ""}`}
              className={`javon-icon ${focus}`}
            >
              <BagIcon className="h-[22px] w-[22px]" strokeWidth={1.65} />
              {units > 0 && <b aria-hidden>{count}</b>}
            </Link>
          </div>
        </div>
      </header>

      <Panel open={panel === "menu"} onClose={close} title={t("nav.menu")}>
        <div className="javon-menu-languages" role="group" aria-label={t("common.selectLanguage")}>
          {LANGUAGE_ORDER.map((l) => (
            <button key={l} type="button" aria-pressed={l === locale} onClick={() => setLocale(l)} className={focus}>
              {LANGUAGE_NAMES[l]}
            </button>
          ))}
        </div>
        <div className="javon-menulinks">
          <Link href="/catalog" onClick={close} className={focus}>
            {t("nav.catalog")}
          </Link>
          {deals && (
            <Link href={DEALS_HREF} onClick={close} className={`javon-deals ${focus}`}>
              {t("home.deals")}
            </Link>
          )}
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
        </div>
      </Panel>

      <Panel open={panel === "search"} onClose={close} title={t("nav.search")}>
        <div className="javon-searchbox">
          <SearchInput autoFocus />
        </div>
      </Panel>
    </>
  );
}

export function JavonFooter({ store }: { store?: StoreInfo | null }) {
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

  return (
    <footer className="javon-footer">
      <div className="javon-foot-brand">
        <Link href="/" className={`javon-foot-logo ${focus}`}>
          {name && <ShopMark info={info} logoClassName="javon-logo-img" className="javon-wordmark" />}
        </Link>
        {phone && tel && (
          <a href={tel.href} className={`javon-foot-tel ${focus}`}>
            {phone}
          </a>
        )}
        {pickup && <p className="javon-foot-address">{pickup}</p>}
      </div>
      <div className="javon-foot-links">
        <Link href="/catalog" className={focus}>
          {t("nav.catalog")}
        </Link>
        {categories.slice(0, 4).map((c) => (
          <Link key={c.id} href={categoryHref(c.id)} className={focus}>
            {c.name}
          </Link>
        ))}
      </div>
      <div className="javon-foot-links">
        <Link href="/orders" className={focus}>
          {t("nav.orders")}
        </Link>
        <Link href="/cart" className={focus}>
          {t("nav.cart")}
        </Link>
      </div>
      {social.length > 0 && (
        <div className="javon-foot-links">
          {social.map((c) => (
            <a key={c.key} href={c.href} target="_blank" rel="noopener noreferrer" className={focus}>
              {c.key === "instagram" ? "Instagram" : "Telegram"}
            </a>
          ))}
        </div>
      )}
      <div className="javon-foot-legal">
        {name && (
          <small>
            © {name} {new Date().getFullYear()}
          </small>
        )}
        <a href={platformCreditUrl(info?.slug)} target="_blank" rel="noopener noreferrer" className={focus}>
          <CreditWords />
        </a>
        <a
          href="#"
          className={`javon-foot-up ${focus}`}
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
          }}
        >
          {t("footer.up")}
        </a>
      </div>
    </footer>
  );
}

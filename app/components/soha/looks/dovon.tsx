"use client";

import Link from "@/app/components/ShopLink";
import { useEffect, useRef } from "react";
import { usePrice } from "@/hooks/usePrice";
import { useTranslations } from "@/hooks/useTranslations";
import { getCart, setLineQty, useCart, useCartQty } from "@/lib/cart-store";
import { formatAmount } from "@/lib/format";
import { discountLabel, discountPercent } from "@/lib/product-badges";
import { stockOf } from "@/lib/stock";
import { trackAddToCart } from "@/lib/tracking";
import { AddControl, CartCount } from "../../AddControl";
import { HomeCard, type HomeCategory, type HomeProduct, type HomeSection } from "../../HomeContent";
import { CardPhoto, type CardModel } from "../../ProductCard";
import { ShopVideo } from "../ShopVideo";
import { StatePanel } from "../../StatePanel";
import { BoxIcon, ChevronRightIcon } from "../../icons/ShopIcons";
import { CategoryPhoto, CoverPhoto, categoryHref, dealsOf, focus, useShopFace, type HomeProps, type IntroProps, type SohaParts } from "../parts";
import { Feature, pill, Running, sampleAt, Track, useRise } from "./dovon-blocks";
import { Wave } from "./dovon-chrome";
import { ChapterHead, Experts, FeaturePoints, hasFeature, hasSet, OfferHead, ReadySet, Reviews, useChapter, type ChapterSection } from "./dovon-sections";
import { JavonBanners } from "./javon-banners";

// Dovon ("mountain pass"): outdoor and travel goods. At the owner's request
// (2026-12-29) it follows the look and the behaviour of Shopify's Taiga demo:
// the order of the page, its colours, type, hovers and entrances, in code of
// our own. What Taiga shows and a KPOS shop has no data for is left out
// (reviews, a countdown, the team, a newsletter) or filled from the shop's own
// facts: the running line is its departments, the big figure its deepest
// markdown. The bar and the footer: ./dovon-chrome.
// Paint: app/soha/dovon.css.


// ── Above and under the bar ────────────────────────────────────────────────

/** Nothing above the bar: the strip with the delivery terms is the frame's own (dovon-chrome). */
function Intro() {
  return null;
}

/** The hero's line: large while it is short, smaller once it runs long (up to 140 characters). */
function lineSize(text: string): "l" | "m" | "s" {
  if (text.length <= 36) return "l";
  return text.length <= 80 ? "m" : "s";
}

/** The photo from edge to edge under the bar, the shop's line on it, two ways on. */
function AfterBar({ info, products = [] }: IntroProps) {
  const { t } = useTranslations();
  const { tagline, cover } = useShopFace(info);
  if (!cover.url && !tagline) return null;
  return (
    <section className="dovon-hero" data-covered={cover.url !== null || undefined}>
      {cover.url && <CoverPhoto cover={cover} className="dovon-hero-photo" />}
      <div className="dovon-hero-words">
        {tagline && (
          <p className="dovon-line" data-size={lineSize(tagline)}>
            {tagline}
          </p>
        )}
        {products.length > 0 && (
          <div className="dovon-hero-ways">
            <Link href="/catalog" className={pill}>
              {t("home.allProducts")}
            </Link>
            <a href="#home-products" className={`${pill} dovon-btn--line`}>
              {t("home.newArrivals")}
            </a>
          </div>
        )}
      </div>
      <Wave id="dovon-dusk" />
    </section>
  );
}

// ── The card ───────────────────────────────────────────────────────────────

/** The one label, a small pill on the photo: red for a markdown, blue for new, amber to red for popular. */
function tagged(card: CardModel): CardModel {
  if (!card.pill) return card;
  return { ...card, pill: { ...card.pill, className: `dovon-tag dovon-tag--${card.pill.kind}` } };
}

/**
 * In the catalogue every card turns to face the shopper as it is reached, one
 * after another along the row. Cards already in view stand still, and nothing
 * is hidden before this runs or with less motion asked for. (On the home page
 * the rows do the same for their cards: useRise.)
 */
function useTurn() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el?.closest('[data-part="grid"]') || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.dataset.turn = "wait";
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
      const step = Math.round(el.offsetLeft / (el.offsetWidth + 1));
      el.style.transitionDelay = `${0.2 + 0.15 * Math.min(step, 3)}s`;
      el.dataset.turn = "in";
      io.disconnect();
    });
    io.observe(el);
    return () => {
      io.disconnect();
      delete el.dataset.turn;
    };
  }, []);
  return ref;
}

/**
 * The card, a tile or a "row". Under the price stand the product's own first
 * choices ("30 l · 55 l"). The add button is a pill that rises on hover where
 * there is a mouse and a round button where there is none; once the product is
 * in the cart it is the stepper, on a line of its own.
 */
function Card({ card: model }: { card: CardModel }) {
  const card = tagged(model);
  const inCart = useCartQty(card.id) > 0;
  const turn = useTurn();
  const facts = card.optionValues.slice(0, 5).join(" · ");
  return (
    <article ref={turn} className="dovon-card" data-shape={card.variant ?? "tile"} data-add={(!card.hasOptions && !card.soldOut) || undefined} data-stepper={(!card.hasOptions && inCart) || undefined} data-sold={card.soldOut || undefined}>
      <Link href={`/products/${card.id}`} aria-label={card.spoken} className={`dovon-card-link ${focus}`}>
        <div className="dovon-pic">
          <CardPhoto card={card} tile="dovon-photo" />
        </div>
        <div className="dovon-words">
          <h3 className="dovon-name line-clamp-2 break-words">{card.name}</h3>
          <p className="dovon-price" data-sale={card.was !== null || undefined}>
            <span className="whitespace-nowrap">
              {card.amount} {card.suffix}
            </span>
            {card.was && <s className="whitespace-nowrap">{formatAmount(card.was)}</s>}
          </p>
          {facts && <p className="dovon-facts truncate">{facts}</p>}
          {card.orderLabel && <p className="dovon-facts truncate">{card.orderLabel}</p>}
        </div>
      </Link>
      <div className="dovon-control">
        {card.hasOptions ? (
          <CartCount id={card.id} unit={card.unit} />
        ) : (
          <AddControl id={card.id} name={card.name} price={card.price} max={card.max} soldOut={card.soldOut} unit={card.unit} shape="pill" tone="primary" />
        )}
      </div>
    </article>
  );
}

// ── Pieces of the page ─────────────────────────────────────────────────────

/** The departments: tall cards, olive behind the photo, the name at the foot. */
function Departments({ categories }: { categories: HomeCategory[] }) {
  const { t } = useTranslations();
  return (
    <nav aria-label={t("home.sections")} className="dovon-departments">
      <Track>
        {categories.map((c) => (
          <li key={c.id}>
            <Link href={categoryHref(c.id)} className={`dovon-department ${focus}`}>
              <CategoryPhoto src={c.image} className="dovon-department-photo" />
              <span className="dovon-department-name">
                <span className="line-clamp-2 min-w-0 break-words">{c.name}</span>
                <ChevronRightIcon className="h-6 w-6 shrink-0" strokeWidth={2} />
              </span>
            </Link>
          </li>
        ))}
      </Track>
    </nav>
  );
}

/** How the shop hands orders over, in one large paragraph, with its chats beside it. */
function Terms({ info, orderLead }: { info: HomeProps["info"]; orderLead: string | null }) {
  const { t } = useTranslations();
  const { facts, contacts } = useShopFace(info, orderLead);
  const chats = contacts.filter((c) => c.key !== "phone").slice(0, 2);
  if (facts.length === 0 && chats.length === 0) return null;
  return (
    <section aria-label={t("home.fulfilmentAria")} data-rise="" className="dovon-terms">
      <p className="dovon-terms-line">
        {facts.map((f) => (
          <span key={f.key} className="block">
            {f.label}
            {f.detail && <span className="dovon-quiet">: {f.detail}</span>}
          </span>
        ))}
      </p>
      {chats.length > 0 && (
        <div className="dovon-terms-ways">
          {chats.map((c, i) => (
            <a key={c.key} href={c.href} target="_blank" rel="noopener noreferrer" className={`${pill} ${i > 0 ? "dovon-btn--line" : ""}`}>
              {c.key === "telegram" ? "Telegram" : "Instagram"}
            </a>
          ))}
        </div>
      )}
    </section>
  );
}

/** A row's small letter-spaced title in the middle; it leads on where there is more. */
function Label({ id, children, href, aria }: { id: string; children: React.ReactNode; href?: string; aria?: string }) {
  return (
    <h2 id={id} className="dovon-label">
      {href ? (
        <Link href={href} aria-label={aria} className={`dovon-label-link ${focus}`}>
          {children}
          <ChevronRightIcon className="h-4 w-4 shrink-0" strokeWidth={2} />
        </Link>
      ) : (
        children
      )}
    </h2>
  );
}

const inStock = (p: HomeProduct) => !stockOf(p.quantity, p.preorder).soldOut;

/**
 * A department as a set: its photo, and beside it a panel of up to three
 * products, numbered, with their sum and one button for all of them. The sum
 * and the button count only what can go straight to the cart.
 */
function Look({ section: s, photo, sharedLead }: { section: HomeSection; photo: string | null; sharedLead: string | null }) {
  const { t } = useTranslations();
  const { parts } = usePrice();
  const cart = useCart();
  const rows = s.products.slice(0, 3);
  const ready = rows.filter((p) => !p.hasOptions && p.price > 0 && inStock(p) && stockOf(p.quantity, p.preorder).max >= 1);
  const sum = ready.reduce((n, p) => n + p.price, 0);
  const before = ready.reduce((n, p) => n + (p.oldPrice && p.oldPrice > p.price ? p.oldPrice : p.price), 0);
  const total = parts(sum);
  const held = ready.every((p) => cart.some((l) => l.id === p.id));
  const addAll = () => {
    for (const p of ready) {
      if (getCart().some((l) => l.id === p.id)) continue;
      setLineQty(p.id, 1, p.price);
      trackAddToCart({ id: p.id, name: p.name, price: p.price }, 1);
    }
  };
  return (
    <section aria-labelledby={`home-shelf-${s.id}`} data-rise="" className="dovon-look">
      <Link href={categoryHref(s.id)} tabIndex={-1} aria-hidden className="dovon-look-photo">
        <CategoryPhoto src={photo} className="h-full w-full" />
      </Link>
      <div className="dovon-look-side">
        <h2 id={`home-shelf-${s.id}`} className="dovon-title break-words">
          {s.name}
        </h2>
        <div className="dovon-look-panel">
          {before > sum && ready.length > 1 && (
            <p className="dovon-look-save">
              −{formatAmount(before - sum)} {total.suffix}
            </p>
          )}
          <ol className="dovon-look-rows">
            {rows.map((p) => (
              <li key={p.id}>
                <HomeCard product={p} sharedLead={sharedLead} variant="row" />
              </li>
            ))}
          </ol>
          {ready.length > 1 && (
            <p className="dovon-look-sum">
              <span>{t("cartBar.items").replace("{count}", String(ready.length))}</span>
              <span>
                {before > sum && <s>{formatAmount(before)}</s>}{" "}
                <span data-sale={before > sum || undefined} className="whitespace-nowrap">
                  {total.amount} {total.suffix}
                </span>
              </span>
            </p>
          )}
          {ready.length > 1 && !held ? (
            <button type="button" onClick={addAll} className={`${pill} w-full`}>
              {t("product.addToCart")}
            </button>
          ) : ready.length > 1 ? (
            <Link href="/cart" className={`${pill} w-full`}>
              {t("cartBar.open")}
            </Link>
          ) : null}
          <Link href={categoryHref(s.id)} aria-label={`${t("home.seeAll")}: ${s.name}`} className={`dovon-look-all ${focus}`}>
            {t("home.seeAll")}
          </Link>
        </div>
      </div>
    </section>
  );
}

/** The markdowns on amber between two slanted edges, the deepest one as a figure. */
function Offer({ info, deals, sharedLead }: { info: HomeProps["info"]; deals: HomeProduct[]; sharedLead: string | null }) {
  const top = Math.max(...deals.map((p) => discountPercent(p.price, p.oldPrice!) ?? 0));
  return (
    <section aria-labelledby="home-deals" data-rise="" className="dovon-offer">
      <OfferHead info={info} figure={top > 0 ? discountLabel(top) : null} sample={deals.every((p) => p.id.startsWith("sample-"))} />
      <Track>
        {deals.map((p) => (
          <li key={p.id}>
            <HomeCard product={p} sharedLead={sharedLead} />
          </li>
        ))}
      </Track>
    </section>
  );
}

/** A department with a large title and, where it has one, its photo across the page, the shop's clip playing over it. */
function Chapter({ section: s, photo, video, words, sharedLead }: { section: HomeSection; photo: string | null; video?: string | null; words?: ChapterSection; sharedLead: string | null }) {
  const { t } = useTranslations();
  return (
    <section aria-labelledby={`home-shelf-${s.id}`} data-rise="" className="dovon-chapter">
      {words ? (
        <ChapterHead id={`home-shelf-${s.id}`} name={s.name} href={categoryHref(s.id)} words={words} />
      ) : (
        <>
          <h2 id={`home-shelf-${s.id}`} className="dovon-title dovon-title--l break-words">
            {s.name}
          </h2>
          <Link href={categoryHref(s.id)} aria-label={`${t("home.seeAll")}: ${s.name}`} className={`dovon-link ${focus}`}>
            {t("home.seeAll")}
          </Link>
        </>
      )}
      {(video || photo) && (
        <div className="dovon-chapter-photo" data-video={video ? "" : undefined}>
          <CategoryPhoto src={photo} className="h-full w-full" />
          <ShopVideo src={video} />
        </div>
      )}
      <ul className="dovon-chapter-grid dovon-turn">
        {s.products.map((p) => (
          <li key={p.id}>
            <HomeCard product={p} sharedLead={sharedLead} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Home({ info, categories, products, sections, total, sharedLead, banners = [] }: HomeProps) {
  const { t } = useTranslations();
  const rise = useRise();
  const shelved = sections.length > 0;
  // A small shop's grid already shows every product, the marked-down ones too.
  const deals = shelved ? dealsOf(products, sections, 8) : [];
  const photoOf = (id: string) => categories.find((c) => c.id === id)?.image ?? null;
  // The department the owner wrote about, wherever it stands in the list; else the second one.
  const told = useChapter(info, categories, sections);
  const others = told ? sections.filter((s) => s.id !== told.section.id) : sections;
  const look = others[0];
  const chapter = told?.section ?? others[1];
  const rest = others.slice(told ? 1 : 2);
  const known = [...products, ...sections.flatMap((s) => s.products)];
  const pictured = products.filter((p) => p.image && inStock(p));
  const feature = shelved ? (pictured.find((p) => p.popular) ?? [...pictured].sort((a, b) => b.price - a.price)[0]) : undefined;

  return (
    <div ref={rise} className="dovon-home">
      {categories.length > 0 && <Departments categories={categories} />}
      <Terms info={info} orderLead={sharedLead} />
      <JavonBanners banners={banners} />

      <section aria-labelledby="home-products" data-rise="" className="dovon-row">
        <Label id="home-products" href={total > products.length ? "/catalog" : undefined} aria={t("home.allProducts")}>
          {shelved ? t("home.newArrivals") : t("home.popular")}
        </Label>
        {products.length === 0 ? (
          <StatePanel icon={<BoxIcon className="h-7 w-7" />} title={t("home.emptyTitle")} body={t("home.emptyBody")} />
        ) : shelved ? (
          <Track>
            {products.map((p) => (
              <li key={p.id}>
                <HomeCard product={p} sharedLead={sharedLead} />
              </li>
            ))}
          </Track>
        ) : (
          <ul className="soha-grid dovon-turn grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => (
              <li key={p.id} className="min-w-0">
                <HomeCard product={p} sharedLead={sharedLead} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <FeaturePoints info={info} />
      {feature && !hasFeature(info) && <Feature product={feature} category={categories.find((c) => c.id === feature.categoryId) ?? null} photo={sampleAt(info, "feature")} />}
      <Reviews info={info} known={known} />
      {shelved && categories.length > 1 && <Running names={categories.map((c) => c.name)} />}
      <ReadySet info={info} known={known} />
      {look && !hasSet(info) && <Look section={look} photo={sampleAt(info, "look") ?? photoOf(look.id) ?? look.products.find((p) => p.image)?.image ?? null} sharedLead={sharedLead} />}
      {deals.length > 1 && <Offer info={info} deals={deals} sharedLead={sharedLead} />}
      {chapter && <Chapter section={chapter} photo={told?.words.picture ?? photoOf(chapter.id)} video={told?.words.video ?? (told?.words.picture ? null : info?.coverVideo)} words={told?.words} sharedLead={sharedLead} />}
      {rest.map((s) => (
        <section key={s.id} aria-labelledby={`home-shelf-${s.id}`} data-rise="" className="dovon-row">
          <Label id={`home-shelf-${s.id}`} href={categoryHref(s.id)} aria={`${t("home.seeAll")}: ${s.name}`}>
            {s.name}
          </Label>
          <Track>
            {s.products.map((p) => (
              <li key={p.id}>
                <HomeCard product={p} sharedLead={sharedLead} />
              </li>
            ))}
          </Track>
        </section>
      ))}
      <Experts info={info} />
    </div>
  );
}

export const dovon: SohaParts = { Intro, AfterBar, Home, Card };

"use client";

import dynamic from "next/dynamic";
import Link from "@/app/components/ShopLink";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import { formatAmount } from "@/lib/format";
import { pickAnyHero } from "@/lib/home-picks";
import { discountLabel, discountPercent } from "@/lib/product-badges";
import { sectionOf } from "@/lib/theme-sections";
import { AddControl, CartCount } from "../../AddControl";
import { HomeCard, type HomeCategory, type HomeProduct, type HomeSection } from "../../HomeContent";
import { CardPhoto, type CardModel } from "../../ProductCard";
import { StatePanel } from "../../StatePanel";
import { BoxIcon, SearchIcon } from "../../icons/ShopIcons";
import { useSecondPhoto } from "../motion";
import { ShopVideo } from "../ShopVideo";
import { CategoryPhoto, SohaAbout, categoryHref, dealsOf, focus, useShopFace, type HomeProps, type SohaParts } from "../parts";
import { JavonBanners } from "./javon-banners";
import { PictureLink, QuickAdd, Rise, Title } from "./shabnam-bits";
import { AfterBar, Story } from "./shabnam-hero";
import { QuickView } from "./shabnam-look";
import { useCatalogWords } from "./shabnam-catalog-words";
import { ListText } from "./shabnam-list-text";
import { Compare, Dots, Match, MiniCard, Presentation, Videos, hasPresentation } from "./shabnam-showcase";
import { BundleBuilder, FlashSale, ReadySet } from "./shabnam-sets";
import type { FavouritesSection, FavouriteTab } from "./shabnam-sections";

// Shabnam: skin care, perfume, health. The look follows the open demo of the
// Eurus theme for Shopify ("Puff", the owner's request of 2026-12-29), written
// anew in our own code: a charcoal line of terms, a see-through bar over a
// full photo, one large sentence with pictures between its words, a big
// picture beside tall product tiles, a running band of words, a dark green
// block, tall category pictures. DM Sans for what is read first with its last
// words in Playfair's italic, Nunito for the rest. Blocks of the demo that a
// KPOS shop has no data for (reviews, quiz) are left out; sets and
// a sale's last day show once the shop fills them in: shabnam-sets.tsx.
// The first screen and the clip block: shabnam-hero.tsx. The quick look:
// shabnam-look.tsx. The bar, the menu and the footer: shabnam-chrome.tsx. The catalogue, the
// product page and the cart: shabnam-pages.tsx.
// Paint: app/soha/shabnam.css.

// Only for a shop that filled one of these sections in, or the owner's preview.
const ShabnamTale = dynamic(() => import("./shabnam-tale"));
const TALE = ["founder", "reviews", "faq", "gallery"];

/** Nothing here: the terms stand in the theme's own bar (shabnam-chrome.tsx), on every page. */
function Intro() {
  return null;
}

/** The one label: a small pill in the photo's corner. */
function tagged(card: CardModel): CardModel {
  if (!card.pill) return card;
  return { ...card, pill: { ...card.pill, className: `shabnam-tag${card.pill.kind === "sale" ? " shabnam-tag--sale" : ""}` } };
}

/** The first choices of a product ("30 ml · 50 ml"), as the shop named them. */
function Choices({ values }: { values: string[] }) {
  if (values.length === 0) return null;
  const more = values.length - 3;
  return (
    <p className="shabnam-choices">
      <span className="truncate">{values.slice(0, 3).join(" · ")}</span>
      {more > 0 && <span className="shrink-0">+{more}</span>}
    </p>
  );
}

function Price({ card }: { card: CardModel }) {
  return (
    <p className="shabnam-price" data-sale={card.was !== null || undefined} data-sold={card.soldOut || undefined}>
      <span className="whitespace-nowrap">
        {card.amount} {card.suffix}
      </span>
      {card.was && <s className="whitespace-nowrap">{formatAmount(card.was)}</s>}
    </p>
  );
}

/** The button: adds a product with no choices; one that has them is chosen in the quick look, or on its page. */
function Act({ card, onChoose }: { card: CardModel; onChoose?: () => void }) {
  const { t } = useTranslations();
  const w = useCatalogWords();
  if (card.soldOut || card.price <= 0) return null;
  if (!card.hasOptions) {
    return (
      <>
        <AddControl id={card.id} name={card.name} price={card.price} max={card.max} soldOut={card.soldOut} unit={card.unit} tone="primary" />
        <QuickAdd id={card.id} name={card.name} price={card.price} max={card.max} />
      </>
    );
  }
  return (
    <>
      <span className="shabnam-act-count">
        <CartCount id={card.id} unit={card.unit} />
      </span>
      {/* For the pointer: the tile's link and the magnifier are the ones read out. */}
      {onChoose ? (
        <button type="button" tabIndex={-1} aria-hidden onClick={onChoose} className="shabnam-act-view">
          {w.choose}
        </button>
      ) : (
        <Link href={`/products/${card.id}`} tabIndex={-1} aria-hidden className="shabnam-act-view">
          {t("home.viewProduct")}
        </Link>
      )}
    </>
  );
}

/** The season's product: a large picture on the left, its words, the shop's terms and the button on the right. */
function StarCard({ card }: { card: CardModel }) {
  return (
    <article className="shabnam-star-card group">
      <Link href={`/products/${card.id}`} tabIndex={-1} aria-hidden className="shabnam-star-photo-link">
        <CardPhoto card={card} tile="shabnam-star-photo" />
      </Link>
      <div className="shabnam-star-words">
        <h2 className="shabnam-h2">
          <Link href={`/products/${card.id}`} aria-label={card.spoken} className={focus}>
            <Title text={card.name} />
          </Link>
        </h2>
        <Choices values={card.optionValues} />
        {card.orderLabel && <p className="shabnam-order">{card.orderLabel}</p>}
        <Price card={card} />
        <div className="shabnam-star-act">
          <Act card={card} />
        </div>
      </div>
    </article>
  );
}

/**
 * The card: a tall sage tile, the name and the price under it. A wide screen
 * shows the second photo and brings a full button up from the tile's foot under the pointer; a phone keeps
 * a round one in the corner. The magnifier opens the quick look. The row under
 * the price stands in the catalogue: on a phone, and on a wide screen in the list view.
 */
function Card({ card: model }: { card: CardModel }) {
  const card = tagged(model);
  const { t } = useTranslations();
  const words = useCatalogWords();
  const second = useSecondPhoto(card.id);
  const [look, setLook] = useState(false);
  if (card.variant === "star") return <StarCard card={card} />;
  if (card.variant === "mini") return <MiniCard card={card} />;
  return (
    <article onPointerEnter={second.onPointerEnter} className="shabnam-item group" data-center={card.variant === "center" || undefined}>
      <Link href={`/products/${card.id}`} aria-label={card.spoken} className={`shabnam-card ${focus}`}>
        <div className="shabnam-tile" data-two={second.photo !== null || undefined}>
          <CardPhoto card={card} tile="shabnam-photo" />
          {/* eslint-disable-next-line @next/next/no-img-element -- shop photos come from any host */}
          {second.photo && !card.soldOut && <img src={second.photo} alt="" decoding="async" className="shabnam-second" />}
        </div>
        <h3 className="shabnam-name line-clamp-2 break-words">{card.name}</h3>
        <Choices values={card.optionValues} />
        {card.orderLabel && <p className="shabnam-order truncate">{card.orderLabel}</p>}
        <Price card={card} />
      </Link>
      {/* Laid over the photo; only the control takes taps. */}
      <div className="shabnam-act-box aspect-card">
        <div className="shabnam-act">
          <Act card={card} onChoose={() => setLook(true)} />
        </div>
      </div>
      <button type="button" aria-label={`${t("shabnam.quickView")}: ${card.name}`} aria-haspopup="dialog" onClick={() => setLook(true)} className={`shabnam-look ${focus}`}>
        <SearchIcon className="h-4 w-4" strokeWidth={1.6} />
      </button>
      <div className="shabnam-below">
        <ListText id={card.id} />
        {!card.soldOut && card.price > 0 && !card.hasOptions && <QuickAdd id={card.id} name={card.name} price={card.price} max={card.max} words={`${card.amount} ${card.suffix}`} />}
        {!card.soldOut && card.hasOptions && (
          <button type="button" aria-haspopup="dialog" aria-label={`${words.choose}: ${card.name}`} onClick={() => setLook(true)} className={`shabnam-btn shabnam-below-open ${focus}`}>
            {words.choose}
          </button>
        )}
        <button type="button" aria-haspopup="dialog" onClick={() => setLook(true)} className={`shabnam-btn shabnam-below-look ${focus}`}>
          {t("shabnam.quickView")}
        </button>
      </div>
      {look && <QuickView card={card} onClose={() => setLook(false)} />}
    </article>
  );
}

const MOST_NAMES = 4;

/** One large sentence made of the shop's categories, pictures between the names; it darkens word by word as it is scrolled through. */
function Sentence({ categories }: { categories: HomeCategory[] }) {
  const { t } = useTranslations();
  const shown = categories.slice(0, MOST_NAMES);
  return (
    <nav aria-label={t("home.categories")} className="shabnam-say shabnam-bleed">
      <ul>
        {shown.map((c, i) => (
          <li key={c.id} style={{ "--at": i / shown.length } as CSSProperties}>
            <Link href={categoryHref(c.id)} className={focus}>
              {i % 2 === 1 ? <em className="shabnam-em">{c.name}</em> : c.name}
              {i % 2 === 0 && c.image && (
                <span aria-hidden className="shabnam-say-photo" data-wide={i % 4 === 2 || undefined}>
                  <CategoryPhoto src={c.image} className="h-full w-full" />
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

const PANEL = "shabnam-favourites";

/** A text over a tab's goods: three lines of it, and a button for the rest where there is more. */
function TabText({ text }: { text: string }) {
  const { t } = useTranslations();
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [height, setHeight] = useState<number | null>(null);
  const [long, setLong] = useState(false);
  useEffect(() => {
    if (!box.current || !inner.current) return;
    const measure = () => {
      if (!box.current || !inner.current) return;
      const cut = parseFloat(getComputedStyle(box.current).getPropertyValue("--cut"));
      setHeight(inner.current.offsetHeight);
      setLong(inner.current.offsetHeight > cut + 1);
    };
    const watch = new ResizeObserver(measure);
    watch.observe(inner.current);
    return () => watch.disconnect();
  }, []);
  return (
    <div className="shabnam-tab-text">
      <div ref={box} id={`${PANEL}-text`} data-open={open || undefined} data-long={long || undefined} style={open && height ? { maxHeight: height } : undefined}>
        <div ref={inner}>
          {text
            .split(/\n\s*\n/)
            .filter((p) => p.trim())
            .map((p, i) => (
              <p key={i}>{p.trim()}</p>
            ))}
        </div>
      </div>
      {long && (
        <button type="button" aria-expanded={open} aria-controls={`${PANEL}-text`} onClick={() => setOpen((o) => !o)} className={focus}>
          <span>{t(open ? "productOptions.less" : "productOptions.more")}</span>
        </button>
      )}
    </div>
  );
}

/** The tabs in the order and look the shop set (section "favourites"); without that, the shelves as they come, each as a card. A tab whose category has nothing on sale is left out. */
function tabsOf(sections: HomeSection[], own: FavouriteTab[] | undefined): { section: HomeSection; tab: FavouriteTab }[] {
  const set = (own ?? []).flatMap((tab) => {
    const section = sections.find((s) => s.id === tab.category);
    return section ? [{ section, tab }] : [];
  });
  return set.length > 0 ? set : sections.map((section) => ({ section, tab: { category: section.id } }));
}

/** The categories behind round tabs. A card: the category's picture, two cells wide, and its goods beside it. A feature: a text above, and a clip beside the goods. */
function Favourites({ sections: shelves, categories, sharedLead, settings }: { sections: HomeSection[]; categories: HomeCategory[]; sharedLead: string | null; settings: FavouritesSection | null }) {
  const { t } = useTranslations();
  const [at, setAt] = useState(0);
  const all = tabsOf(shelves, settings?.tabs);
  const sections = all.map((x) => x.section);
  const { section, tab } = all[at] ?? all[0];
  const image = tab.picture ?? categories.find((c) => c.id === section.id)?.image ?? null;
  const feature = tab.layout === "feature" && Boolean(tab.video || tab.picture);
  const tabs = useRef<HTMLDivElement>(null);
  const move = (e: React.KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (step === 0) return;
    e.preventDefault();
    const next = (at + step + sections.length) % sections.length;
    setAt(next);
    tabs.current?.querySelectorAll<HTMLButtonElement>("button")[next]?.focus();
  };
  return (
    <section aria-labelledby="home-favourites">
      <Rise>
        <h2 id="home-favourites" className="shabnam-h2 shabnam-head">
          <Title text={settings?.title || t("home.allProducts")} />
        </h2>
        {sections.length > 1 && (
          <div ref={tabs} role="tablist" aria-labelledby="home-favourites" onKeyDown={move} className="shabnam-tabs no-scrollbar">
            {sections.map((s, i) => (
              <button
                // By place: the owner may put one category behind two tabs.
                key={i}
                id={`${PANEL}-tab-${i}`}
                type="button"
                role="tab"
                aria-selected={i === at}
                aria-controls={PANEL}
                tabIndex={i === at ? 0 : -1}
                onClick={() => setAt(i)}
                className={focus}
              >
                {s.name}
              </button>
            ))}
          </div>
        )}
      </Rise>
      <div id={PANEL} role={sections.length > 1 ? "tabpanel" : undefined} aria-labelledby={sections.length > 1 ? `${PANEL}-tab-${at}` : undefined}>
        {tab.layout === "feature" && tab.text && <TabText key={`${at}-text`} text={tab.text} />}
        <ul key={at} className="shabnam-row no-scrollbar" data-side={tab.side === "right" ? "right" : undefined}>
          {feature ? (
            <li className="shabnam-row-clip">
              {/* eslint-disable-next-line @next/next/no-img-element -- the shop's own storage address */}
              {tab.picture && <img src={tab.picture} alt="" loading="lazy" decoding="async" />}
              <ShopVideo src={tab.video} toggleClassName="shabnam-hero-stop" />
            </li>
          ) : (
            <li className="shabnam-row-picture">
              <PictureLink href={categoryHref(section.id)} image={image} name={tab.heading || section.name} className="shabnam-picture--big" />
            </li>
          )}
          {section.products.map((p, i) => (
            <li key={p.id} className={i >= 3 ? "md:hidden" : ""} style={{ "--nth": i } as CSSProperties}>
              <HomeCard product={p} sharedLead={sharedLead} variant="center" />
            </li>
          ))}
        </ul>
        <p className="shabnam-more">
          <Link href={categoryHref(section.id)} aria-label={`${t("home.seeAll")}: ${section.name}`} className={`shabnam-btn shabnam-btn--line ${focus}`}>
            {t("home.seeAll")}
          </Link>
        </p>
      </div>
    </section>
  );
}

/** The category names running across a sage band, every second one in outline. For the eye only: the links stand above. */
function Running({ names }: { names: string[] }) {
  // Enough copies to fill the widest screen twice, an even number so the outline alternates over the seam.
  const once = Array.from({ length: Math.ceil(12 / names.length) * 2 }, () => names).flat();
  return (
    <div aria-hidden className="shabnam-run shabnam-bleed">
      {[0, 1].map((half) => (
        <div key={half} className="shabnam-run-half">
          {once.map((name, i) => (
            <span key={i}>{name}</span>
          ))}
        </div>
      ))}
    </div>
  );
}

const MOST_FIGURES = 4;

/** The markdowns on dark green: how much each is down, in large figures, over its name. */
function Deals({ deals }: { deals: HomeProduct[] }) {
  const { t } = useTranslations();
  const figures = deals
    .map((p) => ({ id: p.id, name: p.name, percent: p.oldPrice ? discountPercent(p.price, p.oldPrice) : null }))
    .filter((d): d is { id: string; name: string; percent: number } => Boolean(d.percent))
    .sort((a, b) => b.percent - a.percent)
    .slice(0, MOST_FIGURES);
  if (figures.length === 0) return null;
  return (
    <section aria-labelledby="home-deals" className="shabnam-deals shabnam-bleed">
      <Rise>
        <h2 id="home-deals" className="shabnam-deals-title">
          {t("home.deals")}
        </h2>
        <ul>
          {figures.map((d) => (
            <li key={d.id}>
              <Link href={`/products/${d.id}`} className={focus}>
                <b>{discountLabel(d.percent)}</b>
                <span className="line-clamp-2 break-words">{d.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Rise>
    </section>
  );
}

/** The newest: tall tiles, four to a row, the last cell of the first row a category's picture. A phone swipes them when shelves stand on the page. */
function Newest({ products, picture, shelved, sharedLead }: { products: HomeProduct[]; picture: HomeCategory | null; shelved: boolean; sharedLead: string | null }) {
  const withPicture = picture !== null && products.length >= 3;
  const cells = products.length + (withPicture ? 1 : 0);
  // Whole rows only, where the rest is a tap away in the catalogue.
  const keep = shelved && cells >= 4 ? Math.min(8, Math.floor(cells / 4) * 4) - (withPicture ? 1 : 0) : products.length;
  return (
    <ul className={`shabnam-grid no-scrollbar ${shelved ? "shabnam-rail" : ""}`}>
      {products.map((p, i) => (
        <li key={p.id} className={i >= keep ? "lg:hidden" : ""} style={{ order: i < 3 ? 0 : 2 }}>
          <HomeCard product={p} sharedLead={sharedLead} />
        </li>
      ))}
      {withPicture && (
        <li className="shabnam-grid-picture" style={{ order: 1 }}>
          <PictureLink href={categoryHref(picture.id)} image={picture.image} name={picture.name} className="shabnam-picture--fill" />
        </li>
      )}
    </ul>
  );
}

function Home({ info, categories, products, sections, total, sharedLead, banners = [] }: HomeProps) {
  const { t } = useTranslations();
  const face = useShopFace(info, sharedLead);
  const shelved = sections.length > 0;
  const deals = dealsOf(products, sections);
  // The preview of an empty shop hands over every sample at once.
  const newest = shelved ? products.slice(0, 10) : products;
  // The shop's own presentation stands in place of the product the page would pick.
  const star = shelved && products.length > 2 && !hasPresentation(info) ? pickAnyHero(products) : null;
  // A category the tabs above do not open with, so the page does not show one picture twice in a row.
  const picture = shelved ? (categories.filter((c) => c.image && c.id !== sections[0].id).at(-1) ?? null) : null;

  // What is already on the page need not be asked for again.
  const known = [...products, ...sections.flatMap((s) => s.products)];

  return (
    <div className="shabnam-home">
      {categories.length > 1 && <Sentence categories={categories} />}

      {products.length > 0 && shelved && <Favourites sections={sections} categories={categories} sharedLead={sharedLead} settings={sectionOf<FavouritesSection>(info, "favourites")} />}

      {categories.length > 1 && <Running names={categories.slice(0, 6).map((c) => c.name)} />}

      <Story info={info} />

      <BundleBuilder info={info} shelves={sections} />
      {/* One dark green block: the sale with a last day where the shop set one, else the markdowns. */}
      <FlashSale info={info} instead={<Deals deals={deals} />} />

      <section aria-labelledby="home-products" className="shabnam-newest">
        <Rise>
          <h2 id="home-products" className="shabnam-h2 shabnam-head">
            <Title text={shelved ? t("home.newArrivals") : t("home.popular")} />
          </h2>
        </Rise>
        {products.length > 0 ? (
          <Newest products={newest} picture={picture} shelved={shelved} sharedLead={sharedLead} />
        ) : (
          <StatePanel icon={<BoxIcon className="h-7 w-7" />} title={t("home.emptyTitle")} body={t("home.emptyBody")} />
        )}
        {total > newest.length && (
          <p className="shabnam-more">
            <Link href="/catalog" className={`shabnam-btn shabnam-btn--line ${focus}`}>
              {t("home.allProducts")}
            </Link>
          </p>
        )}
      </section>

      <ReadySet info={info} products={products} />
      <Compare info={info} />
      <Presentation info={info} />

      {star && (
        <Rise className="shabnam-star">
          <HomeCard product={star} sharedLead={sharedLead} variant="star" />
          {face.facts.length > 0 && (
            <ul className="shabnam-star-facts">
              {face.facts.map((f) => (
                <li key={f.key}>
                  <span aria-hidden>{f.icon}</span>
                  <p>
                    <b>{f.label}</b>
                    {f.detail && <span>{f.detail}</span>}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Rise>
      )}

      <Dots info={info} known={known} sharedLead={sharedLead} />
      <Match info={info} known={known} />

      {shelved && categories.length > 2 && (
        <ul className="shabnam-gallery shabnam-bleed" aria-label={t("home.categories")}>
          {/* Three, joined: not the one the tabs open with where there is another. */}
          {categories.slice(...(categories.length > 3 ? [1, 4] : [0, 3])).map((c) => (
            <li key={c.id}>
              <PictureLink href={categoryHref(c.id)} image={c.image} name={c.name} action={t("home.viewProduct")} className="shabnam-picture--tall" />
            </li>
          ))}
        </ul>
      )}

      <Videos info={info} known={known} sharedLead={sharedLead} />
      <JavonBanners banners={banners} />
      {TALE.some((key) => sectionOf(info, key)) && <ShabnamTale info={info} />}
      <SohaAbout info={info} orderLead={sharedLead} />
    </div>
  );
}

export const shabnam: SohaParts = { Intro, AfterBar, Home, Card };

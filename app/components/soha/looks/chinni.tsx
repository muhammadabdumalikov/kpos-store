"use client";

import dynamic from "next/dynamic";
import Link from "@/app/components/ShopLink";
import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import { useCartQty } from "@/lib/cart-store";
import { formatAmount, formatPhone } from "@/lib/format";
import { discountLabel, discountPercent } from "@/lib/product-badges";
import { placeOf } from "@/lib/sample-place";
import { sectionOf } from "@/lib/theme-sections";
import { AddControl, CartCount } from "../../AddControl";
import { HomeCard, type HomeCategory, type HomeProduct, type HomeSection } from "../../HomeContent";
import { CardPhoto, type CardModel } from "../../ProductCard";
import { StatePanel } from "../../StatePanel";
import { PhoneIcon, PinIcon } from "../../icons/DeliveryIcons";
import { BoxIcon, InstagramIcon, PlusIcon, SearchIcon, TelegramIcon } from "../../icons/ShopIcons";
import { useSecondPhoto } from "../motion";
import { CategoryPhoto, CoverImg, categoryHref, dealsOf, focus, useShopFace, type HomeProps, type SohaParts } from "../parts";
import { Arrows, dyesOf, Go, isSampleCover, Rise, RowLine, Title, useRow } from "./chinni-bits";
import { CardCompare, CardDetail, CardText } from "./chinni-catalog-card";
import { ChinniHero } from "./chinni-hero";
import { ChinniQuick } from "./chinni-quick";
import { ChinniSpots, SpotText } from "./chinni-spots";
import { ChinniUntil, useLeft } from "./chinni-until";

// Chinni ("porcelain"): tableware and things for the home, after Gathergoods,
// a cookware shop's site (the owner's pick of 2026-12-28; on 2026-12-29 the
// owner asked for its look and movement, not only its order). Our own code,
// the shop's own pictures and words. Warm paper, black pills, a green strip, a
// brown footer, yellow and sky-blue patches; Instrument Serif, a narrow
// display serif, over Fustat.
//
// The countdown on the markdowns, the words of a category and the numbers on
// the look picture are drawn from the owner's own settings, and only then:
// sections "sale" and "look" (lib/theme-sections), a category's description.
// The quick view: chinni-quick.tsx.
// The press, care, customers' words and the newsletter (chinni-tale.tsx) stand
// only for a shop that filled them in, and in the owner's preview.
//
// The frame: chinni-chrome.tsx. The slideshow: chinni-hero.tsx. Paint: app/soha/chinni.css.

const ChinniPress = dynamic(() => import("./chinni-tale").then((m) => m.ChinniPress));
const ChinniCare = dynamic(() => import("./chinni-tale").then((m) => m.ChinniCare));
const ChinniReviews = dynamic(() => import("./chinni-tale").then((m) => m.ChinniReviews));
const ChinniLetter = dynamic(() => import("./chinni-tale").then((m) => m.ChinniLetter));

/** The frame's bar names the shop; the slideshow needs the banners, so Home draws it. */
function Intro() {
  return null;
}

/** The one label on the photo, in the sample's colours: peach, green, grey, yellow. */
function tagged(card: CardModel): CardModel {
  return card.pill ? { ...card, pill: { ...card.pill, className: `chinni-tag chinni-tag--${card.pill.kind}` } } : card;
}

/**
 * The card: a white tile, the photo, then the choices, the name and the price
 * centred. Under a mouse the photo grows into the product's second one and a
 * black pill rises over it; a finger gets a round bag in the photo's corner.
 * "hero" is the small one on the slideshow, "look" the large one with its
 * button always out; "spot" is the "look" of the numbered picture (chinni-spots),
 * with the first lines of the description. A magnifier under the mouse, and the
 * pill of a product with choices, open the quick view.
 */
function Card({ card: model }: { card: CardModel }) {
  const { t } = useTranslations();
  const card = tagged(model);
  const inCart = useCartQty(card.id) > 0;
  const { photo, onPointerEnter } = useSecondPhoto(card.id);
  const spot = card.variant === "spot";
  const shape = spot ? "look" : card.variant === "hero" || card.variant === "look" ? card.variant : "tile";
  const [quick, setQuick] = useState<"never" | "open" | "shut">("never");
  const direct = !card.hasOptions && card.price > 0;
  const dyes = dyesOf(card.optionValues);
  return (
    <article className="chinni-card" data-shape={shape} data-stepper={(inCart && direct) || undefined} onPointerEnter={onPointerEnter}>
      <Link href={`/products/${card.id}`} aria-label={card.spoken} className={`chinni-card-link ${focus}`}>
        <div className="chinni-photo">
          <CardPhoto card={card} tile="bg-card" />
          {photo && !card.soldOut && (
            // eslint-disable-next-line @next/next/no-img-element -- shop photos come from any host
            <img src={photo} alt="" className="chinni-photo-second" />
          )}
        </div>
        <div className="chinni-card-words">
          {card.optionValues.length > 1 && dyes && (
            <p className="chinni-dyes">
              {dyes.slice(0, 4).map((d, i) => (
                <i key={i} style={{ background: d }} />
              ))}
              {dyes.length > 4 && <span>+{dyes.length - 4}</span>}
            </p>
          )}
          {card.optionValues.length > 1 && !dyes && (
            <p className="chinni-choices">
              {card.optionValues.slice(0, 3).map((v) => (
                <span key={v}>{v}</span>
              ))}
              {card.optionValues.length > 3 && <span>+{card.optionValues.length - 3}</span>}
            </p>
          )}
          <h3 className="chinni-card-name line-clamp-2 break-words">{card.name}</h3>
          <p className="chinni-price" data-sale={card.was !== null || undefined}>
            {card.was && <s>{formatAmount(card.was)}</s>}
            <span>
              {card.amount} {card.suffix}
            </span>
          </p>
          {card.orderLabel && <p className="chinni-order truncate">{card.orderLabel}</p>}
          <CardText id={card.id} />
          {spot && <SpotText id={card.id} />}
        </div>
      </Link>
      <div className="chinni-act">
        {direct ? (
          <AddControl id={card.id} name={card.name} price={card.price} max={card.max} soldOut={card.soldOut} unit={card.unit} tone="primary" />
        ) : card.hasOptions && shape !== "hero" ? (
          <button type="button" onClick={() => setQuick("open")} aria-haspopup="dialog" className="add-pill" aria-label={`${t("home.quickView")}: ${card.name}`}>
            {t(card.soldOut ? "home.viewProduct" : "productOptions.choose")}
          </button>
        ) : (
          // The card is the same link and is the one read out.
          <Link href={`/products/${card.id}`} tabIndex={-1} aria-hidden className="add-pill">
            {t("home.viewProduct")}
          </Link>
        )}
        {(direct || card.hasOptions) && <CardDetail id={card.id} />}
      </div>
      <CardCompare id={card.id} name={card.name} />
      {card.hasOptions && (
        <div className="chinni-count">
          <CartCount id={card.id} unit={card.unit} />
        </div>
      )}
      {shape === "tile" && (
        // Beside a pill that opens the same it is for the mouse only.
        <button type="button" onClick={() => setQuick("open")} aria-haspopup="dialog" {...(card.hasOptions ? { tabIndex: -1, "aria-hidden": true } : {})} aria-label={`${t("home.quickView")}: ${card.name}`} title={t("home.quickView")} className={`chinni-peek ${focus}`}>
          <SearchIcon className="h-5 w-5" />
        </button>
      )}
      {quick !== "never" && <ChinniQuick id={card.id} name={card.name} open={quick === "open"} onClose={() => setQuick("shut")} />}
    </article>
  );
}

const percentOf = (p: HomeProduct) => (p.oldPrice ? discountPercent(p.price, p.oldPrice) : null) ?? 0;
const deepest = (list: HomeProduct[]) => Math.max(0, ...list.map(percentOf));

/** A row of cards to slide: five on a wide screen, one and a bit under a thumb. */
function Row({ products, sharedLead, size = "wide" }: { products: HomeProduct[]; sharedLead: string | null; size?: "wide" | "side" }) {
  const { ref, onScroll, fits, pos } = useRow();
  return (
    <>
      <ul ref={ref} onScroll={onScroll} className="chinni-row no-scrollbar" data-size={size}>
        {products.map((p) => (
          <li key={p.id}>
            <HomeCard product={p} sharedLead={sharedLead} />
          </li>
        ))}
      </ul>
      <RowLine pos={pos} fits={fits} />
    </>
  );
}

type Shelf = { id: string; name: string; products: HomeProduct[] };

/** The goods behind tabs under one large title. */
function Goods({ shelves, sharedLead }: { shelves: Shelf[]; sharedLead: string | null }) {
  const { t } = useTranslations();
  const base = useId();
  const [picked, setPicked] = useState(shelves[0].id);
  const tabs = useRef(new Map<string, HTMLButtonElement>());
  // A shelf may leave the page when its data is refreshed.
  const at = Math.max(0, shelves.findIndex((s) => s.id === picked));
  const many = shelves.length > 1;
  const onKey = (e: KeyboardEvent) => {
    const last = shelves.length - 1;
    const to = { ArrowRight: at === last ? 0 : at + 1, ArrowLeft: at === 0 ? last : at - 1, Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setPicked(shelves[to].id);
    tabs.current.get(shelves[to].id)?.focus();
  };
  return (
    <Rise as="section" aria-labelledby="home-products" className="chinni-block chinni-wide">
      <h2 id="home-products" className="chinni-h2">
        <Title>{t("home.popular")}</Title>
      </h2>
      {many && (
        <div className="chinni-tabs no-scrollbar">
          <div role="tablist" aria-labelledby="home-products" onKeyDown={onKey}>
            {shelves.map((s, i) => (
              <button
                key={s.id}
                ref={(el) => {
                  if (el) tabs.current.set(s.id, el);
                  else tabs.current.delete(s.id);
                }}
                type="button"
                role="tab"
                id={`${base}-tab-${i}`}
                aria-controls={`${base}-panel-${i}`}
                aria-selected={i === at}
                tabIndex={i === at ? 0 : -1}
                onClick={(e) => {
                  setPicked(s.id);
                  e.currentTarget.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
                }}
                className={focus}
              >
                {s.name}
              </button>
            ))}
          </div>
        </div>
      )}
      {shelves.map((s, i) => (
        <div key={s.id} className="chinni-shelf" {...(many ? { role: "tabpanel", id: `${base}-panel-${i}`, "aria-labelledby": `${base}-tab-${i}`, hidden: i !== at } : {})}>
          <Row products={s.products} sharedLead={sharedLead} />
        </div>
      ))}
    </Rise>
  );
}

/** Section "sale". `until`: the last day of the markdowns, as the owner set it. */
type SaleSection = { title?: string; text?: string; until?: string };

/**
 * The markdowns on sky blue: how deep they go on a yellow slip, three of them
 * as pictures. With the owner's last day the slip counts down to it; once that
 * day is over the block is as without the section, for its words are of a sale that ended.
 */
function Sale({ deals, info }: { deals: HomeProduct[]; info: HomeProps["info"] }) {
  const { t } = useTranslations();
  const section = sectionOf<SaleSection>(info, "sale");
  const left = useLeft(section?.until, section?.sample === true);
  const words = left === "over" ? null : section;
  const top = deepest(deals);
  const shown = deals.filter((p) => p.image).slice(0, 3);
  return (
    <Rise as="section" aria-labelledby="home-deals" className="chinni-block chinni-wide">
      <div className="chinni-sale">
        <div className="chinni-sale-words">
          {left && left !== "over" ? <ChinniUntil left={left} /> : top > 0 && <p className="chinni-slip">{discountLabel(top)}</p>}
          {left && left !== "over" && top > 0 && <p className="chinni-label">{discountLabel(top)}</p>}
          <h2 id="home-deals" className="chinni-h2">
            <Title>{words?.title || t("home.deals")}</Title>
          </h2>
          {words?.text && <p className="chinni-about-text">{words.text}</p>}
          <Go href="/catalog" aria={t("home.allProducts")}>
            {t("home.seeAll")}
          </Go>
        </div>
        {shown.length > 0 && (
          <ul className="chinni-sale-photos">
            {shown.map((p) => (
              <li key={p.id}>
                <Link href={`/products/${p.id}`} aria-label={p.name} className={`chinni-zoom ${focus}`}>
                  <CategoryPhoto src={p.image ?? null} className="h-full w-full" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Rise>
  );
}

/** Cards on one great circle; the arrows, a drag or a press on a side card turn it. */
function Orbit({ categories, name }: { categories: HomeCategory[]; name: string }) {
  const { t } = useTranslations();
  const [at, setAt] = useState(0);
  const from = useRef<number | null>(null);
  const n = categories.length;
  // Few categories go round more than once, so both sides stay filled.
  const rounds = Math.ceil(7 / n);
  const cards = Array.from({ length: n * rounds }, (_, i) => ({ category: categories[i % n], i }));
  const all = cards.length;
  const place = (i: number) => ((((i - at) % all) + all + Math.floor(all / 2)) % all) - Math.floor(all / 2);
  const middle = categories[((at % n) + n) % n];
  const onDown = (e: PointerEvent) => {
    from.current = e.clientX;
  };
  const onUp = (e: PointerEvent) => {
    const moved = from.current === null ? 0 : e.clientX - from.current;
    from.current = null;
    if (Math.abs(moved) > 40) setAt(at + (moved < 0 ? 1 : -1));
  };
  return (
    <Rise as="section" aria-labelledby="home-sections" className="chinni-block chinni-orbit">
      <p className="chinni-kicker">{name}</p>
      <h2 id="home-sections" className="chinni-h1">
        <Title>{t("home.sections")}</Title>
      </h2>
      <div className="chinni-wheel" onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => (from.current = null)} onDragStart={(e) => e.preventDefault()}>
        {cards.map(({ category: c, i }) => {
          const d = place(i);
          const photo = <CategoryPhoto src={c.image} className="h-full w-full" />;
          return (
            <div key={i} className="chinni-wheel-card" data-far={Math.abs(d) > 2 || undefined} style={{ "--turn": d } as React.CSSProperties}>
              {d === 0 ? (
                <Link href={categoryHref(c.id)} aria-label={c.name} className={`chinni-zoom ${focus}`}>
                  {photo}
                </Link>
              ) : (
                <button type="button" tabIndex={-1} aria-hidden onClick={() => setAt(at + d)} className="chinni-zoom">
                  {photo}
                </button>
              )}
            </div>
          );
        })}
      </div>
      <p key={middle.id} className="chinni-wheel-name" aria-live="polite">
        <Link href={categoryHref(middle.id)} className={focus}>
          <span className="chinni-under">{middle.name}</span>
        </Link>
      </p>
      {/* The words of all of them hold the place, so the arrows stay where they are as it turns. */}
      {categories.some((c) => c.description) && (
        <div className="chinni-wheel-text">
          {categories.map((c) => (
            <p key={c.id} className="chinni-about-text" data-on={c.id === middle.id || undefined}>
              {c.description}
            </p>
          ))}
        </div>
      )}
      <Arrows onPrev={() => setAt(at - 1)} onNext={() => setAt(at + 1)}>
        <span className="chinni-wheel-count" aria-hidden>
          {(((at % n) + n) % n) + 1}/{n}
        </span>
      </Arrows>
    </Rise>
  );
}

/** One shelf as a picture and its goods one at a time, under round numbers. */
function Look({ shelf, image, sharedLead }: { shelf: HomeSection; image: string | null; sharedLead: string | null }) {
  const { t } = useTranslations();
  // The markdowns first: the first card may then wear the round sticker.
  const goods = shelf.products
    .filter((p) => p.image)
    .sort((a, b) => percentOf(b) - percentOf(a))
    .slice(0, 3);
  const [at, setAt] = useState(0);
  const shown = goods[at] ?? goods[0];
  if (!shown) return null;
  return (
    <Rise as="section" aria-labelledby="home-look" className="chinni-block chinni-wide chinni-look">
      <Link href={categoryHref(shelf.id)} tabIndex={-1} aria-hidden className="chinni-look-photo chinni-zoom">
        <CategoryPhoto src={image} className="h-full w-full" />
      </Link>
      <div className="chinni-look-card">
        <h2 id="home-look" className="chinni-h3">
          {shelf.name}
        </h2>
        <div key={shown.id} className="chinni-look-one" data-off={percentOf(shown) > 0 || undefined}>
          <HomeCard product={shown} sharedLead={sharedLead} variant="look" />
        </div>
        {goods.length > 1 && (
          <div className="chinni-dots">
            {goods.map((p, i) => (
              <button key={p.id} type="button" aria-label={`${t("home.viewProduct")}: ${p.name}`} aria-pressed={p === shown} onClick={() => setAt(i)} className={focus}>
                <span>{i + 1}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </Rise>
  );
}

/** Every category as a round picture with its name under it. */
function Rounds({ categories }: { categories: HomeCategory[] }) {
  const { t } = useTranslations();
  const { ref, onScroll } = useRow();
  return (
    <Rise as="section" aria-labelledby="home-categories" className="chinni-block chinni-wide">
      <h2 id="home-categories" className="chinni-h2">
        <Title>{t("home.categories")}</Title>
      </h2>
      <ul ref={ref} onScroll={onScroll} className="chinni-rounds no-scrollbar" data-fits={categories.length <= 5 || undefined}>
        {categories.map((c) => (
          <li key={c.id}>
            <Link href={categoryHref(c.id)} className={`chinni-round ${focus}`}>
              <span className="chinni-zoom">
                <CategoryPhoto src={c.image} className="h-full w-full" />
              </span>
              <span className="chinni-round-name">
                <span className="chinni-under">{c.name}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Rise>
  );
}

/** One shelf at a time: a white card in the middle, framed photos of its goods thrown beside it. */
function Showcase({ sections, imageOf, wordsOf }: { sections: HomeSection[]; imageOf: (id: string) => string | null; wordsOf: (id: string) => string | undefined }) {
  const { t } = useTranslations();
  const [at, setAt] = useState(0);
  const shown = sections[at] ?? sections[0];
  const photos = shown.products.filter((p) => p.image).slice(0, 3);
  const top = deepest(shown.products);
  return (
    <Rise as="section" aria-labelledby="home-showcase" className="chinni-block chinni-wide chinni-show">
      <h2 id="home-showcase" className="chinni-h1">
        <Title>{t("nav.catalog")}</Title>
      </h2>
      <div className="chinni-stage" key={shown.id}>
        {photos.map((p, i) => (
          <Link key={p.id} href={`/products/${p.id}`} aria-label={p.name} data-at={i} className={`chinni-frame ${focus}`}>
            <CategoryPhoto src={p.image ?? null} className="h-full w-full" />
            {percentOf(p) > 0 && <span className="chinni-sticker">{discountLabel(percentOf(p))}</span>}
          </Link>
        ))}
        <div className="chinni-show-card">
          <span className="chinni-show-photo">
            <CategoryPhoto src={imageOf(shown.id)} className="h-full w-full" />
          </span>
          {top > 0 && <p className="chinni-label">{discountLabel(top)}</p>}
          <h3 className="chinni-h4">{shown.name}</h3>
          {wordsOf(shown.id) && <p className="chinni-about-text">{wordsOf(shown.id)}</p>}
          <Go href={categoryHref(shown.id)} aria={`${t("home.seeAll")}: ${shown.name}`}>
            {t("home.seeAll")}
          </Go>
        </div>
      </div>
      {sections.length > 1 && (
        <div className="chinni-switch no-scrollbar">
          <div role="group" aria-labelledby="home-showcase">
            {sections.map((s, i) => (
              <button key={s.id} type="button" aria-pressed={s === shown} onClick={() => setAt(i)} className={focus}>
                {s.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </Rise>
  );
}

/** The shop's facts, folded on white slips at the foot of a wide picture. */
function About({ info, orderLead }: { info: HomeProps["info"]; orderLead: string | null }) {
  const { t } = useTranslations();
  const face = useShopFace(info, orderLead);
  // As on the slideshow: beside the sample cover only, never over the shop's own.
  const sample = isSampleCover(info) ? placeOf(info, "about") : null;
  const facts = face.facts;
  if (facts.length === 0) return null;
  return (
    <Rise as="section" aria-labelledby="home-about" className="chinni-block chinni-wide">
      <div className="chinni-about">
        {(face.cover.url || sample) && (
          <div className="chinni-about-photo">
            {sample ? (
              // eslint-disable-next-line @next/next/no-img-element -- the template's own sample picture
              <img src={sample} alt="" loading="lazy" decoding="async" />
            ) : (
              <CoverImg cover={face.cover} alt="" loading="lazy" />
            )}
          </div>
        )}
        <h2 id="home-about" className="chinni-h1">
          <Title>{t("home.about")}</Title>
        </h2>
        <div className="chinni-folds">
          {facts.map((f) =>
            f.detail ? (
              <details key={f.key} name="chinni-facts" className="chinni-fold">
                <summary className={focus}>
                  {f.label}
                  <PlusIcon className="h-5 w-5" strokeWidth={1.6} />
                </summary>
                <p>{f.detail}</p>
              </details>
            ) : (
              <p key={f.key} className="chinni-fold chinni-fold--flat">
                {f.label}
              </p>
            ),
          )}
        </div>
      </div>
    </Rise>
  );
}

/** One shelf's row with its title and bare arrows. */
function SideRow({ shelf, sharedLead }: { shelf: HomeSection; sharedLead: string | null }) {
  const { ref, onScroll, by, fits, atStart, atEnd } = useRow();
  return (
    <section aria-labelledby={`home-row-${shelf.id}`}>
      <div className="chinni-side-head">
        <h3 id={`home-row-${shelf.id}`} className="chinni-h4">
          <Link href={categoryHref(shelf.id)} className={focus}>
            <span className="chinni-under">{shelf.name}</span>
          </Link>
        </h3>
        {!fits && <Arrows bare onPrev={() => by(-1)} onNext={() => by(1)} atStart={atStart} atEnd={atEnd} />}
      </div>
      <ul ref={ref} onScroll={onScroll} className="chinni-row no-scrollbar" data-size="side">
        {shelf.products.map((p) => (
          <li key={p.id}>
            <HomeCard product={p} sharedLead={sharedLead} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A tall picture with words low on it. */
function Poster({ section, image, label }: { section: { id: string; name: string }; image: string | null; label?: string | null }) {
  const { t } = useTranslations();
  return (
    <div className="chinni-poster">
      {image && <CategoryPhoto src={image} className="chinni-poster-photo" />}
      {label && <p className="chinni-label">{label}</p>}
      <h2 className="chinni-h2">{section.name}</h2>
      <Go href={categoryHref(section.id)} tone="light" aria={`${t("home.seeAll")}: ${section.name}`}>
        {t("home.seeAll")}
      </Go>
    </div>
  );
}

/** How to reach the shop, in columns ruled apart. */
function Reach({ info }: { info: HomeProps["info"] }) {
  const { t } = useTranslations();
  const face = useShopFace(info);
  const phone = info?.contacts?.phone?.trim() || null;
  if (face.contacts.length === 0) return null;
  const look = {
    phone: { icon: <PhoneIcon className="h-12 w-12" />, title: t("home.call"), text: phone ? formatPhone(phone) : "" },
    telegram: { icon: <TelegramIcon className="h-12 w-12" />, title: "Telegram", text: info?.contacts?.telegram ? `@${info.contacts.telegram.replace(/^@/, "")}` : "" },
    instagram: { icon: <InstagramIcon className="h-12 w-12" />, title: "Instagram", text: info?.contacts?.instagram ? `@${info.contacts.instagram.replace(/^@/, "")}` : "" },
  };
  const pickup = face.facts.find((f) => f.key === "pickup");
  return (
    <Rise as="section" aria-labelledby="home-reach" className="chinni-block chinni-wide chinni-reach">
      <h2 id="home-reach" className="chinni-h3">
        <Title>{t("home.contactsAria")}</Title>
      </h2>
      <ul tabIndex={-1}>
        {face.contacts.map((c) => (
          <li key={c.key}>
            <a href={c.href} {...(c.key === "phone" ? {} : { target: "_blank", rel: "noopener noreferrer" })} className={focus}>
              {look[c.key].icon}
              <span className="chinni-h4">{look[c.key].title}</span>
              <span className="chinni-reach-text">{look[c.key].text}</span>
            </a>
          </li>
        ))}
        {pickup?.detail && (
          <li>
            <div>
              <PinIcon className="h-12 w-12" />
              <span className="chinni-h4">{pickup.label}</span>
              <span className="chinni-reach-text">{pickup.detail}</span>
            </div>
          </li>
        )}
      </ul>
    </Rise>
  );
}

/** The categories' names running across the window. */
function Ticker({ names }: { names: string[] }) {
  const strip = Array.from({ length: Math.ceil(12 / names.length) }, () => names).flat();
  return (
    <div className="chinni-ticker" aria-hidden>
      {[0, 1].map((k) => (
        <p key={k}>
          {strip.map((s, i) => (
            <span key={i}>{s}</span>
          ))}
        </p>
      ))}
    </div>
  );
}

/** The last shelf: its picture stays while three of its goods pass on white cards. */
function Passing({ shelf, image }: { shelf: HomeSection; image: string | null }) {
  const { t } = useTranslations();
  return (
    <section aria-label={shelf.name} className="chinni-block chinni-wide chinni-pass">
      <div className="chinni-pass-stay">
        <Poster section={shelf} image={image} />
      </div>
      <ul>
        {shelf.products
          .filter((p) => p.image)
          .slice(0, 3)
          .map((p) => (
            <li key={p.id}>
              <Rise className="chinni-pass-card">
                <Link href={`/products/${p.id}`} tabIndex={-1} aria-hidden className="chinni-zoom">
                  <CategoryPhoto src={p.image ?? null} className="h-full w-full" />
                </Link>
                {percentOf(p) > 0 && <p className="chinni-label">{discountLabel(percentOf(p))}</p>}
                <h3 className="chinni-h4">{p.name}</h3>
                <Go href={`/products/${p.id}`} aria={`${t("home.viewProduct")}: ${p.name}`}>
                  {t("home.viewProduct")}
                </Go>
              </Rise>
            </li>
          ))}
      </ul>
    </section>
  );
}

/** Three tall pictures leaning on each other; one straightens under the pointer. */
function Fan({ categories }: { categories: HomeCategory[] }) {
  const { t } = useTranslations();
  return (
    <Rise as="section" aria-labelledby="home-fan" className="chinni-block chinni-wide">
      <h2 id="home-fan" className="chinni-h1">
        <Title>{t("home.wholeCatalog")}</Title>
      </h2>
      <ul className="chinni-fan no-scrollbar">
        {categories.map((c) => (
          <li key={c.id}>
            <Poster section={c} image={c.image} />
          </li>
        ))}
      </ul>
    </Rise>
  );
}

function Home({ info, categories, products, sections, sharedLead, banners = [] }: HomeProps) {
  const { t } = useTranslations();
  const imageOf = (id: string) => categories.find((c) => c.id === id)?.image ?? null;
  const pictured = categories.filter((c) => c.image);
  const marked = dealsOf(products, sections);
  const shelves: Shelf[] = [{ id: "new", name: t("home.newArrivals"), products }, ...sections];
  const held = shelves.flatMap((s) => s.products).filter((p, i, all) => all.findIndex((q) => q.id === p.id) === i);
  // The large picture goes to a shelf with a markdown, so its card wears the round sticker.
  const look = sections.find((s) => deepest(s.products) > 0) ?? sections[0];
  const [side, below, last] = sections.filter((s) => s !== look);

  return (
    <>
      {info && <ChinniHero info={info} orderLead={sharedLead} products={held} banners={banners} />}
      {products.length > 0 ? (
        <Goods shelves={shelves} sharedLead={sharedLead} />
      ) : (
        <StatePanel className="mt-10" icon={<BoxIcon className="h-7 w-7" />} title={t("home.emptyTitle")} body={t("home.emptyBody")} />
      )}
      {/* A single markdown keeps its label in the row; two make a block. */}
      {marked.length > 1 && <Sale deals={marked} info={info} />}
      {pictured.length > 2 && <Orbit categories={pictured} name={info?.name ?? ""} />}
      <ChinniSpots info={info} known={held} sharedLead={sharedLead}>
        {look && <Look shelf={look} image={imageOf(look.id)} sharedLead={sharedLead} />}
      </ChinniSpots>
      {(pictured.length > 4 || (categories.length > 0 && pictured.length < 3)) && <Rounds categories={categories} />}
      {sectionOf(info, "press") && <ChinniPress info={info} />}
      {sections.length > 1 && <Showcase sections={sections} imageOf={imageOf} wordsOf={(id) => categories.find((c) => c.id === id)?.description} />}
      <About info={info} orderLead={sharedLead} />
      {side && (
        <Rise className="chinni-block chinni-wide chinni-side">
          <Poster section={side} image={imageOf(side.id)} label={deepest(side.products) > 0 ? discountLabel(deepest(side.products)) : null} />
          <div className="chinni-side-rows">
            <SideRow shelf={side} sharedLead={sharedLead} />
            {below && <SideRow shelf={below} sharedLead={sharedLead} />}
          </div>
        </Rise>
      )}
      {sectionOf(info, "care") && <ChinniCare info={info} />}
      <Reach info={info} />
      {categories.length > 2 && <Ticker names={categories.slice(0, 12).map((c) => c.name)} />}
      {last && <Passing shelf={last} image={imageOf(last.id)} />}
      {sectionOf(info, "reviews") && <ChinniReviews info={info} />}
      {pictured.length > 5 && <Fan categories={pictured.slice(-3)} />}
      {sectionOf(info, "newsletter") && <ChinniLetter info={info} />}
    </>
  );
}

export const chinni: SohaParts = { Intro, Home, Card };

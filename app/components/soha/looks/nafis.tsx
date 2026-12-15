"use client";

import Link from "@/app/components/ShopLink";
import { useTranslations } from "@/hooks/useTranslations";
import { formatAmount } from "@/lib/format";
import { AddControl, CartCount } from "../../AddControl";
import { HomeCard, type HomeCategory, type HomeProduct } from "../../HomeContent";
import { CardPhoto, type CardModel } from "../../ProductCard";
import { StatePanel } from "../../StatePanel";
import { ArrowRightIcon, BoxIcon } from "../../icons/ShopIcons";
import { CategoryPhoto, SeeAll, SohaAbout, categoryHref, focus, gridLimits, useShopFace, type HomeProps, type IntroProps, type SohaParts } from "../parts";

// Nafis: clothes, an evening menswear house, after the owner's own picture
// (FORENZO, 2026-12-15), drawn as close to it as the shop's data allows: an
// espresso night; the shop's name in gold serif capitals in the bar and
// again on the cover; the cover from edge to edge with the shop's line in
// large cream capitals, a short gold rule and an outlined gold button; the
// section titles centred between gold hairlines; photo cards with round
// corners. The picture's own words (its "Menswear", the italic motto, the
// paragraph) have no field in a shop's data, so they are left out rather
// than invented. Paint: app/soha/nafis.css.

/** The cover line: large while it is short, smaller once it runs long (up to 140 characters). */
function lineSize(text: string): string {
  if (text.length <= 24) return "text-[38px] leading-[1.02] lg:text-[68px] lg:leading-[1]";
  if (text.length <= 60) return "text-[29px] leading-[1.08] lg:text-[50px] lg:leading-[1.04]";
  return "text-[23px] leading-[1.14] lg:text-[36px]";
}

/** Nothing above the bar: the picture opens on its bar. */
function Intro() {
  return null;
}

/** The outlined gold button to the catalogue. */
function CatalogButton() {
  const { t } = useTranslations();
  return (
    <Link href="/catalog" className={`nafis-outline nafis-caps inline-flex h-12 items-center gap-4 px-6 ${focus}`}>
      {t("home.heroCta")}
      <ArrowRightIcon className="h-4 w-4 text-[#d4ad72]" strokeWidth={1.5} />
    </Link>
  );
}

/** The cover's words: the name in gold, the line in cream capitals, a gold rule, the button. */
function CoverWords({ name, tagline }: { name: string; tagline: string | null }) {
  return (
    <>
      {/* The bar's h1 already names the shop: this is its second showing, as in the picture. */}
      {name && (
        <p aria-hidden className="nafis-gold max-w-full break-words font-head text-[30px] font-semibold uppercase leading-none tracking-[0.12em] lg:text-[44px]">
          {name}
        </p>
      )}
      {tagline && (
        <p className={`mt-7 max-w-[9.5em] break-words font-head font-medium uppercase tracking-[0.01em] text-on-band lg:mt-10 ${lineSize(tagline)}`}>{tagline}</p>
      )}
      <span aria-hidden className="mt-7 block h-px w-14 bg-[#d4ad72]/80 lg:mt-9" />
      <div className="mt-7 lg:mt-9">
        <CatalogButton />
      </div>
    </>
  );
}

/**
 * Under the bar: the cover from edge to edge, most of a phone's screen, the
 * words on its left over the night shade, a mouse mark at its foot. Without
 * a cover the words stand on the night; with neither the page opens on its
 * categories.
 */
function AfterBar({ info }: IntroProps) {
  const face = useShopFace(info);
  const covered = face.cover.url !== null;
  if (!covered && !face.tagline) return null;

  if (!covered) {
    return (
      <section className="-mx-4 keep-round bg-band px-6 pb-12 pt-10 lg:mx-0 lg:rounded-[14px] lg:mt-6 lg:px-16 lg:py-20">
        <CoverWords name={face.name} tagline={face.tagline} />
      </section>
    );
  }
  return (
    <section className="relative -mx-4 h-[min(68svh,600px)] min-h-[470px] keep-round overflow-hidden bg-band lg:mx-0 lg:mt-6 lg:h-[600px] lg:rounded-[14px] lg:min-h-0">
      {/* eslint-disable-next-line @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */}
      <img
        src={face.cover.url ?? undefined}
        alt=""
        decoding="async"
        fetchPriority="high"
        onError={face.cover.onError}
        className="nafis-photo absolute inset-0 h-full w-full object-cover object-[62%_center] lg:object-[center_22%]"
      />
      <div aria-hidden className="nafis-scrim absolute inset-0" />
      <div className="relative flex h-full max-w-[560px] flex-col justify-center px-6 pb-8 pt-6 lg:px-16 lg:pb-0">
        <CoverWords name={face.name} tagline={face.tagline} />
      </div>
      {/* The picture's scroll mark: a mouse outline with its wheel. */}
      <span aria-hidden className="keep-round absolute bottom-5 left-1/2 flex h-[30px] w-[18px] -translate-x-1/2 justify-center rounded-full border border-[#d4ad72]/70 pt-1.5 lg:bottom-7">
        <span className="keep-round block h-[7px] w-[2px] rounded-full bg-[#d4ad72]/80" />
      </span>
    </section>
  );
}

/** The one label, a small night tab with gold capitals on the photo's corner: a markdown in coral. */
function tagged(card: CardModel): CardModel {
  if (!card.pill) return card;
  const tone = card.pill.kind === "sale" ? "text-[#f0a184] tabular-nums" : card.pill.kind === "soldOut" ? "text-[#c9b9a3]" : "text-[#e3c58f]";
  return {
    ...card,
    pill: {
      ...card.pill,
      className: `keep-round absolute left-2 top-2 rounded-full bg-[#17100a]/85 px-2.5 py-[5px] text-[10px] font-semibold uppercase leading-none tracking-[0.16em] ${tone}`,
    },
  };
}

/**
 * The card: the packshot on a warm stone tile with round corners, the name
 * in cream and the price in gold under it. The "+" is a gold disc on the
 * photo's corner for a product with no choices; one with sizes is chosen on
 * its page and shows only its count there.
 */
function Card({ card: model }: { card: CardModel }) {
  const card = tagged(model);
  return (
    <article className="relative flex h-full min-w-0 flex-col">
      <Link href={`/products/${card.id}`} aria-label={card.spoken} className={`group flex min-w-0 flex-col ${focus}`}>
        <div className="r-tile overflow-hidden">
          <CardPhoto card={card} tile="bg-[#d9ccb9]" />
        </div>
        <h3 className="mt-3 line-clamp-2 break-words text-[13.5px] font-medium leading-[18px] text-ink lg:text-[14.5px] lg:leading-5">{card.name}</h3>
        <p className={`mt-1 flex flex-wrap items-baseline gap-x-1.5 text-[13.5px] leading-5 tabular-nums lg:text-[14.5px] ${card.soldOut ? "text-muted" : card.was ? "text-[#f0a184]" : "text-[#d4ad72]"}`}>
          <span className="whitespace-nowrap font-semibold">
            {card.amount} {card.suffix}
          </span>
          {card.was && <s className="whitespace-nowrap text-[12.5px] text-muted">{formatAmount(card.was)}</s>}
        </p>
        {card.orderLabel && <p className="mt-0.5 truncate text-[12.5px] leading-[18px] text-muted">{card.orderLabel}</p>}
      </Link>
      {/* Laid over the photo; only the control takes taps. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 aspect-card">
        <div className="absolute inset-x-2 bottom-2 flex justify-end">
          {card.hasOptions ? (
            <CartCount id={card.id} unit={card.unit} />
          ) : (
            <AddControl id={card.id} name={card.name} price={card.price} max={card.max} soldOut={card.soldOut} unit={card.unit} shape="corner" />
          )}
        </div>
      </div>
    </article>
  );
}

/**
 * A section's title, centred: the shop's name in small spaced capitals
 * between two gold hairlines over the first one, the title in serif capitals.
 */
function Head({ id, title, eyebrow }: { id: string; title: string; eyebrow?: string | null }) {
  return (
    <div className="mb-6 text-center lg:mb-10">
      {eyebrow && (
        <p aria-hidden className="nafis-eyebrow mb-2.5 flex items-center justify-center gap-4 lg:mb-4 lg:gap-6">
          <span className="nafis-hair h-px w-12 shrink-0 lg:w-40" />
          <span className="min-w-0 truncate">{eyebrow}</span>
          <span className="nafis-hair--r h-px w-12 shrink-0 lg:w-40" />
        </p>
      )}
      <h2 id={id} className="break-words font-head text-[32px] font-medium uppercase leading-[1.05] tracking-[0.05em] text-ink lg:text-[54px]">
        {title}
      </h2>
    </div>
  );
}

/** "Hammasi" under a grid: the outlined gold button, centred. */
function AllLink({ href, aria }: { href: string; aria: string }) {
  const { t } = useTranslations();
  return (
    <div className="mt-8 flex justify-center lg:mt-12">
      <SeeAll href={href} label={t("home.seeAll")} aria={aria} className="nafis-outline nafis-caps h-12 gap-4 px-7">
        <ArrowRightIcon className="h-4 w-4 text-[#d4ad72]" strokeWidth={1.5} />
      </SeeAll>
    </div>
  );
}

/**
 * The categories as tall photo cards with round corners, the name in serif
 * capitals over the foot of each. Two to a phone screen with the next one at
 * the edge; a wide screen sets up to four in a row and scrolls beyond that.
 */
function Categories({ categories, eyebrow }: { categories: HomeCategory[]; eyebrow: string | null }) {
  const { t } = useTranslations();
  const n = categories.length;
  const scroll = n > 2;
  const tile = !scroll
    ? "min-w-0 flex-1"
    : `w-[calc(46%-5px)] shrink-0 snap-start ${n > 4 ? "lg:w-[calc(24%-15px)]" : "lg:w-auto lg:min-w-0 lg:flex-1"}`;
  return (
    <section aria-labelledby="home-categories" className="mt-10 lg:mt-20">
      <Head id="home-categories" title={t("home.categories")} eyebrow={eyebrow} />
      <ul className={`flex gap-2.5 lg:gap-5 ${scroll ? "no-scrollbar -mx-4 snap-x snap-mandatory scroll-px-4 overflow-x-auto px-4 lg:mx-0 lg:scroll-px-0 lg:px-0" : ""}`}>
        {categories.map((c) => (
          <li key={c.id} className={tile}>
            <Link href={categoryHref(c.id)} className={`r-card group relative block overflow-hidden bg-panel ${focus}`}>
              <CategoryPhoto src={c.image} className="aspect-[3/4] w-full motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.03]" />
              <span aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#0e0906]/90 via-[#0e0906]/45 to-transparent" />
              <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 px-3.5 pb-3.5 lg:px-5 lg:pb-5">
                <span className="min-w-0 truncate font-head text-[15.5px] font-semibold uppercase leading-[1.15] tracking-[0.04em] text-on-band lg:text-[24px] lg:tracking-[0.05em]">{c.name}</span>
                <ArrowRightIcon className="mb-0.5 h-4 w-4 shrink-0 text-[#d4ad72] motion-safe:transition-transform motion-safe:group-hover:translate-x-1" strokeWidth={1.5} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Home({ info, categories, products, sections, total, sharedLead }: HomeProps) {
  const { t } = useTranslations();
  const shelved = sections.length > 0;
  const hide = gridLimits(products.length, shelved, 2, 4);
  const grid = "grid grid-cols-2 gap-x-2.5 gap-y-[26px] sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-5 lg:gap-y-10";
  // The shop's name over the first title only, as the picture's "Our collections".
  const name = info?.name?.trim() || null;
  const firstIsCategories = categories.length > 0;

  return (
    <>
      {firstIsCategories && <Categories categories={categories} eyebrow={name} />}

      <section aria-labelledby="home-products" className="mt-14 lg:mt-24">
        <Head id="home-products" title={shelved ? t("home.newArrivals") : t("home.popular")} eyebrow={firstIsCategories ? null : name} />
        {products.length > 0 ? (
          <>
            <div className={grid}>
              {products.map((p, i) => (
                <div key={p.id} className={`min-w-0 ${hide(i)}`}>
                  <HomeCard product={p} sharedLead={sharedLead} />
                </div>
              ))}
            </div>
            {total > products.length && <AllLink href="/catalog" aria={t("home.allProducts")} />}
          </>
        ) : (
          <StatePanel icon={<BoxIcon className="h-7 w-7" />} title={t("home.emptyTitle")} body={t("home.emptyBody")} />
        )}
      </section>

      {products.length > 0 &&
        sections.map((s) => (
          <section key={s.id} aria-labelledby={`home-shelf-${s.id}`} className="mt-14 lg:mt-24">
            <Head id={`home-shelf-${s.id}`} title={s.name} />
            <ul className={grid}>
              {s.products.map((p: HomeProduct, i) => (
                <li key={p.id} className={`min-w-0 ${i >= 4 ? "max-sm:hidden" : ""} ${i >= 6 ? "max-lg:hidden" : ""} ${i >= 4 ? "lg:hidden" : ""}`}>
                  <HomeCard product={p} sharedLead={sharedLead} />
                </li>
              ))}
            </ul>
            <AllLink href={categoryHref(s.id)} aria={`${t("home.seeAll")}: ${s.name}`} />
          </section>
        ))}

      <SohaAbout info={info} orderLead={sharedLead} />
    </>
  );
}

export const nafis: SohaParts = { Intro, AfterBar, Home, Card };

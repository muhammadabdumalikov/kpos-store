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

// Atelye: clothes, after the tailoring houses' own shops (references from the
// owner's research, 2026-12-15: Zegna Su Misura, VELMONT, Vörd, NORVEN,
// HALDOR). Cream paper and one espresso: the bar, the cover, the block that
// closes the page. The shop's line set once, large, in the serif and in its
// own case; everything else small and quiet: spaced capitals for labels,
// packshots on stone tiles, the name and the price in plain type. Square
// corners, no gold, no ornaments: the shop's photographs bring the colour.
// Paint: app/soha/atelye.css.

/** The cover line: large while it is short, smaller once it runs long (up to 140 characters). */
function lineSize(text: string): string {
  if (text.length <= 32) return "text-[42px] leading-[1.04] lg:text-[68px]";
  if (text.length <= 70) return "text-[33px] leading-[1.08] lg:text-[52px]";
  return "text-[26px] leading-[1.14] lg:text-[38px]";
}

/** Above the bar: the delivery terms on a strip a shade darker than the bar. */
function Intro({ info }: IntroProps) {
  const face = useShopFace(info);
  if (!face.delivery) return null;
  return (
    <p className="atelye-label atelye-label-sm flex min-h-8 items-center justify-center bg-gray-950 px-4 py-1.5 text-center leading-4 text-on-band/80">
      <span className="min-w-0 truncate">{face.delivery}</span>
    </p>
  );
}

/** The cream button to the catalogue. */
function CatalogButton() {
  const { t } = useTranslations();
  return (
    <Link
      href="/catalog"
      className={`atelye-label mt-6 inline-flex h-12 items-center gap-3 bg-card px-6 text-ink transition-colors hover:bg-white lg:mt-8 ${focus}`}
    >
      {t("home.catalog")}
      <ArrowRightIcon className="h-4 w-4" strokeWidth={1.6} />
    </Link>
  );
}

/**
 * Under the bar: the cover from edge to edge, most of a phone's screen, with
 * the shop's line and the button at its foot over a shade. Without a cover
 * the line stands on espresso; with neither the page opens on its categories.
 */
function AfterBar({ info }: IntroProps) {
  const face = useShopFace(info);
  const covered = face.cover.url !== null;
  if (!covered && !face.tagline) return null;
  const line = face.tagline && (
    <p className={`max-w-[17ch] break-words font-head font-normal text-on-band ${lineSize(face.tagline)}`}>{face.tagline}</p>
  );

  if (!covered) {
    return (
      <section className="-mx-4 bg-band px-4 pb-10 pt-9 lg:mx-0 lg:mt-6 lg:px-14 lg:py-16">
        {line}
        <CatalogButton />
      </section>
    );
  }
  return (
    <section className="relative -mx-4 h-[min(72svh,600px)] min-h-[440px] overflow-hidden bg-band lg:mx-0 lg:mt-6 lg:h-[560px] lg:min-h-0">
      {/* A wide screen crops a shop's upright photo hard: keep the upper part, where a model's face is. */}
      {/* eslint-disable-next-line @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */}
      <img src={face.cover.url ?? undefined} alt="" decoding="async" fetchPriority="high" onError={face.cover.onError} className="absolute inset-0 h-full w-full object-cover lg:object-[center_22%]" />
      <div aria-hidden className="atelye-scrim absolute inset-0" />
      <div className="absolute inset-x-0 bottom-0 px-4 pb-7 lg:inset-y-0 lg:flex lg:max-w-[52%] lg:flex-col lg:items-start lg:justify-center lg:px-14 lg:pb-0">
        {line}
        <CatalogButton />
      </div>
    </section>
  );
}

/** The one label, a small cream tab on the photo's corner: a markdown in brick red. */
function tagged(card: CardModel): CardModel {
  if (!card.pill) return card;
  const tone = card.pill.kind === "sale" ? "text-[#9a3b2a] tabular-nums" : card.pill.kind === "soldOut" ? "text-muted" : "text-ink";
  return {
    ...card,
    pill: { ...card.pill, className: `atelye-label atelye-label-sm absolute left-0 top-0 bg-card px-2 py-[6px] leading-none ${tone}` },
  };
}

/**
 * The card: the packshot on a stone tile, the name and the price under it in
 * plain type. The "+" is a small cream square on the photo's corner for a
 * product with no choices; one with sizes is chosen on its page and shows
 * only its count there.
 */
function Card({ card: model }: { card: CardModel }) {
  const card = tagged(model);
  return (
    <article className="relative flex h-full min-w-0 flex-col">
      <Link href={`/products/${card.id}`} aria-label={card.spoken} className={`group flex min-w-0 flex-col ${focus}`}>
        <CardPhoto card={card} tile="bg-panel" />
        <h3 className="mt-2.5 line-clamp-2 break-words text-[13.5px] font-medium leading-[18px] text-ink lg:text-[14.5px] lg:leading-5">{card.name}</h3>
        <p className={`mt-1 flex flex-wrap items-baseline gap-x-1.5 text-[13.5px] leading-5 tabular-nums lg:text-[14.5px] ${card.soldOut ? "text-muted" : card.was ? "text-[#9a3b2a]" : "text-ink"}`}>
          <span className="whitespace-nowrap font-semibold">
            {card.amount} {card.suffix}
          </span>
          {card.was && <s className="whitespace-nowrap text-[12.5px] text-muted">{formatAmount(card.was)}</s>}
        </p>
        {card.orderLabel && <p className="mt-0.5 truncate text-[12.5px] leading-[18px] text-muted">{card.orderLabel}</p>}
      </Link>
      {/* Laid over the photo; only the control takes taps. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 aspect-card">
        <div className="absolute inset-x-1.5 bottom-1.5 flex justify-end">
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

/** A section's title in the serif, "Hammasi" as small underlined capitals on its right. */
function Head({ id, title, all }: { id: string; title: string; all?: { href: string; aria: string } | null }) {
  const { t } = useTranslations();
  return (
    <div className="mb-4 flex items-end justify-between gap-4 lg:mb-7">
      <h2 id={id} className="min-w-0 break-words font-head text-[29px] font-normal leading-[1.1] text-ink lg:text-[42px]">
        {title}
      </h2>
      {all && (
        <SeeAll href={all.href} label={t("home.seeAll")} aria={all.aria} className="atelye-label -mb-2.5 shrink-0 text-ink underline decoration-1 underline-offset-[5px]" />
      )}
    </div>
  );
}

/**
 * The categories as tall photographs, the name in spaced capitals under
 * each. They scroll sideways, a card and a half to a phone screen; a wide
 * screen sets up to four in a row and scrolls beyond that.
 */
function Categories({ categories }: { categories: HomeCategory[] }) {
  const { t } = useTranslations();
  const n = categories.length;
  const scroll = n > 2;
  const tile = !scroll
    ? "min-w-0 flex-1"
    : `w-[calc(62%-8px)] shrink-0 snap-start ${n > 4 ? "lg:w-[calc(23%-15px)]" : "lg:w-auto lg:min-w-0 lg:flex-1"}`;
  return (
    <section aria-labelledby="home-categories" className="mt-10 lg:mt-16">
      <Head id="home-categories" title={t("home.categories")} />
      <ul className={`flex gap-2.5 lg:gap-5 ${scroll ? "no-scrollbar -mx-4 snap-x snap-mandatory scroll-px-4 overflow-x-auto px-4 lg:mx-0 lg:scroll-px-0 lg:px-0" : ""}`}>
        {categories.map((c) => (
          <li key={c.id} className={tile}>
            <Link href={categoryHref(c.id)} className={`group block ${focus}`}>
              <span className="block overflow-hidden bg-panel">
                <CategoryPhoto src={c.image} className="aspect-[4/5] w-full motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.03]" />
              </span>
              {/* The arrow follows the name: at a card's far edge it read as the next card's. */}
              <span className="atelye-label mt-3 flex items-center gap-2 text-ink">
                <span className="min-w-0 truncate">{c.name}</span>
                <ArrowRightIcon className="h-4 w-4 shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-1" strokeWidth={1.6} />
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
  const grid = "grid grid-cols-2 gap-x-2.5 gap-y-7 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-5 lg:gap-y-10";

  return (
    <>
      {categories.length > 0 && <Categories categories={categories} />}

      <section aria-labelledby="home-products" className="mt-11 lg:mt-20">
        <Head
          id="home-products"
          title={shelved ? t("home.newArrivals") : t("home.popular")}
          all={total > products.length ? { href: "/catalog", aria: t("home.allProducts") } : null}
        />
        {products.length > 0 ? (
          <div className={grid}>
            {products.map((p, i) => (
              <div key={p.id} className={`min-w-0 ${hide(i)}`}>
                <HomeCard product={p} sharedLead={sharedLead} />
              </div>
            ))}
          </div>
        ) : (
          <StatePanel icon={<BoxIcon className="h-7 w-7" />} title={t("home.emptyTitle")} body={t("home.emptyBody")} />
        )}
      </section>

      {products.length > 0 &&
        sections.map((s) => (
          <section key={s.id} aria-labelledby={`home-shelf-${s.id}`} className="mt-12 lg:mt-20">
            <Head id={`home-shelf-${s.id}`} title={s.name} all={{ href: categoryHref(s.id), aria: `${t("home.seeAll")}: ${s.name}` }} />
            <ul className={grid}>
              {s.products.map((p: HomeProduct, i) => (
                <li key={p.id} className={`min-w-0 ${i >= 4 ? "max-sm:hidden" : ""} ${i >= 6 ? "max-lg:hidden" : ""} ${i >= 4 ? "lg:hidden" : ""}`}>
                  <HomeCard product={p} sharedLead={sharedLead} />
                </li>
              ))}
            </ul>
          </section>
        ))}

      <SohaAbout info={info} orderLead={sharedLead} />
    </>
  );
}

export const atelye: SohaParts = { Intro, AfterBar, Home, Card };

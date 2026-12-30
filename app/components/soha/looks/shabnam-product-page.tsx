"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */

import Link from "@/app/components/ShopLink";
import { useEffect, useState } from "react";
import { usePrice } from "@/hooks/usePrice";
import { useTranslations } from "@/hooks/useTranslations";
import { toAmount } from "@/lib/format";
import { pageTexts, type PageStory, type PageText, type ProductPage } from "@/lib/product-page";
import type { StoreInfo, StoreProduct } from "@/lib/store-api";
import { sectionOf, type SectionLink } from "@/lib/theme-sections";
import type { ProductViewProduct } from "../../ProductView";
import { productDetail } from "../motion";
import { categoryHref, focus } from "../parts";
import { Fold, Rise, Title } from "./shabnam-bits";

// What Shabnam's product page tells about one product, after the same blocks
// of the Eurus demo: folding sections and the goods that go with it beside the
// photos; under them the description on sage, the facts in two columns, a
// picture and a text turn about, the steps of a routine.
// The first four come from the product itself (lib/product-page), the steps
// and the folds every product shares from the shop's sections `routine` and
// `productFolds`. A block without its own words is not there at all.
// Paint: app/soha/shabnam-product-page.css.

const isSample = (product: ProductViewProduct) => product.id.startsWith("sample-");

/** Marks the theme's sample words in the owner's preview. */
function Demo() {
  const { t } = useTranslations();
  return <span className="shabnam-demo">{t("shabnam.sample")}</span>;
}

/** Whether the page has words of its own; the description then stands under the photos, not in a fold. */
export const hasStory = (page: ProductPage | null | undefined) => Boolean(page && page.folds.length + page.facts.length + page.stories.length > 0);

type FoldsSection = { items?: PageText[] };

/** The product's own folding sections, then those the shop writes once for all ("Yetkazish va qaytarish"). */
export function PageFolds({ product, info }: { product: ProductViewProduct; info: StoreInfo | null }) {
  const shared = sectionOf<FoldsSection>(info, "productFolds");
  const own = product.page?.folds ?? [];
  const common = pageTexts(shared?.items, 4);
  const fold = (f: PageText, demo: boolean, key: string) => (
    <Fold key={key} title={f.title}>
      {demo && <Demo />}
      <p className="whitespace-pre-line break-words">{f.text}</p>
    </Fold>
  );
  return (
    <>
      {own.map((f, i) => fold(f, isSample(product), `own-${i}`))}
      {common.map((f, i) => fold(f, shared?.sample === true, `shop-${i}`))}
    </>
  );
}

/** Tall cards of the products the shop put with this one. */
export function Together({ product }: { product: ProductViewProduct }) {
  const { t } = useTranslations();
  const { format } = usePrice();
  const [found, setFound] = useState<StoreProduct[]>([]);
  // A string, so that a new array of the same ids asks for nothing again.
  const ids = (product.page?.together ?? []).filter((id) => id !== product.id).join("\n");
  useEffect(() => {
    if (!ids) return;
    let live = true;
    // A deleted or failed one is left out; the rest stand.
    void Promise.all(ids.split("\n").map((id) => productDetail(id).catch(() => null))).then((all) => live && setFound(all.filter((p) => p !== null)));
    return () => {
      live = false;
    };
  }, [ids]);
  if (!ids || found.length === 0) return null;
  return (
    <section aria-labelledby="shabnam-together" className="shabnam-together">
      <h2 id="shabnam-together">{t("shabnam.together")}</h2>
      <ul className="no-scrollbar">
        {found.map((p) => {
          const price = toAmount(p.priceOut);
          const photo = p.images?.[1] ?? p.image;
          return (
            <li key={p.id}>
              <Link href={`/products/${encodeURIComponent(p.id)}`} className={focus}>
                {photo && <img src={photo} alt="" loading="lazy" />}
                <span>
                  <b className="line-clamp-2 break-words">{p.name}</b>
                  {price > 0 && format(price)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The description, in the middle of a sage band. */
export function AboutBand({ product }: { product: ProductViewProduct }) {
  const { t } = useTranslations();
  const text = product.description?.trim();
  if (!text || !hasStory(product.page)) return null;
  return (
    <section aria-labelledby="shabnam-about-product" className="shabnam-about shabnam-bleed">
      <h2 id="shabnam-about-product" className="shabnam-h2">
        <Title text={t("shabnam.aboutProduct")} />
      </h2>
      {isSample(product) && <Demo />}
      <p className="whitespace-pre-line break-words">{text}</p>
    </section>
  );
}

/** What it is made of: folding rows, two columns on a wide screen. */
export function FactRows({ product }: { product: ProductViewProduct }) {
  const { t } = useTranslations();
  const facts = product.page?.facts ?? [];
  if (facts.length === 0) return null;
  return (
    <section aria-labelledby="shabnam-made-of" className="shabnam-made">
      <h2 id="shabnam-made-of" className="shabnam-h2">
        <Title text={t("shabnam.madeOf")} />
      </h2>
      {isSample(product) && <Demo />}
      <div>
        {facts.map((f, i) => (
          <Fold key={i} title={f.title}>
            <p className="whitespace-pre-line break-words">{f.text}</p>
          </Fold>
        ))}
      </div>
    </section>
  );
}

/** Half a picture, half a text; every second one the other way round. */
export function Stories({ product }: { product: ProductViewProduct }) {
  const stories: PageStory[] = product.page?.stories ?? [];
  if (stories.length === 0) return null;
  return (
    <div className="shabnam-halves shabnam-bleed">
      {stories.map((s, i) => (
        <section key={i} aria-labelledby={`shabnam-half-${i}`}>
          <img src={s.picture} alt="" loading="lazy" />
          <Rise>
            <h2 id={`shabnam-half-${i}`}>{s.title}</h2>
            {isSample(product) && <Demo />}
            <p className="whitespace-pre-line break-words">{s.text}</p>
          </Rise>
        </section>
      ))}
    </div>
  );
}

type RoutineStep = { title?: string; text?: string; picture?: string; button?: string; link?: SectionLink };
type RoutineSection = { title?: string; steps?: RoutineStep[] };

/** Where a step's button goes; null for an address that is not a page. */
function linkHref(link: SectionLink | undefined): string | null {
  if (!link?.value) return null;
  if (link.type === "product") return `/products/${encodeURIComponent(link.value)}`;
  if (link.type === "category") return categoryHref(link.value);
  return /^(https?:\/\/|\/(?!\/))/.test(link.value) ? link.value : null;
}

/** The steps of a routine: one open at a time, its picture large beside them, or inside it on a phone. */
export function Routine({ info }: { info: StoreInfo | null }) {
  const { t } = useTranslations();
  const section = sectionOf<RoutineSection>(info, "routine");
  const [open, setOpen] = useState(0);
  const steps = (section?.steps ?? []).filter((s) => s.title?.trim()).slice(0, 5);
  if (!section || steps.length < 2) return null;
  const sample = section.sample === true;
  const pictures = steps.some((s) => s.picture);
  return (
    <section aria-labelledby="shabnam-routine" className="shabnam-routine">
      <h2 id="shabnam-routine" className="shabnam-h2">
        <Title text={section.title?.trim() || t("shabnam.routine")} />
      </h2>
      {sample && <Demo />}
      <div className="shabnam-bleed" data-plain={!pictures || undefined}>
        <ol>
          {steps.map((s, i) => {
            const on = i === open;
            // A sample category is nobody's shelf once the shop has goods of its own.
            const href = sample && !info?.samples?.empty ? null : linkHref(s.link);
            return (
              <li key={i} data-on={on || undefined}>
                <h3>
                  <button type="button" aria-expanded={on} aria-controls={`shabnam-step-${i}`} onClick={() => setOpen(i)} className={focus}>
                    <span>
                      <small>{t("shabnam.step").replace("{n}", String(i + 1))}</small>
                      <span className="break-words">{s.title}</span>
                    </span>
                    {s.picture && <img src={s.picture} alt="" loading="lazy" />}
                  </button>
                </h3>
                <div id={`shabnam-step-${i}`} hidden={!on}>
                  {s.text && <p className="whitespace-pre-line break-words">{s.text}</p>}
                  {href && s.button && (
                    <Link href={href} className={`shabnam-btn shabnam-btn--ink ${focus}`}>
                      {s.button}
                    </Link>
                  )}
                  {s.picture && <img src={s.picture} alt="" loading="lazy" />}
                </div>
              </li>
            );
          })}
        </ol>
        {pictures && (
          <div aria-hidden className="shabnam-routine-view">
            {steps.map((s, i) => s.picture && <img key={i} src={s.picture} alt="" loading="lazy" data-on={i === open || undefined} />)}
          </div>
        )}
      </div>
    </section>
  );
}

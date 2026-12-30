"use client";

import Link from "@/app/components/ShopLink";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { usePreviewHref } from "@/context/StoreThemeContext";
import { usePrice } from "@/hooks/usePrice";
import { useTranslations } from "@/hooks/useTranslations";
import { toCatalogProduct, type CatalogProduct } from "@/lib/catalog-pages";
import { onOrderLabel, stockOf } from "@/lib/stock";
import { getStoreProducts, type StoreCategory, type StoreInfo, type StoreProduct } from "@/lib/store-api";
import { getStoreSlugClient } from "@/lib/store-slug";
import { pagePreview, withDemoPictures } from "@/lib/theme-preview";
import { sectionOf } from "@/lib/theme-sections";
import { CloseIcon, SearchIcon } from "../../icons/ShopIcons";
import { categoryHref, focus } from "../parts";
import { productDetail } from "../motion";

// Shabnam's search: a white band in the bar's place with a list under it, the
// page still in sight below. Before anything is typed the list offers the
// owner's own words and goods (section "search") or, without them, the shop's
// categories and four of its goods; from the second letter on, what the shop's
// catalogue answers. Every word offered comes from a name in that answer, so it
// always finds something. Paint: app/soha/shabnam-search.css.

/** What the owner may set (dashboard, Sections). All of it optional. */
export type SearchSection = {
  size?: "panel" | "wide";
  terms?: { text: string }[];
  products?: { product: string }[];
  /** How many goods the list shows, 2 to 10. */
  count?: number;
};

/** The shop's own goods and categories offered before typing. */
const FIRST_GOODS = 4;
const LIVE_GOODS = 6;
const WORDS = 3;
const MIN_LETTERS = 2;
const PAUSE_MS = 250;
/** Asked for at once: more than is shown, so the offered words have names to come from. */
const ASKED = 20;

type Found = { products: CatalogProduct[]; total: number };
const NOTHING: Found = { products: [], total: 0 };

const plain = (text: string) => text.replace(/['ʻʼ‘’`´]/g, "").toLowerCase();

let emptyShop: Promise<boolean> | null = null;
/** In the owner's preview: does the shop have no goods at all? Then the theme's samples stand in. */
function shopIsEmpty(): Promise<boolean> {
  emptyShop ??= getStoreProducts({ page: 1, limit: 1, slug: getStoreSlugClient() }).then(
    (r) => r.total === 0,
    () => {
      emptyShop = null;
      return false;
    },
  );
  return emptyShop;
}

async function find(term: string, signal: AbortSignal): Promise<Found> {
  const r = await getStoreProducts({ search: term || undefined, page: 1, limit: ASKED, slug: getStoreSlugClient(), signal });
  const preview = pagePreview();
  let list: StoreProduct[] = r.products;
  let total = r.total;
  if (preview && total === 0 && (await shopIsEmpty())) {
    const { goodsOf, searchGoods } = await import("@/lib/theme-samples");
    list = term ? searchGoods(preview, term) : goodsOf(preview);
    total = list.length;
  } else if (preview) list = withDemoPictures(list, preview);
  return { products: list.map(toCatalogProduct), total };
}

/** Words that must not end an offered phrase. */
const LOOSE_END = new Set(["va", "bilan", "uchun", "ham", "и", "с", "для", "на", "в", "and", "with", "for", "of"]);

/** "argan" → "argan sutli zardob", "argan moyi": pieces of the found names, from the typed word on. */
function phrases(term: string, products: CatalogProduct[]): string[] {
  const want = plain(term);
  const length = want.split(/\s+/).length + 2;
  const out = new Map<string, string>();
  for (const p of products) {
    const words = p.name.trim().split(/\s+/);
    const from = words.findIndex((_, i) => plain(words.slice(i).join(" ")).startsWith(want));
    if (from < 0) continue;
    let piece = words.slice(from, from + length);
    const stop = piece.findIndex((w) => /[,;:.()]$/.test(w));
    if (stop >= 0) piece = piece.slice(0, stop + 1);
    while (piece.length > 1 && LOOSE_END.has(plain(piece[piece.length - 1]))) piece = piece.slice(0, -1);
    const text = piece.join(" ").replace(/[,;:.()]+$/, "").toLowerCase();
    const key = plain(text);
    // The search must find it as written, and it must say more than a word's ending ("zardob" → "zardobi").
    const more = piece.length > want.split(" ").length || key.length > want.length + 2;
    if (more && !out.has(key) && plain(p.name).includes(key)) out.set(key, text);
    if (out.size === WORDS) break;
  }
  return [...out.values()];
}

function Item({ product: p, category, onGo }: { product: CatalogProduct; category?: string; onGo: () => void }) {
  const { t } = useTranslations();
  const { format, partsFrom } = usePrice();
  const [broken, setBroken] = useState(false);
  const { soldOut, onOrder } = stockOf(p.quantity, p.preorder);
  const from = partsFrom(p.price);
  const state = soldOut ? t("product.soldOut") : onOrder ? onOrderLabel(t("preorder.label"), p.leadTime) : null;
  return (
    <li>
      <Link href={`/products/${p.id}`} onClick={onGo} className={focus}>
        <span className="shabnam-find-photo">
          {p.image && !broken && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.image} alt="" loading="lazy" decoding="async" onError={() => setBroken(true)} />
          )}
        </span>
        <span className="shabnam-find-words">
          {category && <span className="shabnam-find-kind">{category}</span>}
          <span className="shabnam-find-name">{p.name}</span>
          <span className="shabnam-find-price" data-sale={p.oldPrice ? true : undefined}>
            <span>{p.priceFrom ? `${from.amount} ${from.suffix}` : format(p.price, p.quantityType)}</span>
            {p.oldPrice ? <s>{format(p.oldPrice, p.quantityType)}</s> : null}
          </span>
          {state && <span className="shabnam-find-state">{state}</span>}
        </span>
      </Link>
    </li>
  );
}

function Body({ info, categories, onClose }: { info: StoreInfo | null; categories: StoreCategory[]; onClose: () => void }) {
  const { t } = useTranslations();
  const router = useRouter();
  const keep = usePreviewHref();
  const own = sectionOf<SearchSection>(info, "search");
  const picked = (own?.products ?? []).map((x) => x.product).join(",");
  const count = own?.count ? Math.min(10, Math.max(2, Math.round(own.count))) : null;

  const field = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(() => new URLSearchParams(window.location.search).get("q") ?? "");
  const term = value.trim().replace(/\s+/g, " ");
  const live = term.length >= MIN_LETTERS;
  const [first, setFirst] = useState<Found | null>(null);
  // The last answer stays while the next one is on its way.
  const [answer, setAnswer] = useState<{ term: string; found: Found | null } | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    field.current?.focus();
    field.current?.select();
  }, []);

  useEffect(() => {
    const stop = new AbortController();
    const chosen = picked
      ? Promise.all(picked.split(",").map((id) => productDetail(id))).then((l) => l.filter((p) => p !== null).map(toCatalogProduct))
      : Promise.resolve([]);
    chosen
      .then(async (list) => {
        if (list.length > 0) return { products: list, total: list.length };
        const all = await find("", stop.signal);
        const ready = all.products.filter((p) => !stockOf(p.quantity, p.preorder).soldOut);
        // The shop's own "popular" marks first, then the newest.
        return { products: [...ready.filter((p) => p.popular), ...ready.filter((p) => !p.popular)], total: all.total };
      })
      .then((found) => !stop.signal.aborted && setFirst(found))
      // Without the first goods the field still works.
      .catch(() => !stop.signal.aborted && setFirst(NOTHING));
    return () => stop.abort();
  }, [picked]);

  useEffect(() => {
    if (!live) return;
    const stop = new AbortController();
    const timer = window.setTimeout(() => {
      find(term, stop.signal)
        .then((found) => !stop.signal.aborted && setAnswer({ term, found }))
        .catch(() => !stop.signal.aborted && setAnswer({ term, found: null }));
    }, PAUSE_MS);
    return () => {
      window.clearTimeout(timer);
      stop.abort();
    };
  }, [term, live, retry]);

  const searchHref = (q: string) => `/catalog?q=${encodeURIComponent(q)}`;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(keep(term ? searchHref(term) : "/catalog"));
    onClose();
  };

  const waiting = live && answer?.term !== term;
  const shown = live ? answer : null;
  const found = live ? (shown?.found ?? null) : first;
  const failed = live && !waiting && shown?.found === null;
  const none = live && !waiting && !failed && found?.products.length === 0;
  const goods = found?.products.slice(0, live ? (count ?? LIVE_GOODS) : picked ? 10 : (count ?? FIRST_GOODS)) ?? [];

  const words: { text: string; href: string }[] = [];
  if (live && !none && shown?.found) {
    const said = plain(shown.term);
    for (const text of phrases(shown.term, shown.found.products)) words.push({ text, href: searchHref(text) });
    for (const c of categories.filter((c) => plain(c.name).includes(said)).slice(0, 2)) words.push({ text: c.name, href: categoryHref(c.id) });
  } else if (!live || none) {
    if (own?.terms?.length) for (const { text } of own.terms) words.push({ text, href: searchHref(text) });
    else for (const c of categories.slice(0, FIRST_GOODS)) words.push({ text: c.name, href: categoryHref(c.id) });
  }
  const list = words.length > 0 || goods.length > 0 || none || failed;

  return (
    <div className="shabnam-find-band">
      <button type="button" onClick={onClose} aria-label={t("common.close")} className={`shabnam-find-close ${focus}`}>
        <CloseIcon className="h-6 w-6" strokeWidth={1.2} />
      </button>
      <div className="shabnam-find-box">
        <form onSubmit={submit} role="search" className="shabnam-find-form">
          <input
            ref={field}
            type="search"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              // The browser's Escape would only empty the field first.
              if (e.key === "Escape") {
                e.preventDefault();
                onClose();
              }
            }}
            placeholder={t("common.search")}
            aria-label={t("header.searchAria")}
            enterKeyHint="search"
            autoComplete="off"
            maxLength={100}
          />
          <button type="submit" aria-label={t("header.searchAria")} className={focus}>
            <SearchIcon className="h-6 w-6" strokeWidth={1.3} />
          </button>
        </form>
        {list && (
          <div className="shabnam-find-list" aria-busy={waiting || undefined}>
            <div className="shabnam-find-scroll">
              {words.length > 0 && (
                <section aria-labelledby="shabnam-find-words">
                  <h2 id="shabnam-find-words">{t("shabnam.searchIdeas")}</h2>
                  <ul className="shabnam-find-terms">
                    {words.map((w) => (
                      <li key={w.href}>
                        <Link href={w.href} onClick={onClose} className={focus}>
                          {w.text}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <section aria-labelledby="shabnam-find-goods">
                <h2 id="shabnam-find-goods">{t("shabnam.searchGoods")}</h2>
                {none && (
                  <p className="shabnam-find-note">
                    {t("catalog.emptySearchTitle")}. {t("catalog.emptySearchBodyPlain")}.
                  </p>
                )}
                {failed && (
                  <p className="shabnam-find-note">
                    {t("shabnam.searchFailed")}{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setAnswer(null);
                        setRetry((n) => n + 1);
                      }}
                      className={focus}
                    >
                      {t("common.retry")}
                    </button>
                  </p>
                )}
                {goods.length > 0 && (
                  <ul className="shabnam-find-goods">
                    {goods.map((p) => (
                      <Item key={p.id} product={p} category={categories.find((c) => c.id === p.categoryId)?.name} onGo={onClose} />
                    ))}
                  </ul>
                )}
              </section>
            </div>
            {live && goods.length > 0 && (
              <Link href={searchHref(term)} onClick={onClose} className={`shabnam-find-all ${focus}`}>
                {t("shabnam.searchAll")}
                {!waiting && found && ` (${found.total})`}
              </Link>
            )}
          </div>
        )}
        <p className="sr-only" role="status">
          {live && !waiting && found ? (none ? t("catalog.emptySearchTitle") : t("catalog.count").replace("{count}", String(found.total))) : ""}
        </p>
      </div>
    </div>
  );
}

export function ShabnamSearch({ open, onClose, info, categories }: { open: boolean; onClose: () => void; info: StoreInfo | null; categories: StoreCategory[] }) {
  const { t } = useTranslations();
  const ref = useRef<HTMLDialogElement>(null);
  const wide = sectionOf<SearchSection>(info, "search")?.size === "wide";
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!open) {
      if (dialog.open) dialog.close();
      return;
    }
    // Under the charcoal line, for as long as it is on screen.
    const place = () => {
      const line = document.querySelector(".shabnam-top")?.getBoundingClientRect().bottom ?? 0;
      dialog.style.setProperty("--find-top", `${Math.max(0, Math.round(line))}px`);
    };
    place();
    if (!dialog.open) dialog.showModal();
    dialog.querySelector("input")?.focus();
    window.addEventListener("scroll", place, { passive: true });
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place);
      window.removeEventListener("resize", place);
    };
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="shabnam-find"
      data-size={wide ? "wide" : undefined}
      aria-label={t("nav.search")}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {open && <Body info={info} categories={categories} onClose={onClose} />}
    </dialog>
  );
}

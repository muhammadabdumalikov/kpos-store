"use client";

import Link from "@/app/components/ShopLink";
import { useState, useSyncExternalStore } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import { SORT_VALUES, type SortValue } from "@/lib/catalog-sort";
import { SORT_LABEL_KEYS } from "../../CatalogToolbar";
import { focus } from "../parts";
import { useHasDeals } from "./javon-chrome";
import { QatorSheet } from "./qator-sheet";

// The catalogue's own controls in Juft, in place of the category tabs, the
// count and the order: where the list stands, how many photos go in a row
// (two, four or eight; on a phone two, three or one, from a strip under the
// thumb) and one panel for the order and the category. The grid that follows
// takes its columns from the attributes here (app/soha/juft.css).

const WIDE = [2, 4, 8] as const;
const PHONE = [2, 3, 1] as const;
type View = { wide: (typeof WIDE)[number]; phone: (typeof PHONE)[number] };

// Kept for the visit, so the next category opens the same way.
const KEY = "kpos-juft-view";
const FIRST: View = { wide: 4, phone: 2 };
let view: View | null = null;
const listeners = new Set<() => void>();
function readView(): View {
  if (!view) {
    let saved: Partial<View> = {};
    try {
      saved = JSON.parse(window.sessionStorage.getItem(KEY) ?? "{}") as Partial<View>;
    } catch {
      // storage is blocked or holds something else: the usual view
    }
    view = { wide: WIDE.find((n) => n === saved.wide) ?? FIRST.wide, phone: PHONE.find((n) => n === saved.phone) ?? FIRST.phone };
  }
  return view;
}
function setView(next: Partial<View>) {
  view = { ...readView(), ...next };
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(view));
  } catch {
    // as above
  }
  listeners.forEach((f) => f());
}
const useView = () =>
  useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => void listeners.delete(f);
    },
    readView,
    () => FIRST
  );

type Go = (next: { category?: string; sort?: SortValue; q?: string; sale?: boolean }) => void;

export function JuftTools({
  heading,
  categories,
  category,
  sale,
  query,
  sort,
  total,
  go,
}: {
  /** What is listed: the category, the markdowns or what was searched for. */
  heading: string;
  categories: { id: string; name: string }[];
  category: string;
  sale: boolean;
  query: string;
  sort: SortValue;
  total: number;
  go: Go;
}) {
  const { t } = useTranslations();
  const { wide, phone } = useView();
  const [open, setOpen] = useState(false);
  const deals = useHasDeals(true) || sale;
  const whole = !category && !sale && !query;
  const next = PHONE[(PHONE.indexOf(phone) + 1) % PHONE.length];
  const choice = (key: string, on: boolean, name: string, pick: () => void) => (
    <li key={key}>
      <button type="button" aria-pressed={on} onClick={pick} className={`juft-pick ${focus}`}>
        {name}
      </button>
    </li>
  );
  const filter = (
    <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className={`juft-fade ${focus}`}>
      {t("catalog.filter")}
    </button>
  );
  return (
    <div className="juft-tools" data-wide={wide} data-phone={phone}>
      <nav aria-label={t("nav.catalog")} className="juft-crumbs">
        <Link href="/" className={focus}>
          {t("nav.home")}
        </Link>
        {whole ? (
          <span aria-current="page">{t("nav.catalog")}</span>
        ) : (
          <>
            <Link href="/catalog" className={focus}>
              {t("nav.catalog")}
            </Link>
            <span aria-current="page">{heading}</span>
          </>
        )}
      </nav>
      <div role="group" aria-label={t("catalog.view")} className="juft-views">
        <span aria-hidden>{t("catalog.view")}</span>
        {WIDE.map((n) => (
          <button key={n} type="button" aria-pressed={n === wide} onClick={() => setView({ wide: n })} className={`juft-pick ${focus}`}>
            {n}
          </button>
        ))}
      </div>
      <div className="juft-filter">{filter}</div>

      <div className="juft-strip">
        <button type="button" onClick={() => setView({ phone: next })} className={focus}>
          {t("catalog.view")} {next}
        </button>
        {filter}
      </div>

      <QatorSheet from="right" open={open} onClose={() => setOpen(false)} label={t("catalog.filter")} head={<span>{t("catalog.filter")}</span>}>
        <div className="juft-choices">
          <h3>{t("catalog.sortAria")}</h3>
          <ul>{SORT_VALUES.map((v) => choice(v, v === sort, t(SORT_LABEL_KEYS[v]), () => go({ sort: v })))}</ul>
          {(categories.length > 0 || deals) && (
            <>
              <h3>{t("home.categories")}</h3>
              <ul>
                {choice("", !category && !sale, t("common.all"), () => go({ category: "", sale: false }))}
                {deals && choice("sale", sale, t("home.deals"), () => go({ category: "", sale: true }))}
                {categories.map((c) => choice(c.id, c.id === category, c.name, () => go({ category: c.id, sale: false })))}
              </ul>
            </>
          )}
        </div>
        <div className="juft-choices-foot">
          <button type="button" onClick={() => setOpen(false)} className={`qator-button ${focus}`}>
            {t("catalog.show").replace("{count}", String(total))}
          </button>
        </div>
      </QatorSheet>
    </div>
  );
}

"use client";
/* eslint-disable @next/next/no-img-element -- shop photos come from any host */

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "@/app/components/ShopLink";
import { isWeighed, usePrice } from "@/hooks/usePrice";
import { useTranslations } from "@/hooks/useTranslations";
import type { CatalogProduct } from "@/lib/catalog-pages";
import { clearCompared, MOST_COMPARED, showCompare, toggleCompared, useCompared } from "@/lib/compare";
import { formatAmount, toAmount } from "@/lib/format";
import { toOldPrice } from "@/lib/product-badges";
import { optionGroups } from "@/lib/product-options";
import { productPage } from "@/lib/product-page";
import { priceVaries } from "@/lib/product-variants";
import { onOrderLabel, stockOf } from "@/lib/stock";
import type { StoreProduct } from "@/lib/store-api";
import { AddControl } from "../../AddControl";
import { BoxIcon, ChevronDownIcon, CloseIcon } from "../../icons/ShopIcons";
import { productDetail } from "../motion";
import { focus } from "../parts";
import { useChinniWords } from "./chinni-catalog-words";
import { ChinniQuick } from "./chinni-quick";
import { useCatalogWords } from "./shabnam-catalog-words";

// Goods side by side, after Gathergoods: up to four in a tray beside the list
// (on a phone at the foot of the window), then a table over the page. The table
// has only what the shop wrote about its goods: a line nobody of them fills is
// not there. Paint: app/soha/chinni-catalog.css.

type Names = { categories: { id: string; name: string }[]; tagsName: string };

/** The products of the tray in full; undefined while one is on its way, null when it did not come. */
function useFull(ids: string[]): Map<string, StoreProduct | null> {
  const [got, setGot] = useState<Map<string, StoreProduct | null>>(new Map());
  const key = ids.join("|");
  useEffect(() => {
    let live = true;
    for (const id of key.split("|").filter(Boolean)) void productDetail(id).then((p) => live && setGot((m) => (m.has(id) && m.get(id) === p ? m : new Map(m).set(id, p))));
    return () => {
      live = false;
    };
  }, [key]);
  return got;
}

export function ChinniCompare({ known, ...names }: Names & { /** The list on screen, for the pictures at once. */ known: ReadonlyMap<string, CatalogProduct> }) {
  const w = useChinniWords();
  const { t } = useTranslations();
  const { ids } = useCompared();
  const full = useFull(ids);
  const [open, setOpen] = useState(false);
  const [folded, setFolded] = useState(false);
  const imageOf = (id: string) => known.get(id)?.image ?? full.get(id)?.image ?? null;
  const nameOf = (id: string) => known.get(id)?.name ?? full.get(id)?.name ?? "";
  return (
    <aside aria-label={w.compareTitle} className="chinni-tray4" data-folded={folded || undefined}>
      <div className="chinni-tray4-in">
        <p className="chinni-tray4-head">
          <span aria-live="polite">
            {w.upTo.replace("{n}", String(MOST_COMPARED))} <small>({ids.length}/{MOST_COMPARED})</small>
          </span>
          <button type="button" aria-expanded={!folded} aria-label={folded ? w.unfold : w.fold} onClick={() => setFolded((f) => !f)} className={`chinni-tray4-fold ${focus}`}>
            <ChevronDownIcon className="h-5 w-5" strokeWidth={2} />
          </button>
          <button type="button" aria-label={t("common.close")} onClick={() => showCompare(false)} className={`chinni-tray4-x ${focus}`}>
            <CloseIcon className="h-5 w-5" strokeWidth={2} />
          </button>
        </p>
        <ul>
          {Array.from({ length: MOST_COMPARED }, (_, i) => {
            const id = ids[i];
            return (
              <li key={id ?? `none-${i}`} data-none={!id || undefined}>
                {id && (
                  <>
                    {imageOf(id) ? <img src={imageOf(id)!} alt={nameOf(id)} /> : <BoxIcon className="h-7 w-7" strokeWidth={1.2} />}
                    <Cross id={id} name={nameOf(id)} />
                  </>
                )}
              </li>
            );
          })}
        </ul>
        <p className="chinni-tray4-foot">
          <button type="button" disabled={ids.length < 2} onClick={() => setOpen(true)} aria-haspopup="dialog" className={`chinni-go chinni-go--wide ${focus}`}>
            {w.compare}
          </button>
          <button type="button" disabled={ids.length === 0} onClick={clearCompared} className={`chinni-tray4-clear ${focus}`}>
            {w.clear}
          </button>
        </p>
      </div>
      {open && ids.length > 0 && <Table ids={ids} full={full} imageOf={imageOf} nameOf={nameOf} onClose={() => setOpen(false)} {...names} />}
    </aside>
  );
}

function Cross({ id, name }: { id: string; name: string }) {
  const w = useChinniWords();
  return (
    <button type="button" aria-label={w.remove.replace("{name}", name)} onClick={() => toggleCompared(id)} className={`chinni-cross ${focus}`}>
      <CloseIcon className="h-3 w-3" strokeWidth={3} />
    </button>
  );
}

function Choose({ id, name }: { id: string; name: string }) {
  const w = useChinniWords();
  const [quick, setQuick] = useState<"never" | "open" | "shut">("never");
  return (
    <>
      <button type="button" aria-haspopup="dialog" aria-label={`${w.choose}: ${name}`} onClick={() => setQuick("open")} className={`chinni-go chinni-go--wide ${focus}`}>
        {w.choose}
      </button>
      {quick !== "never" && <ChinniQuick id={id} name={name} open={quick === "open"} onClose={() => setQuick("shut")} />}
    </>
  );
}

function Buy({ p }: { p: StoreProduct }) {
  const w = useChinniWords();
  const { t } = useTranslations();
  const price = toAmount(p.priceOut);
  const { max, soldOut } = stockOf(p.quantity, p.preorder);
  if (optionGroups(p.options).length > 0 && !soldOut) return <Choose id={p.id} name={p.name} />;
  // Nothing to put in the cart: its page says more.
  if (price <= 0 || soldOut)
    return (
      <Link href={`/products/${p.id}`} aria-label={`${w.more}: ${p.name}`} data-tone="light" className={`chinni-go chinni-go--wide ${focus}`}>
        {w.more}
      </Link>
    );
  return <AddControl id={p.id} name={p.name} price={price} max={max} soldOut={false} unit={isWeighed(p.quantityType) ? t("common.unitKg") : null} tone="primary" />;
}

function Table({ ids, full, imageOf, nameOf, onClose, categories, tagsName }: Names & { ids: string[]; full: Map<string, StoreProduct | null>; imageOf: (id: string) => string | null; nameOf: (id: string) => string; onClose: () => void }) {
  const { t } = useTranslations();
  const w = useChinniWords();
  const f = useCatalogWords();
  const { parts, partsFrom } = usePrice();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
  }, []);
  const goods = ids.map((id) => full.get(id));

  const priceOf = (p: StoreProduct): ReactNode => {
    const price = toAmount(p.priceOut);
    if (price <= 0) return t("product.priceOnRequest");
    const old = toOldPrice(p.oldPrice, price);
    const { amount, suffix } = priceVaries(p.variants) ? partsFrom(price) : parts(price, p.quantityType);
    return (
      <span className="chinni-price" data-sale={old !== null || undefined}>
        {old && <s>{formatAmount(old)}</s>}
        <span>
          {amount} {suffix}
        </span>
      </span>
    );
  };
  const stock = (p: StoreProduct) => {
    const { soldOut, onOrder } = stockOf(p.quantity, p.preorder);
    return soldOut ? f.out : onOrder ? onOrderLabel(w.order, p.leadTime) : f.in;
  };
  const facts = (p: StoreProduct) => productPage(p.page)?.facts ?? [];
  const names = (of: (p: StoreProduct) => { name: string }[]) => [...new Set(goods.flatMap((p) => (p ? of(p).map((g) => g.name) : [])))];
  const rows: { name: string; of: (p: StoreProduct) => ReactNode; long?: boolean }[] = [
    { name: w.about, long: true, of: (p) => p.description?.trim() },
    { name: f.price, of: priceOf },
    { name: w.stock, of: stock },
    { name: w.category, of: (p) => categories.find((c) => c.id === p.categoryId)?.name },
    { name: f.brand, of: (p) => p.brand?.trim() },
    { name: tagsName, of: (p) => p.tags?.join(", ") },
    ...names((p) => optionGroups(p.options)).map((name) => ({ name, of: (p: StoreProduct) => optionGroups(p.options).find((g) => g.name === name)?.values.join(", ") })),
    ...names((p) => facts(p).map((x) => ({ name: x.title }))).map((name) => ({ name, of: (p: StoreProduct) => facts(p).find((x) => x.title === name)?.text })),
  ];
  return (
    <dialog ref={ref} aria-label={w.compareTitle} onClose={onClose} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()} className="chinni-versus">
      <button type="button" aria-label={t("common.close")} onClick={() => ref.current?.close()} className={`chinni-versus-x ${focus}`}>
        <CloseIcon className="h-5 w-5" strokeWidth={2} />
      </button>
      <div className="chinni-versus-in">
        <h2 className="chinni-h4">{w.compareTitle}</h2>
        <div className="chinni-versus-scroll" tabIndex={0} role="group" aria-label={w.compareTitle}>
          <table style={{ "--n": ids.length } as React.CSSProperties}>
            <thead>
              <tr>
                {ids.map((id, i) => (
                  <th key={id} scope="col">
                    <span className="chinni-versus-photo">
                      {imageOf(id) ? <img src={imageOf(id)!} alt="" /> : <BoxIcon className="h-12 w-12" strokeWidth={1.1} />}
                      <Cross id={id} name={nameOf(id)} />
                    </span>
                    <Link href={`/products/${id}`} className={`chinni-versus-name ${focus}`}>
                      <span className="chinni-under">{nameOf(id)}</span>
                    </Link>
                    <span className="chinni-versus-buy">{goods[i] ? <Buy p={goods[i]} /> : <small role="status">{goods[i] === null ? w.gone : w.loading}</small>}</span>
                  </th>
                ))}
              </tr>
            </thead>
            {rows.map((row) => {
              const cells = goods.map((p) => (p ? row.of(p) : null));
              if (!cells.some(Boolean)) return null;
              return (
                <tbody key={row.name}>
                  <tr>
                    <th colSpan={ids.length} scope="rowgroup">
                      <span>{row.name}</span>
                    </th>
                  </tr>
                  <tr>
                    {cells.map((c, i) => (
                      <td key={ids[i]} data-long={row.long || undefined}>
                        {c ? (
                          <div>{c}</div>
                        ) : (
                          <>
                            <span aria-hidden>—</span>
                            <span className="sr-only">{w.unknown}</span>
                          </>
                        )}
                      </td>
                    ))}
                  </tr>
                </tbody>
              );
            })}
          </table>
        </div>
      </div>
    </dialog>
  );
}

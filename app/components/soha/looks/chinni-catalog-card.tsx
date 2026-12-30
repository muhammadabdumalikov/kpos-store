"use client";

import { createContext, useContext } from "react";
import Link from "@/app/components/ShopLink";
import { MOST_COMPARED, toggleCompared, useCompared } from "@/lib/compare";
import { focus } from "../parts";
import { useChinniWords } from "./chinni-catalog-words";

// What a card says more in Chinni's catalogue (chinni-catalog.tsx): the lines of
// the description and "details" in the list view, a box to tick while goods are
// being compared. On every other page the card is as it was.

export const CatalogContext = createContext<{
  /** The goods stand as lines; the descriptions by product id once they are read. */
  texts: ReadonlyMap<string, string> | null;
  comparing: boolean;
}>({ texts: null, comparing: false });

export function CardText({ id }: { id: string }) {
  const text = useContext(CatalogContext).texts?.get(id);
  return text ? <p className="chinni-card-text">{text}</p> : null;
}

export function CardDetail({ id }: { id: string }) {
  const { texts } = useContext(CatalogContext);
  const w = useChinniWords();
  // The card is the same link and is the one read out.
  return texts ? (
    <Link href={`/products/${id}`} tabIndex={-1} aria-hidden className="chinni-card-detail">
      {w.more}
    </Link>
  ) : null;
}

export function CardCompare({ id, name }: { id: string; name: string }) {
  return useContext(CatalogContext).comparing ? <Box id={id} name={name} /> : null;
}

function Box({ id, name }: { id: string; name: string }) {
  const w = useChinniWords();
  const { ids } = useCompared();
  const on = ids.includes(id);
  return (
    <label className="chinni-card-compare" title={on ? undefined : w.upTo.replace("{n}", String(MOST_COMPARED))}>
      <input type="checkbox" checked={on} disabled={!on && ids.length >= MOST_COMPARED} onChange={() => toggleCompared(id)} aria-label={(on ? w.remove : w.add).replace("{name}", name)} className={focus} />
    </label>
  );
}

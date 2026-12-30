"use client";

import { createContext, useContext } from "react";

/** What the catalogue tells the cards in it (shabnam-catalog.tsx); empty on every other page. */
export const CatalogContext = createContext<{
  /** Descriptions by product id, once a list that shows them is on. */
  texts: ReadonlyMap<string, string> | null;
  /** A large picture stands under the list: none among the products. */
  calm: boolean;
}>({ texts: null, calm: false });

/** The first lines of the product's description, in the catalogue's list view. */
export function ListText({ id }: { id: string }) {
  const text = useContext(CatalogContext).texts?.get(id);
  return text ? <p className="shabnam-below-text">{text}</p> : null;
}

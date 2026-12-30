"use client";

import { useSyncExternalStore } from "react";
import { getStoreSlugClient } from "./store-slug";
import { storageKey } from "./theme-preview";

// The goods a shopper put side by side: their ids, in the order they were
// picked, kept in this browser per shop. A theme draws the rest.

export const MOST_COMPARED = 4;
export type Compared = { on: boolean; ids: string[] };

const NONE: Compared = { on: false, ids: [] };
const key = () => storageKey(`kpos:compare:${getStoreSlugClient() ?? ""}`);
const listeners = new Set<() => void>();
let state: Compared | null = null;

function clean(raw: unknown): Compared {
  const { on, ids } = (typeof raw === "object" && raw !== null ? raw : {}) as { on?: unknown; ids?: unknown };
  return { on: on === true, ids: Array.isArray(ids) ? [...new Set(ids.filter((x): x is string => typeof x === "string" && x !== ""))].slice(0, MOST_COMPARED) : [] };
}

function read(): Compared {
  if (state) return state;
  try {
    state = clean(JSON.parse(window.localStorage.getItem(key()) ?? "null"));
  } catch {
    state = NONE;
  }
  return state;
}

function write(next: Compared) {
  state = next;
  try {
    window.localStorage.setItem(key(), JSON.stringify(next));
  } catch {
    // Private mode or a full store: it lasts as long as the page.
  }
  listeners.forEach((tell) => tell());
}

function subscribe(tell: () => void) {
  listeners.add(tell);
  // Another tab of the same shop.
  const heard = (e: StorageEvent) => {
    if (e.key !== key()) return;
    state = null;
    tell();
  };
  window.addEventListener("storage", heard);
  return () => {
    listeners.delete(tell);
    window.removeEventListener("storage", heard);
  };
}

export const useCompared = (): Compared => useSyncExternalStore(subscribe, read, () => NONE);
export const showCompare = (on: boolean) => write({ ...read(), on });
export const clearCompared = () => write({ ...read(), ids: [] });

/** Puts a product in or takes it out; a fifth one is not taken. */
export function toggleCompared(id: string) {
  const { on, ids } = read();
  if (ids.includes(id)) write({ on, ids: ids.filter((x) => x !== id) });
  else if (ids.length < MOST_COMPARED) write({ on, ids: [...ids, id] });
}

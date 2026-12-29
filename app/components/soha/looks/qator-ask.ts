import { useSyncExternalStore } from "react";
import type { CardModel } from "../../ProductCard";

// The product whose "+" was pressed. Qator's and Juft's cards are many and on every page;
// the panel that opens is one, drawn by the bar (qator-chrome.tsx, juft-chrome.tsx).

export type QuickAsk = Pick<CardModel, "id" | "name" | "amount" | "suffix" | "was" | "photos">;
/** `path`: the page it was asked on; on any other the panel is shut. Null once it was closed. */
type Quick = { card: QuickAsk; path: string | null };

let quick: Quick | null = null;
const listeners = new Set<() => void>();
const set = (next: Quick | null) => {
  quick = next;
  listeners.forEach((f) => f());
};

export const openQuick = (card: QuickAsk) => set({ card, path: window.location.pathname });
/** The card stays, so that the panel keeps its content while it slides away. */
export const closeQuick = () => quick?.path && set({ ...quick, path: null });

export function useQuick(): Quick | null {
  return useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => void listeners.delete(f);
    },
    () => quick,
    () => null
  );
}

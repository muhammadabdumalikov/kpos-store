// What was just put in the cart, for the notice Libos's bar drops from its bag
// (libos-chrome.tsx). A plain window event: the page and the bar are drawn
// apart and share no provider.

export type NoticeItem = { id: string; name: string; image: string | null; price: number; choice: string | null };

const EVENT = "libos:added";

export function announceAdded(items: NoticeItem[]) {
  if (items.length > 0) window.dispatchEvent(new CustomEvent<NoticeItem[]>(EVENT, { detail: items }));
}

export function onAdded(listener: (items: NoticeItem[]) => void): () => void {
  const run = (e: Event) => listener((e as CustomEvent<NoticeItem[]>).detail);
  window.addEventListener(EVENT, run);
  return () => window.removeEventListener(EVENT, run);
}

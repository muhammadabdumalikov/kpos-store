// Plain module: the server page cleans with it what Chinni's product page
// shows beyond lib/product-page: marks with an icon, clips, a picture with
// numbered parts. All of it lies in the same `page` of the product; the shop
// types it, an ordinary product has none.

export type Perk = { icon: string; text: string };
export type PageVideo = { video: string | null; picture: string | null };
/** A numbered place on the picture, in per cent of its width and height. */
export type Part = { x: number; y: number; title: string; text: string };

export type ProductMore = {
  perks: Perk[];
  videos: PageVideo[];
  storiesTitle: string;
  storiesText: string;
  partsTitle: string;
  partsPicture: string | null;
  parts: Part[];
};

const MAX = { perks: 6, videos: 6, parts: 6 };

const words = (raw: unknown, max: number) => (typeof raw === "string" ? raw.trim().slice(0, max) : "");
const file = (raw: unknown) => (typeof raw === "string" && raw.trim() ? raw.trim() : null);
const rows = (raw: unknown) => (Array.isArray(raw) ? raw.filter((r): r is Record<string, unknown> => typeof r === "object" && r !== null) : []);
// A pin's middle stays far enough from the edge for the whole pin to be seen.
const place = (raw: unknown) => (typeof raw === "number" && raw >= 0 && raw <= 100 ? Math.min(95, Math.max(5, raw)) : null);

/** A mark with an icon; the icon's name is looked up by the page, an unknown one gets the plain tick. */
export const perksOf = (raw: unknown, max = MAX.perks, length = 40): Perk[] =>
  rows(raw)
    .map((r) => ({ icon: words(r.icon, 20), text: words(r.text, length) }))
    .filter((p) => p.text)
    .slice(0, max);

/** The content as the page can use it; null when nothing of it can be shown. */
export function productMore(raw: unknown): ProductMore | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const more: ProductMore = {
    perks: perksOf(r.perks),
    videos: rows(r.videos)
      .map((v) => ({ video: file(v.video), picture: file(v.picture) }))
      .filter((v) => v.video || v.picture)
      .slice(0, MAX.videos),
    storiesTitle: words(r.storiesTitle, 80),
    storiesText: words(r.storiesText, 200),
    partsTitle: words(r.partsTitle, 80),
    partsPicture: file(r.partsPicture),
    parts: rows(r.parts)
      .flatMap((p) => {
        const [x, y, title] = [place(p.x), place(p.y), words(p.title, 40)];
        return x === null || y === null || !title ? [] : [{ x, y, title, text: words(p.text, 160) }];
      })
      .slice(0, MAX.parts),
  };
  return Object.values(more).some((v) => (Array.isArray(v) ? v.length > 0 : Boolean(v))) ? more : null;
}

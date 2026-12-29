import { useEffect, useState, type RefObject } from "react";
import { loadImage, readable } from "./readable-image";

// What a theme must know of a shop's photo to lay it out: whether it is a place
// (a kitchen, a room) or a packshot on one flat ground, and whether the part
// that words will stand on is light. Read from a 128 px copy, once per photo.

const SIDE = 128;
const NEAR = 24; // of 255: a border pixel this close to the ground's colour is ground
const SHARE = 0.8; // this much of the border is ground: a packshot
const CLEAR = 0.985; // of the border is ground: the thing stands clear of the photo's edges
const TOUCHED = 0.015; // of what a tile cuts off: more than this is the thing, not its shadow
const HEAD = 0.2; // of the height a tile cuts off, this much goes from the top, where a face is: `object-position: 50% 20%`
const LIGHT = 160; // of 255: ink reads better than white from here up
const STEP = 44; // of 255: a pixel this far from the part's middle tone is a thing, not the ground
const BUSY = 0.12; // more things than this under the words: they are not read over them

type Pixels = { data: Uint8ClampedArray; w: number; h: number };

const read = new Map<string, Promise<Pixels | null>>();

function pixels(src: string): Promise<Pixels | null> {
  let job = read.get(src);
  if (!job) {
    job = draw(src).catch(() => null);
    read.set(src, job);
  }
  return job;
}

async function draw(src: string): Promise<Pixels | null> {
  const img = await loadImage(readable(src, SIDE));
  const scale = Math.min(1, SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(5, Math.round(img.naturalWidth * scale));
  const h = Math.max(5, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  // See-through stands on the page's white.
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  return { data: ctx.getImageData(0, 0, w, h).data, w, h };
}

/** The colour most of the photo's border has, and how much of the border has it. */
function groundOf({ data, w, h }: Pixels) {
  // One pixel in from the edge, where a scaled picture has no soft rim.
  const border: number[] = [];
  for (let x = 1; x < w - 1; x++) border.push(w + x, (h - 2) * w + x);
  for (let y = 2; y < h - 2; y++) border.push(y * w + 1, y * w + w - 2);
  const middle = (channel: number) => border.map((p) => data[p * 4 + channel]).sort((a, b) => a - b)[border.length >> 1];
  const ground = [middle(0), middle(1), middle(2)];
  const near = border.filter((p) => ground.every((c, i) => Math.abs(data[p * 4 + i] - c) <= NEAR)).length;
  return { ground, share: near / border.length };
}

/** A photo whose border is not one flat colour shows a place. */
function isPlace(px: Pixels): boolean {
  return groundOf(px).share < SHARE;
}

/**
 * Whether a tile of this shape (width over height) may cut the photo: its
 * thing runs off the photo's own edge (someone from the waist up, by a bare
 * wall), or nothing but ground is lost.
 */
function sparesThing(px: Pixels, shape: number): boolean {
  const { data, w, h } = px;
  const { ground, share } = groundOf(px);
  if (share < CLEAR) return true;
  const wide = w / h / shape;
  const side = wide > 1 ? (w - w / wide) / 2 : 0;
  const spare = wide > 1 ? 0 : h - h * wide;
  let cut = 0;
  let things = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (x >= side && x < w - side && y >= spare * HEAD && y < h - spare * (1 - HEAD)) continue;
      cut++;
      if (ground.some((c, i) => Math.abs(data[(y * w + x) * 4 + i] - c) > STEP)) things++;
    }
  }
  return things <= cut * TOUCHED;
}

/** Where the words stand on a photo. */
export type PhotoPart = "top" | "left" | "bottom" | keyof typeof PLACES;

// Rasta's places, each its part of the photo [x from, x to, y from, y to].
const PLACES = {
  /** A name in huge letters low on the photo's left, on a wide screen. */
  corner: [0.05, 0.5, 0.66, 1],
  /** The same name on the first of three photos side by side. */
  first: [0, 1, 0.66, 1],
  /** The same name on a phone, which loses a wide photo's sides. */
  base: [0.28, 0.72, 0.72, 1],
  /** A small line low in the middle. */
  foot: [0.5, 0.68, 0.86, 1],
  /** A caption along the bottom, over a shade of its own. */
  shade: [0.05, 0.95, 0.72, 1],
  /** One line low in the middle of a cover, over a shade of its own (Qator). */
  line: [0.22, 0.78, 0.72, 1],
} as const;
const DARK = 80; // of 255: ink is lost on a pixel darker than this
// Ink over more dark than this loses part of its letters. A wide cover has the
// most room beside its things, one product's photo the least.
const LOST = { corner: 0.25, base: 0.2, first: 0.15 } as const;
const PALE = 205; // of 255: past this a shade turns to grey fog, the caption leaves the photo

/**
 * How words go with a photo: `white` over a shade, `ink` on a light calm part,
 * `apart` from it when that part is light and full of things, where neither is
 * read, or light and at the bottom, where the product itself stands.
 */
export type PhotoTone = "white" | "ink" | "apart";

function toneOf({ data, w, h }: Pixels, part: PhotoPart): PhotoTone {
  // On a phone a wide photo loses its sides, on a wide screen a tall one its top and bottom.
  const [x0, x1, y0, y1] = part in PLACES ? PLACES[part as keyof typeof PLACES] : part === "left" ? [0, 0.45, 0.2, 0.85] : part === "top" ? [0.2, 0.8, 0, 0.4] : [0.2, 0.8, 0.55, 1];
  const tones: number[] = [];
  for (let y = Math.floor(y0 * h); y < y1 * h; y++) {
    for (let x = Math.floor(x0 * w); x < x1 * w; x++) {
      const p = (y * w + x) * 4;
      tones.push(0.2126 * data[p] + 0.7152 * data[p + 1] + 0.0722 * data[p + 2]);
    }
  }
  tones.sort((a, b) => a - b);
  const middle = tones[tones.length >> 1] ?? 0;
  if (part === "shade") return middle < PALE ? "white" : "apart";
  if (part === "line" && middle < PALE) return "white";
  if (middle < LIGHT) return "white";
  // Letters this large are read over anything but their own colour.
  if (part in LOST) return tones.filter((v) => v < DARK).length > tones.length * LOST[part as keyof typeof LOST] ? "white" : "ink";
  if (part === "bottom") return "apart";
  return tones.filter((v) => Math.abs(v - middle) > STEP).length > tones.length * BUSY ? "apart" : "ink";
}

/**
 * True for a photo of a place, false for a packshot or a photo that cannot be
 * read, null until known. A tile of another shape than the photo may cut a
 * place at its edges, never a packshot: there the edge is the product. Told
 * the tile's `shape`, a packshot that may be cut there counts too.
 */
export function usePhotoPlace(src: string | null, shape?: number): boolean | null {
  const [seen, setSeen] = useState<{ src: string; shape?: number; place: boolean } | null>(null);
  useEffect(() => {
    if (!src) return;
    let live = true;
    void pixels(src).then((px) => live && setSeen({ src, shape, place: px !== null && (isPlace(px) || (shape !== undefined && sparesThing(px, shape))) }));
    return () => {
      live = false;
    };
  }, [src, shape]);
  return src && seen?.src === src && seen.shape === shape ? seen.place : null;
}

/** Where the page turns from its phone layout to its wide one. */
const WIDE = "(min-width: 900px)";
/** Up to here a shop's cover shows its phone picture (CoverImg in app/components/shop-facts). */
const PHONE_PICTURE = "(max-width: 1023px)";

/** How the words go with this photo at this width; null until known, `white` when it cannot be read. */
export function usePhotoTone(photo: { phone: string | null; wide: string | null }, part: { phone: PhotoPart; wide: PhotoPart }): PhotoTone | null {
  const { phone, wide } = photo;
  const [tone, setTone] = useState<PhotoTone | null>(null);
  useEffect(() => {
    let live = true;
    const layout = window.matchMedia(WIDE);
    const picture = window.matchMedia(PHONE_PICTURE);
    const look = () => {
      const src = picture.matches ? phone : wide;
      const at = layout.matches ? part.wide : part.phone;
      if (!src) return setTone(null);
      void pixels(src).then((px) => live && setTone(px ? toneOf(px, at) : "white"));
    };
    look();
    for (const query of [layout, picture]) query.addEventListener("change", look);
    return () => {
      live = false;
      for (const query of [layout, picture]) query.removeEventListener("change", look);
    };
  }, [phone, wide, part.phone, part.wide]);
  return tone;
}

/** A part of the photo's place on the page: [x from, x to, y from, y to], shares of it; then how much of it one colour must be read on, when not the usual. */
export type PlacePart = readonly [number, number, number, number, number?];
/** One plain colour that is read on the part, or `mixed`: neither is on all of it. */
export type PlainTone = "ink" | "white" | "mixed";

const EVEN = 120; // of 255: thin white letters are read on what is darker than this (4.5:1), ink on what is lighter
const ALL = 0.85; // of the part: what a word may lose stays under a letter or two

/** `tile`: the photo stands whole in its place; around it is the theme's light tile. */
function plainTone({ data, w, h }: Pixels, place: number, tile: boolean, [x0, x1, y0, y1, all = ALL]: PlacePart): PlainTone {
  // How much of the photo the place shows: under one, cut on both sides; over one, room beside it.
  const wide = w / h / place;
  const [sx, sy] = tile === wide > 1 ? [1, wide] : [1 / wide, 1];
  const COLS = 32;
  const ROWS = 12;
  let light = 0;
  for (let j = 0; j < ROWS; j++) {
    for (let i = 0; i < COLS; i++) {
      const x = 0.5 + (x0 + ((x1 - x0) * (i + 0.5)) / COLS - 0.5) * sx;
      const from = tile ? 0.5 : HEAD;
      const y = from + (y0 + ((y1 - y0) * (j + 0.5)) / ROWS - from) * sy;
      if (x < 0 || x >= 1 || y < 0 || y >= 1) {
        light++;
        continue;
      }
      const p = (Math.floor(y * h) * w + Math.floor(x * w)) * 4;
      if (0.2126 * data[p] + 0.7152 * data[p + 1] + 0.0722 * data[p + 2] > EVEN) light++;
    }
  }
  const share = light / (COLS * ROWS);
  return share >= all ? "ink" : share <= 1 - all ? "white" : "mixed";
}

/**
 * In which plain colour words are read on parts of the photo that fills
 * `ref`, as it is cut there now; one answer per part, null until known or
 * without a photo. For a theme that sets its words on a photo with nothing
 * under them (Juft). `partsOf` gets the place's size and must not change
 * between renders.
 */
export function usePlainTones(ref: RefObject<HTMLElement | null>, src: string | null, tile: boolean, partsOf: (width: number, height: number) => PlacePart[]): PlainTone[] | null {
  const [seen, setSeen] = useState<{ src: string; tones: string } | null>(null);
  useEffect(() => {
    const place = ref.current;
    if (!place || !src) return;
    let live = true;
    const look = async () => {
      const px = await pixels(src);
      const { offsetWidth: w, offsetHeight: h } = place;
      if (!live || w === 0 || h === 0) return;
      const tones = partsOf(w, h)
        .map((part) => (px ? plainTone(px, w / h, tile, part) : "mixed"))
        .join(" ");
      setSeen((prev) => (prev?.src === src && prev.tones === tones ? prev : { src, tones }));
    };
    const size = new ResizeObserver(() => void look());
    size.observe(place);
    return () => {
      live = false;
      size.disconnect();
    };
  }, [ref, src, tile, partsOf]);
  return src && seen?.src === src ? (seen.tones.split(" ") as PlainTone[]) : null;
}

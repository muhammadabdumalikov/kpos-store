import { useEffect, useState } from "react";
import { loadImage, readable } from "./readable-image";

// What a theme must know of a shop's photo to lay it out: whether it is a place
// (a kitchen, a room) or a packshot on one flat ground, and whether the part
// that words will stand on is light. Read from a 128 px copy, once per photo.

const SIDE = 128;
const NEAR = 24; // of 255: a border pixel this close to the ground's colour is ground
const SHARE = 0.8; // this much of the border is ground: a packshot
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

/** A photo whose border is not one flat colour shows a place. */
function isPlace({ data, w, h }: Pixels): boolean {
  // One pixel in from the edge, where a scaled picture has no soft rim.
  const border: number[] = [];
  for (let x = 1; x < w - 1; x++) border.push(w + x, (h - 2) * w + x);
  for (let y = 2; y < h - 2; y++) border.push(y * w + 1, y * w + w - 2);
  const middle = (channel: number) => border.map((p) => data[p * 4 + channel]).sort((a, b) => a - b)[border.length >> 1];
  const ground = [middle(0), middle(1), middle(2)];
  const near = border.filter((p) => ground.every((c, i) => Math.abs(data[p * 4 + i] - c) <= NEAR)).length;
  return near < border.length * SHARE;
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
 * place at its edges, never a packshot: there the edge is the product.
 */
export function usePhotoPlace(src: string | null): boolean | null {
  const [seen, setSeen] = useState<{ src: string; place: boolean } | null>(null);
  useEffect(() => {
    if (!src) return;
    let live = true;
    void pixels(src).then((px) => live && setSeen({ src, place: px !== null && isPlace(px) }));
    return () => {
      live = false;
    };
  }, [src]);
  return src && seen?.src === src ? seen.place : null;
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

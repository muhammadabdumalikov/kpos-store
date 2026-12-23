// A packshot cut out of its plain background, in the shopper's browser: what
// Javon's hero shows until the shop has a picture of its own. A shop's photos
// come as packshots on white (the AI picture, most uploads) or on one flat
// colour, sometimes already transparent; the hero needs the product alone.
//
// - The photo is read through the storefront's own image route
//   (/_next/image), so the canvas may read its pixels: the CDN sends no CORS
//   headers.
// - The background is the colour of the photo's border. When the border is
//   not one flat colour (a photo of a room, a hand, a street) there is no
//   cutout: null, and the hero tries the next product.
// - The background is flooded from the border inwards, through pixels close
//   to its colour only, so a white shoe's white inside, walled off by its
//   seams and shading, stays. The flood then takes the ground shadow, which
//   the hero draws anew.
// - White goods on white lose more than the ground that way: their own shading
//   looks like a shadow. What the flood took between a product's top edge and
//   its bottom edge is given back.
// - What is left is tidied as a shape: crumbs dropped, bites closed, the edge
//   softened.
// - When much of the product went with the background all the same (a white
//   shoe on light grey), the cut is thrown away: null, as above.
// - The result is trimmed to the product, so every product stands at the same
//   width whatever margin its photo had.

export type Cutout = {
  /** An object URL of the trimmed product on transparency. */
  url: string;
  /** Height over width of the trimmed product. */
  ratio: number;
};

const SIDE = 1040; // the longest side of the result
const SHAPE = 420; // what its shape is found at
const FLAT = 22; // how far a border pixel may stray from the background colour
const FLOOD = 9; // how far a pixel may stray and still be background
// A ground shadow: grey, smooth, darker than the background. The flood follows
// it while it changes gently from pixel to pixel; a product's edge is a step,
// where it stops.
const SHADOW = 150;
const SHADOW_CHROMA = 12;
const SHADOW_STEP = 3.6; // at 520 px; steeper where the shadow is dark, beside the sole
const SHADOW_REACH = 0.8; // how much of the product's height, from the ground up, a shadow may cover
const SHADED = 4; // a pixel this far from the background is something, not bare ground
const BORDER_SHARE = 0.82; // the share of the border that must be the background
const CRUMB = 0.05; // a piece smaller than this share of the largest one is not product
const CLOSE = 7; // bites and slits up to twice this wide are filled back (at 520 px)
const RIM = 1.6; // the background's light rim taken off all round (at 520 px)
const LOST = 0.2; // more than this much shaded picture lost beside the product's upper half: a cut gone wrong

const cache = new Map<string, Promise<Cutout | null>>();

/** The photo through the storefront's image route (same origin), or as it is when it already is same-origin. */
function readable(src: string): string {
  if (src.startsWith("/") && !src.startsWith("//")) return src;
  return `/_next/image?url=${encodeURIComponent(src)}&w=1080&q=75`;
}

function load(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image"));
    img.src = src;
  });
}

const idle = () =>
  new Promise<void>((resolve) => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(() => resolve(), { timeout: 200 });
    else setTimeout(resolve, 16);
  });

/**
 * The product of `src` alone on transparency, or null when it cannot be cut
 * out. Cached per photo.
 */
export function cutout(src: string): Promise<Cutout | null> {
  let job = cache.get(src);
  if (!job) {
    job = cut(src).catch(() => null);
    cache.set(src, job);
  }
  return job;
}

/** Distance of every pixel to the nearest one whose mask is `to` (chamfer, in pixels); beyond the photo counts as far. */
function distance(mask: Uint8Array, w: number, h: number, to: 0 | 1): Float32Array {
  // A rim of one pixel around the photo, so the passes need no edge checks.
  const W = w + 2;
  const d = new Float32Array(W * (h + 2)).fill(1e6);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mask[y * w + x] === to) d[(y + 1) * W + x + 1] = 0;
  for (let y = 1; y <= h; y++)
    for (let i = y * W + 1; i <= y * W + w; i++) {
      const v = Math.min(d[i - 1] + 1, d[i - W] + 1, d[i - W - 1] + 1.37, d[i - W + 1] + 1.37);
      if (v < d[i]) d[i] = v;
    }
  for (let y = h; y >= 1; y--)
    for (let i = y * W + w; i > y * W; i--) {
      const v = Math.min(d[i + 1] + 1, d[i + W] + 1, d[i + W + 1] + 1.37, d[i + W - 1] + 1.37);
      if (v < d[i]) d[i] = v;
    }
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) out.set(d.subarray((y + 1) * W + 1, (y + 1) * W + 1 + w), y * w);
  return out;
}

/** Each value the mean of its 3 × 3 neighbourhood (the edge pixels repeated outwards). */
function smooth(v: Float32Array, w: number, h: number): Float32Array {
  const pass = new Float32Array(v.length);
  const out = new Float32Array(v.length);
  for (let y = 0; y < h; y++)
    for (let x = 0, i = y * w; x < w; x++, i++) pass[i] = (v[x > 0 ? i - 1 : i] + v[i] + v[x < w - 1 ? i + 1 : i]) / 3;
  for (let y = 0; y < h; y++)
    for (let x = 0, i = y * w; x < w; x++, i++) out[i] = (pass[y > 0 ? i - w : i] + pass[i] + pass[y < h - 1 ? i + w : i]) / 3;
  return out;
}

/** Keeps the pieces of the mask at least CRUMB of the largest one's size. */
function dropCrumbs(mask: Uint8Array, w: number, h: number) {
  const label = new Int32Array(mask.length);
  const queue = new Int32Array(mask.length);
  const sizes = [0];
  for (let s = 0; s < mask.length; s++) {
    if (!mask[s] || label[s]) continue;
    const id = sizes.length;
    let head = 0;
    let tail = 0;
    queue[tail++] = s;
    label[s] = id;
    while (head < tail) {
      const i = queue[head++];
      const x = i % w;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (j < 0 || j >= w * h || !mask[j] || label[j]) continue;
        label[j] = id;
        queue[tail++] = j;
      }
    }
    sizes.push(tail);
  }
  const least = Math.max(...sizes) * CRUMB;
  for (let i = 0; i < mask.length; i++) if (mask[i] && sizes[label[i]] < least) mask[i] = 0;
}

/** The product's shape in a photo as a soft mask (0–1), or null when it cannot be told from the background. */
function shape(px: Uint8ClampedArray, w: number, h: number): Float32Array | null {
  const n = w * h;
  // The measures above are for a photo of 520 px.
  const zoom = Math.max(w, h) / 520;
  // The border, clockwise, each pixel once.
  const border: number[] = [];
  for (let x = 0; x < w; x++) border.push(x);
  for (let y = 1; y < h; y++) border.push(y * w + w - 1);
  for (let x = w - 2; x >= 0; x--) border.push((h - 1) * w + x);
  for (let y = h - 2; y > 0; y--) border.push(y * w);

  if (border.filter((i) => px[i * 4 + 3] < 16).length >= border.length * BORDER_SHARE) {
    // Already on transparency: its own alpha is the shape.
    return Float32Array.from({ length: n }, (_, i) => px[i * 4 + 3] / 255);
  }

  // Smoothed a little, more in a bigger picture: a JPEG's noise must neither stop the flood nor let it through.
  const [r, g, b] = [0, 1, 2].map((c) => {
    let v: Float32Array = Float32Array.from({ length: n }, (_, i) => px[i * 4 + c]);
    for (let k = 0; k < Math.max(1, Math.round(zoom * 3)); k++) v = smooth(v, w, h);
    return v;
  });
  const median = (v: Float32Array) => {
    const all = border.map((i) => v[i]).sort((x, y) => x - y);
    return all[all.length >> 1];
  };
  const bg = [median(r), median(g), median(b)];
  const diff = (i: number) => Math.max(Math.abs(r[i] - bg[0]), Math.abs(g[i] - bg[1]), Math.abs(b[i] - bg[2]));
  if (border.filter((i) => diff(i) <= FLAT).length < border.length * BORDER_SHARE) return null;

  const lum = (i: number) => (r[i] + g[i] + b[i]) / 3;
  const bgLum = (bg[0] + bg[1] + bg[2]) / 3;
  // How far a pixel's cast is from the background's own: a shadow only darkens it.
  const cast = (i: number) => {
    const k = lum(i) / (bgLum || 1);
    return Math.max(Math.abs(r[i] - bg[0] * k), Math.abs(g[i] - bg[1] * k), Math.abs(b[i] - bg[2] * k));
  };

  const ground = new Uint8Array(n);
  const queue = new Int32Array(n);
  const flood = (seeds: Iterable<number>, enter: (from: number, j: number) => boolean) => {
    let head = 0;
    let tail = 0;
    for (const i of seeds) queue[tail++] = i;
    while (head < tail) {
      const i = queue[head++];
      const x = i % w;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (j < 0 || j >= n || ground[j] || !enter(i, j)) continue;
        ground[j] = 1;
        queue[tail++] = j;
      }
    }
  };
  const start = border.filter((i) => diff(i) <= FLAT);
  for (const i of start) ground[i] = 1;
  flood(start, (_, j) => diff(j) <= FLOOD);

  let top = h;
  let bottom = -1;
  for (let i = 0; i < n; i++) {
    if (ground[i]) continue;
    const y = (i / w) | 0;
    if (y < top) top = y;
    if (y > bottom) bottom = y;
  }
  if (bottom > top) {
    const reach = Math.round(bottom - (bottom - top) * SHADOW_REACH);
    const seeds: number[] = [];
    for (let i = reach * w; i < n; i++) if (ground[i]) seeds.push(i);
    flood(seeds, (from, j) => j >= reach * w && diff(j) <= SHADOW && cast(j) <= SHADOW_CHROMA && Math.abs(lum(j) - lum(from)) <= (SHADOW_STEP + diff(j) * 0.05) / zoom);
  }

  let mask: Uint8Array = Uint8Array.from(ground, (v) => (v ? 0 : 1));
  // White goods: what is shaded, with product above and below it, is product.
  for (let x = 0; x < w; x++) {
    let first = -1;
    let last = -1;
    for (let y = 0; y < h; y++) {
      if (!mask[y * w + x]) continue;
      if (first < 0) first = y;
      last = y;
    }
    for (let y = first; y < last; y++) if (first >= 0 && diff(y * w + x) > SHADED) mask[y * w + x] = 1;
  }
  // Hairs of leftover shadow go (thinner than the thinnest strap), then
  // crumbs; then bites into the product are closed and its light rim taken off.
  const hair = 1.5 * zoom;
  const inner = Uint8Array.from(distance(mask, w, h, 0), (d) => (d > hair ? 1 : 0));
  mask = Uint8Array.from(distance(inner, w, h, 1), (d) => (d <= hair ? 1 : 0));
  dropCrumbs(mask, w, h);
  const grown = Uint8Array.from(distance(mask, w, h, 1), (d) => (d <= CLOSE * zoom ? 1 : 0));
  mask = Uint8Array.from(distance(grown, w, h, 0), (d) => (d > (CLOSE + RIM) * zoom ? 1 : 0));

  // How much picture lies outside the shape, beside the product's upper half
  // (below that it is the ground shadow).
  let kept = 0;
  let lost = 0;
  let [t, b0, l, r0] = [h, -1, w, -1];
  for (let i = 0; i < n; i++) {
    if (!mask[i]) continue;
    kept++;
    const x = i % w;
    const y = (i / w) | 0;
    if (y < t) t = y;
    if (y > b0) b0 = y;
    if (x < l) l = x;
    if (x > r0) r0 = x;
  }
  for (let y = t; y < (t + b0) / 2; y++) for (let x = l; x <= r0; x++) if (!mask[y * w + x] && diff(y * w + x) > SHADED) lost++;
  if (lost > kept * LOST) return null;

  // The edge, softened and drawn in by half a pixel, off the background's rim.
  const soft = smooth(smooth(Float32Array.from(mask), w, h), w, h);
  return soft.map((v) => {
    const k = Math.min(1, Math.max(0, (v - 0.42) / 0.5));
    return k * k * (3 - 2 * k);
  });
}

/** The photo drawn with its longest side at most `side`. */
function draw(img: HTMLImageElement, side: number) {
  const scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return { canvas, ctx, w: canvas.width, h: canvas.height, frame: ctx.getImageData(0, 0, canvas.width, canvas.height) };
}

async function cut(src: string): Promise<Cutout | null> {
  const img = await load(readable(src));
  await idle();
  const small = draw(img, SHAPE);
  if (!small) return null;
  const mask = shape(small.frame.data, small.w, small.h);
  if (!mask) return null;

  // The product's box, as shares of the photo.
  let [top, bottom, left, right] = [small.h, -1, small.w, -1];
  for (let y = 0; y < small.h; y++) {
    for (let x = 0; x < small.w; x++) {
      if (mask[y * small.w + x] < 0.5) continue;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
      if (x < left) left = x;
      if (x > right) right = x;
    }
  }
  // Nothing, or a speck, is not a product.
  if (bottom < 0 || (right - left + 1) * (bottom - top + 1) < mask.length * 0.04) return null;

  await idle();
  const full = draw(img, SIDE);
  if (!full) return null;
  const kx = small.w / full.w;
  const ky = small.h / full.h;
  const px = full.frame.data;
  for (let y = 0; y < full.h; y++) {
    const sy = Math.min(small.h - 1, Math.max(0, (y + 0.5) * ky - 0.5));
    const y0 = Math.floor(sy);
    const y1 = Math.min(small.h - 1, y0 + 1);
    for (let x = 0; x < full.w; x++) {
      const sx = Math.min(small.w - 1, Math.max(0, (x + 0.5) * kx - 0.5));
      const x0 = Math.floor(sx);
      const x1 = Math.min(small.w - 1, x0 + 1);
      const up = mask[y0 * small.w + x0] * (1 - sx + x0) + mask[y0 * small.w + x1] * (sx - x0);
      const down = mask[y1 * small.w + x0] * (1 - sx + x0) + mask[y1 * small.w + x1] * (sx - x0);
      const o = (y * full.w + x) * 4 + 3;
      px[o] = Math.min(px[o], Math.round((up * (1 - sy + y0) + down * (sy - y0)) * 255));
    }
  }
  full.ctx.putImageData(full.frame, 0, 0);

  const pad = 2;
  const x = Math.max(0, Math.floor(left / kx) - pad);
  const y = Math.max(0, Math.floor(top / ky) - pad);
  const out = document.createElement("canvas");
  out.width = Math.min(full.w, Math.ceil((right + 1) / kx) + pad) - x;
  out.height = Math.min(full.h, Math.ceil((bottom + 1) / ky) + pad) - y;
  out.getContext("2d")?.drawImage(full.canvas, x, y, out.width, out.height, 0, 0, out.width, out.height);
  const blob = await new Promise<Blob | null>((resolve) => out.toBlob(resolve, "image/webp", 0.92));
  if (!blob) return null;
  return { url: URL.createObjectURL(blob), ratio: out.height / out.width };
}

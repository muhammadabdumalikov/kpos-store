import { useEffect, useState } from "react";
import { loadImage, readable } from "./readable-image";

// A logo drawn in dark ink on transparency reads on paper and is lost on a
// dark cover. A theme whose bar lies on the cover asks here, and paints such a
// logo white while it does. A logo with a ground or colours of its own is
// never repainted.

const SIDE = 128;
const CLEAR = 0.15; // at least this share of the picture is see-through
const DARK = 110; // of 255: no channel of the ink is lighter
const COLOUR = 40; // ... and the channels are this close: ink, not a brand colour
const STRAY = 0.03; // share of the solid pixels that may differ

async function isInk(src: string): Promise<boolean> {
  const img = await loadImage(readable(src, SIDE));
  const scale = Math.min(1, SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return false;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let clear = 0;
  let solid = 0;
  let other = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 32) clear++;
    if (data[i + 3] < 200) continue;
    solid++;
    const high = Math.max(data[i], data[i + 1], data[i + 2]);
    const low = Math.min(data[i], data[i + 1], data[i + 2]);
    if (high > DARK || high - low > COLOUR) other++;
  }
  return solid > 0 && clear >= (data.length / 4) * CLEAR && other <= solid * STRAY;
}

/** Whether the logo is dark ink on transparency; false until known and when it cannot be read. */
export function useInkLogo(src: string | null | undefined): boolean {
  const [ink, setInk] = useState<string | null>(null);
  useEffect(() => {
    if (!src) return;
    let live = true;
    isInk(src).then(
      (yes) => {
        if (live && yes) setInk(src);
      },
      () => {},
    );
    return () => {
      live = false;
    };
  }, [src]);
  return Boolean(src) && ink === src;
}

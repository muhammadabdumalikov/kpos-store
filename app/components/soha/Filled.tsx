"use client";
/* eslint-disable @next/next/no-img-element -- shop photos come from whatever host the shop's storage uses */

import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { usePhotoPlace } from "@/lib/photo-ground";

/** How much of a flat-ground photo its place may cut, a fifth: more, and it would take the product too. */
const CUT = 0.205;

/**
 * Whether the photo in `ref` should stand whole in its place: a packshot on a
 * flat ground that would lose more than its ground there. The photo is read
 * only when its shape is that far from the place's.
 */
export function useWhole(ref: RefObject<HTMLImageElement | null>, src: string): boolean {
  const [cut, setCut] = useState(false);
  useEffect(() => {
    const img = ref.current;
    if (!img) return;
    const look = () => {
      const place = img.clientWidth / img.clientHeight;
      const photo = img.naturalWidth / img.naturalHeight;
      if (place > 0 && photo > 0) setCut(1 - Math.min(place / photo, photo / place) > CUT);
    };
    img.addEventListener("load", look);
    // Its place may change with the window, or with the photo itself.
    const size = new ResizeObserver(look);
    size.observe(img);
    return () => {
      img.removeEventListener("load", look);
      size.disconnect();
    };
  }, [ref, src]);
  return usePhotoPlace(cut ? src : null) === false;
}

/**
 * A photo that fills its place. One on a flat ground that would lose more than
 * its ground there (a square packshot in an upright place) stands whole on the
 * theme's tile instead: the theme paints `img[data-packshot]`.
 */
export function Filled({
  src,
  lazy = true,
  alt = "",
  style,
  onShape,
}: {
  src: string;
  lazy?: boolean;
  alt?: string;
  style?: CSSProperties;
  /** Told the photo's own width over height once it is known. */
  onShape?: (ratio: number) => void;
}) {
  const ref = useRef<HTMLImageElement>(null);
  const whole = useWhole(ref, src);
  useEffect(() => {
    const img = ref.current;
    if (!img || !onShape) return;
    const tell = () => img.naturalWidth > 0 && onShape(img.naturalWidth / img.naturalHeight);
    // It may have loaded before the page came alive.
    if (img.complete) tell();
    img.addEventListener("load", tell);
    return () => img.removeEventListener("load", tell);
  }, [src, onShape]);
  return <img ref={ref} src={src} alt={alt} style={style} loading={lazy ? "lazy" : "eager"} decoding="async" draggable={false} data-packshot={whole || undefined} />;
}

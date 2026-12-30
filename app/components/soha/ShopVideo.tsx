"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "@/hooks/useTranslations";

// The shop's silent clip (StoreInfo.coverVideo), laid over the picture it
// stands in for. The picture always stays underneath: it is what shows while
// the clip loads, when it fails, when the shop has none, and to a shopper who
// asked for less motion or for less data; those never download the clip.

const STILL = "(prefers-reduced-motion: reduce)";
const subscribe = (changed: () => void) => {
  const still = window.matchMedia(STILL);
  still.addEventListener("change", changed);
  return () => still.removeEventListener("change", changed);
};
const mayMove = () =>
  !window.matchMedia(STILL).matches && !(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;

type Props = { src?: string | null; className?: string; toggleClassName?: string };

function Toggle({ held, onPress, className }: { held: boolean; onPress: () => void; className: string }) {
  const { t } = useTranslations();
  return (
    <button
      type="button"
      data-part="shop-video-toggle"
      aria-label={t(held ? "shopVideo.play" : "shopVideo.pause")}
      onClick={onPress}
      className={`absolute z-10 flex h-11 w-11 items-center justify-center rounded-full bg-black/40 text-white outline-none hover:bg-black/60 focus-visible:ring-2 focus-visible:ring-white ${className}`}
    >
      <svg viewBox="0 0 16 16" className="h-4 w-4" fill="currentColor" aria-hidden>
        {held ? <path d="M4 2.5v11l9-5.5z" /> : <path d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z" />}
      </svg>
    </button>
  );
}

/**
 * Fills the nearest positioned box, over the picture in it. It plays only
 * while on screen. The button stops it (a clip longer than 5 s must be
 * stoppable); a theme places it with `toggleClassName` and must keep it above
 * its own shade and words.
 */
export function ShopVideo({ src, className = "", toggleClassName = "bottom-3 right-3" }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const moving = useSyncExternalStore(subscribe, mayMove, () => false);
  const [shown, setShown] = useState(false);
  const [held, setHeld] = useState(false);
  const [broken, setBroken] = useState<string | null>(null);
  const on = Boolean(src) && moving && broken !== src;

  useEffect(() => {
    const clip = ref.current;
    if (!on || !clip) return;
    if (held) {
      clip.pause();
      return;
    }
    // A browser may refuse to start it (battery saver): the picture stays.
    const play = () => void clip.play().catch(() => {});
    if (typeof IntersectionObserver === "undefined") {
      play();
      return;
    }
    const seen = new IntersectionObserver(([entry]) => (entry.isIntersecting ? play() : clip.pause()));
    seen.observe(clip);
    return () => seen.disconnect();
  }, [on, held]);

  if (!on || !src) return null;
  return (
    <>
      <video
        ref={ref}
        src={src}
        muted
        loop
        playsInline
        disablePictureInPicture
        preload="metadata"
        aria-hidden
        tabIndex={-1}
        data-part="shop-video"
        onPlaying={() => setShown(true)}
        onError={() => setBroken(src)}
        className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${shown ? "opacity-100" : "opacity-0"} ${className}`}
      />
      {shown && <Toggle held={held} onPress={() => setHeld((h) => !h)} className={toggleClassName} />}
    </>
  );
}

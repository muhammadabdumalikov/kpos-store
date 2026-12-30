"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "@/hooks/useTranslations";

// The shop's silent clip (StoreInfo.coverVideo), laid over the picture it
// stands in for. The picture always stays underneath: it is what shows while
// the clip loads, when it fails, when the shop has none, and to a shopper who
// asked for less motion or for less data; those never download the clip.
//
// A clip is an mp4's address, or "youtube:<id>" for one that lives on YouTube:
// that one runs in YouTube's own player, nothing of it is kept here.

const STILL = "(prefers-reduced-motion: reduce)";
const subscribe = (changed: () => void) => {
  const still = window.matchMedia(STILL);
  still.addEventListener("change", changed);
  return () => still.removeEventListener("change", changed);
};
const mayMove = () =>
  !window.matchMedia(STILL).matches && !(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;

type Props = { src?: string | null; className?: string; toggleClassName?: string };

const TUBE = "youtube:";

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
export function ShopVideo({ src, ...rest }: Props) {
  return src?.startsWith(TUBE) ? <Tube key={src} id={src.slice(TUBE.length)} {...rest} /> : <Clip src={src} {...rest} />;
}

function Clip({ src, className = "", toggleClassName = "bottom-3 right-3" }: Props) {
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

const PLAYER = "https://www.youtube-nocookie.com";
const PLAYING = 1;
const ENDED = 0;

/**
 * A YouTube clip as a silent backdrop. The player is loaded when the block
 * first comes on screen, and shown once it really plays. It is three times as
 * tall as the block, so the player's own title and marks fall outside it and
 * the film itself covers the block from the middle.
 */
function Tube({ id, className = "", toggleClassName = "bottom-3 right-3" }: Omit<Props, "src"> & { id: string }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const moving = useSyncExternalStore(subscribe, mayMove, () => false);
  const [met, setMet] = useState(false);
  const [shown, setShown] = useState(false);
  const [held, setHeld] = useState(false);
  const [broken, setBroken] = useState(false);
  const on = moving && !broken;

  const send = useCallback((message: object) => frame.current?.contentWindow?.postMessage(JSON.stringify(message), PLAYER), []);
  const tell = useCallback((func: string, args: unknown[] = []) => send({ event: "command", func, args }), [send]);

  useEffect(() => {
    if (!on || !box.current) return;
    if (held) {
      tell("pauseVideo");
      return;
    }
    const seen = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setMet(true);
      tell(entry.isIntersecting ? "playVideo" : "pauseVideo");
    });
    seen.observe(box.current);
    return () => seen.disconnect();
  }, [on, held, tell]);

  useEffect(() => {
    if (!on || !met) return;
    const hear = (e: MessageEvent) => {
      if (e.origin !== PLAYER || e.source !== frame.current?.contentWindow || typeof e.data !== "string") return;
      let said: { event?: string; info?: unknown };
      try {
        said = JSON.parse(e.data);
      } catch {
        return;
      }
      if (said.event === "onError") setBroken(true);
      const state = said.event === "onStateChange" ? said.info : (said.info as { playerState?: number } | null | undefined)?.playerState;
      if (state === PLAYING) setShown(true);
      if (state === ENDED) {
        tell("seekTo", [0, true]);
        tell("playVideo");
      }
    };
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  }, [on, met, tell]);

  if (!on) return null;
  const ask = new URLSearchParams({ autoplay: "1", mute: "1", controls: "0", disablekb: "1", fs: "0", iv_load_policy: "3", playsinline: "1", rel: "0", enablejsapi: "1" });
  return (
    <>
      <div ref={box} aria-hidden data-part="shop-video" className={`pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-500 ${shown ? "opacity-100" : "opacity-0"} ${className}`} style={{ containerType: "size" }}>
        {met && (
          <iframe
            ref={frame}
            src={`${PLAYER}/embed/${encodeURIComponent(id)}?${ask}&origin=${encodeURIComponent(window.location.origin)}`}
            title="YouTube"
            tabIndex={-1}
            allow="autoplay; encrypted-media"
            referrerPolicy="strict-origin-when-cross-origin"
            onLoad={() => send({ event: "listening", id: 1, channel: "widget" })}
            className="absolute left-1/2 top-1/2 max-w-none -translate-x-1/2 -translate-y-1/2 border-0"
            style={{ width: "max(100cqw, 178.8cqh)", height: "300cqh" }}
          />
        )}
      </div>
      {shown && <Toggle held={held} onPress={() => setHeld((h) => !h)} className={toggleClassName} />}
    </>
  );
}

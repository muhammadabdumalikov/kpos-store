"use client";

// The combination of theme pictures the owner is looking at in the dashboard's
// preview, before any of it is on their storefront. The dashboard names the
// pictures by id (PreviewBeacon hears it), the shop's own API says what they
// are: a page that frames a shop can not put pictures of its choice into it.

import { useEffect, useSyncExternalStore } from "react";
import { usePreviewTheme } from "@/context/StoreThemeContext";
import { apiBase, type StoreInfo } from "./store-api";
import { getStoreSlugClient } from "./store-slug";
import { MEDIA_SLOTS, themeMedia, type MediaSlot, type ThemeMedia, type ThemeShot } from "./theme-media";

type Picked = {
  /** Null until the dashboard has named a combination. */
  media: ThemeMedia | null;
  /** The place the owner has just changed: the page goes to it. A new object each time. */
  look: { slot: MediaSlot } | null;
};

const NOTHING: Picked = { media: null, look: null };
let picked = NOTHING;
let asked = 0;
const known = new Map<string, ThemeShot>();
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

const isId = (v: unknown): v is string => typeof v === "string" && /^[\w-]{1,36}$/.test(v);

/** What the dashboard sent: `shots` = a picture's id or null per place, `look` = the place to show. */
export async function pickMedia(data: { shots?: unknown; look?: unknown }): Promise<void> {
  if (!data.shots || typeof data.shots !== "object") return;
  const ids = data.shots as Record<string, unknown>;
  const turn = ++asked;
  const wanted = MEDIA_SLOTS.map((slot) => ids[slot]).filter(isId);
  const missing = wanted.filter((id) => !known.has(id));
  if (missing.length) {
    const query = new URLSearchParams({ store: getStoreSlugClient() ?? "", ids: missing.join(",") });
    const found: Record<string, ThemeShot> = await fetch(`${apiBase()}/store/theme-shots?${query}`)
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({}));
    for (const [id, shot] of Object.entries(found)) known.set(id, shot);
  }
  // A later choice has overtaken this one.
  if (turn !== asked) return;
  const slot = MEDIA_SLOTS.find((s) => s === data.look);
  picked = {
    media: Object.fromEntries(MEDIA_SLOTS.map((s) => [s, isId(ids[s]) ? (known.get(ids[s]) ?? null) : null])),
    look: slot ? { slot } : null,
  };
  for (const fn of listeners) fn();
}

export function usePickedMedia(): Picked {
  return useSyncExternalStore(
    subscribe,
    () => picked,
    () => NOTHING,
  );
}

/** In the dashboard's preview: goes to the place (`data-slot`) whose picture the owner has just changed. */
export function useLook(): void {
  const { look } = usePickedMedia();
  useEffect(() => {
    if (!look) return;
    if (look.slot === "hero") window.scrollTo({ top: 0, behavior: "smooth" });
    else document.querySelector(`[data-slot="${look.slot}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [look]);
}

/** The theme's pictures as this page draws them (lib/theme-media), the owner's unsaved choice first. */
export function useThemeMedia(info: StoreInfo | null | undefined): ThemeMedia {
  const preview = usePreviewTheme();
  const { media } = usePickedMedia();
  return themeMedia(info, preview, preview ? media : null);
}

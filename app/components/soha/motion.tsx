"use client";

import { useEffect, useRef, useState } from "react";
import { apiBase, type StoreProduct } from "@/lib/store-api";
import { getStoreSlugClient } from "@/lib/store-slug";
import { pagePreview } from "@/lib/theme-preview";

// What several trade themes move with: a block that knows when it was first
// scrolled into view, and a card's second photo under the pointer.

/**
 * Marks a block with `data-seen` the first time it scrolls into view; the
 * theme's CSS says how it comes in. Without JavaScript or with reduced motion
 * the theme must leave the block visible: hide it only under
 * `@media (prefers-reduced-motion: no-preference)` and
 * `[data-reveal]:not([data-seen])`; `data-reveal` is set here, after the
 * first paint, and only on a block that is still below the fold.
 */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.dataset.reveal = "";
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.dataset.seen = "";
        seen.disconnect();
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    seen.observe(el);
    return () => {
      seen.disconnect();
      delete el.dataset.reveal;
    };
  }, []);
  return ref;
}

const details = new Map<string, Promise<StoreProduct | null>>();

/** One product in full (its gallery, sizes and description), asked for once per page load; null when it is gone or the request failed. */
export function productDetail(id: string): Promise<StoreProduct | null> {
  let job = details.get(id);
  const preview = pagePreview();
  if (!job && preview && id.startsWith("sample-")) {
    job = import("@/lib/theme-samples").then((m) => m.goodOf(preview, id));
    details.set(id, job);
  }
  if (!job) {
    const slug = getStoreSlugClient();
    const query = slug ? `?store=${encodeURIComponent(slug)}` : "";
    job = fetch(`${apiBase()}/store/products/${encodeURIComponent(id)}${query}`)
      .then((r) => (r.ok ? (r.json() as Promise<StoreProduct>) : null))
      .catch(() => {
        // The next ask tries again.
        details.delete(id);
        return null;
      });
    details.set(id, job);
  }
  return job;
}

/**
 * A card's second photo, for a theme that swaps it in under the pointer. The
 * product lists carry one photo each, so the gallery is asked for once, when
 * a mouse first comes over the card; a phone never asks.
 */
export function useSecondPhoto(id: string): { photo: string | null; onPointerEnter: (e: React.PointerEvent) => void } {
  const [photo, setPhoto] = useState<string | null>(null);
  return {
    photo,
    onPointerEnter: (e) => {
      if (e.pointerType === "mouse" && photo === null) void productDetail(id).then((p) => setPhoto(p?.images?.[1] ?? null));
    },
  };
}

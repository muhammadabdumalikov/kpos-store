// A theme's own pictures. A theme like Javon is built around a few campaign
// photos, each in a fixed place ("slot") on the home page. The shop fills them
// with its own goods: the AI image generator sets one of the shop's products in
// a scene, from the product's photo (the prompts live with the backend), and
// the picture leads to that product. Or the shop puts in a picture of its own,
// which may name a product or not.
//
// A slot is a place and a shape, never a scene. The scene follows from the
// product, or the picture is a lie the shopper sees at once: a fabric runner
// in the rain, a child's shoe in a sports hall. Runners go on a dry track,
// trail shoes on rock, football boots on grass, children's shoes on a
// playground, everyday pairs in the street; only goods made for wet weather
// get wet; a product whose kind is not known stays in the plain studio.
//
// Until a slot is filled, the live shop does without it: the hero is made from
// the product's own packshot, the other slots are left out. The template's
// sample pictures (public/theme-media, our own unbranded goods) are for the
// owner trying the theme on, never for shoppers: they show goods nobody sells.

import type { StoreInfo } from "./store-api";

/** `hero`: a cut-out, 3:2. `wide`: the width of the screen, 16:9. `first`, `second`: among the cards, 4:5. */
export const MEDIA_SLOTS = ["hero", "wide", "first", "second"] as const;
export type MediaSlot = (typeof MEDIA_SLOTS)[number];

export type ThemeShot = {
  src: string;
  /** The product in the picture; null when it names none. */
  productId: string | null;
  /**
   * `hero` only, and only on pictures of a pair being worn (1:1, made until
   * 2026-12): how far down the picture the subject starts, 0–1. Null = the pair
   * alone. Both come cut out of their backdrop: the page paints the theme's own
   * studio colour, at any width, and the shop's name stands between the two.
   */
  top?: number | null;
  /** The shop's own picture: whole, with its background and in its own colours. */
  own?: boolean;
};

export type ThemeMedia = Partial<Record<MediaSlot, ThemeShot | null>>;

const sample = (theme: string, picture: string, productId: string): ThemeShot => ({
  src: `/theme-media/${theme}/${picture}.webp`,
  productId,
});

/** The sample pictures; `productId`s are lib/theme-preview's sample cards.
 *  Javon has no `wide`: the one made showed a fabric shoe in the rain. */
const TEMPLATE_MEDIA: Record<string, ThemeMedia> = {
  javon: {
    hero: sample("javon", "pair", "sample-1"),
    first: sample("javon", "steps", "sample-3"),
    second: sample("javon", "court", "sample-4"),
  },
  xonadon: {
    hero: sample("xonadon", "kitchen", "sample-1"),
    wide: sample("xonadon", "vanity", "sample-2"),
    first: sample("xonadon", "parquet", "sample-3"),
    second: sample("xonadon", "rug", "sample-4"),
  },
};

/**
 * The pictures this page draws: the shop's own, else the samples in a preview.
 * `picked`: the combination the owner is trying in the preview (lib/preview-media).
 */
export function themeMedia(info: StoreInfo | null | undefined, preview: string | null, picked: ThemeMedia | null = null): ThemeMedia {
  const own = picked ?? info?.themeMedia;
  if (own && Object.values(own).some(Boolean)) return own;
  return (preview && TEMPLATE_MEDIA[preview]) || {};
}

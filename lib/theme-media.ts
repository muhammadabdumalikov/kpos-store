// A theme's own pictures. A theme like Javon is built around a few campaign
// photos, each in a fixed place ("slot") on the home page. The shop fills them
// with its own goods: the AI image generator sets one of the shop's products in
// a scene, from the product's photo (the prompts live with the backend). Every
// picture therefore shows something the shop sells, and leads to it.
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
// sample pictures (public/theme-media, our own unbranded pairs) are for the
// owner trying the theme on, never for shoppers: they show goods nobody sells.

import type { StoreInfo } from "./store-api";

/** `hero`: a cut-out, 1:1. `wide`: the width of the screen, 16:9. `first`, `second`: among the cards, 4:5. */
export type MediaSlot = "hero" | "wide" | "first" | "second";

export type ThemeShot = {
  src: string;
  /** The product in the picture; null for a template's sample. */
  productId: string | null;
  /**
   * `hero` only: how far down the picture the subject starts, 0–1. The picture
   * comes with its backdrop taken off: the page paints the theme's own studio
   * colour, at any width, and the shop's name stands between the two.
   */
  top?: number | null;
};

export type ThemeMedia = Partial<Record<MediaSlot, ThemeShot | null>>;

const sample = (theme: string, picture: string, productId: string, top?: number): ThemeShot => ({
  src: `/theme-media/${theme}/${picture}.webp`,
  productId,
  top,
});

/** The sample pictures; `productId`s are lib/theme-preview's sample cards. No
 *  `wide`: the one made showed a fabric shoe in the rain. */
const TEMPLATE_MEDIA: Record<string, ThemeMedia> = {
  javon: {
    hero: sample("javon", "hero", "sample-1", 0.24),
    first: sample("javon", "steps", "sample-3"),
    second: sample("javon", "court", "sample-4"),
  },
};

/** The pictures this page draws: the shop's own, else the samples in a preview. */
export function themeMedia(info: StoreInfo | null | undefined, preview: string | null): ThemeMedia {
  const own = info?.themeMedia;
  if (own && Object.values(own).some(Boolean)) return own;
  return (preview && TEMPLATE_MEDIA[preview]) || {};
}

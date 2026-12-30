// Section "favourites": the round tabs of Shabnam's home page (read with lib/theme-sections).

/** One tab. "card": the category's large picture. "feature": a text above the goods and a clip beside them. */
export type FavouriteTab = {
  /** Category id. */
  category: string;
  layout?: "card" | "feature";
  /** On the card, in place of the category's name. */
  heading?: string;
  /** Above the goods; an empty line starts a paragraph. Past three lines it is cut, with a button for the rest. */
  text?: string;
  picture?: string;
  /** A silent mp4 over the picture. */
  video?: string;
  side?: "left" | "right";
};
/** No tabs: the shop's categories as they come, each as a card. */
export type FavouritesSection = { title?: string; tabs?: FavouriteTab[] };

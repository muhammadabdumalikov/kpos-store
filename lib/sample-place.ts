import type { StoreInfo } from "./store-api";

/**
 * The picture or clip of one place in a look: the shop's own, else in the
 * owner's preview the theme's sample (lib/theme-samples). In the preview of an
 * empty shop, where "own" is a sample card's photo, the place's own sample
 * comes first. On a live shop this is always `own`.
 */
export function placeOf(info: Pick<StoreInfo, "samples"> | null | undefined, place: string, own: string | null = null): string | null {
  const sample = info?.samples?.places[place] ?? null;
  return info?.samples?.empty ? (sample ?? own) : (own ?? sample);
}

import type { StoreInfo } from "./store-api";

/**
 * What a theme draws from when the cover has words of its own: the same shop
 * without a cover, because the picture is shown apart, uncropped
 * (app/components/WholeCover). `coverWhole` stays on it, so a theme can tell
 * "shown apart" from "has none".
 */
export function themeInfo<T extends StoreInfo | null>(info: T): T {
  return info?.coverWhole && info.cover ? { ...info, cover: null } : info;
}

"use client";

import type { StoreInfo } from "@/lib/store-api";
import { CoverImg, useShopCover, type ShopCover } from "./shop-facts";

/** The tallest it stands: an upright picture must not fill a wide screen. */
const MAX_HEIGHT = 640;

/**
 * A cover with words of its own (`info.coverWhole`, the owner's "there is text
 * on the picture" box): the whole picture at its own shape, never cropped and
 * with nothing over it, the same in every theme. The theme itself is then
 * drawn as for a shop with no cover (lib/whole-cover), so its words stand on
 * its own ground beside the picture.
 */
export function WholeCoverPhoto({ info, cover, className = "" }: { info: StoreInfo; cover: ShopCover; className?: string }) {
  const size = info.coverSize;
  return (
    <CoverImg
      cover={cover}
      size={info.coverPhoneSize}
      // The picture's words are not known here; the shop's name is the best guess.
      alt={info.name ?? ""}
      width={size?.width}
      height={size?.height}
      fetchPriority="high"
      className={`mx-auto block h-auto max-h-[640px] w-full object-contain ${className}`}
      style={size ? { maxWidth: Math.round((MAX_HEIGHT * size.width) / size.height) } : undefined}
    />
  );
}

/** The same on the home page; nothing unless the shop ticked the box. */
export function WholeCover({ info, className }: { info: StoreInfo | null; className?: string }) {
  const cover = useShopCover(info);
  if (!info?.coverWhole) return null;
  return <WholeCoverPhoto info={info} cover={cover} className={className} />;
}

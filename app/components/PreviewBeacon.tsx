"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { pickMedia } from "@/lib/preview-media";
import { PREVIEW_MEDIA_MESSAGE, PREVIEW_MESSAGE, PREVIEW_PARAM, previewHref } from "@/lib/theme-preview";

/**
 * Tells the dashboard that frames this page which theme it drew, and on every
 * page the owner opens, where they are. The picker waits for the first word
 * before it shows the frame: a storefront from before previews existed ignores
 * the parameter and would show the saved theme instead. With the address it
 * opens the next theme on the same page. The message carries a theme key and
 * the shop's own address and nothing else, so any parent may hear it.
 *
 * It also hears the dashboard: which of the shop's theme pictures the owner is
 * trying, and which place they have just changed. The pictures are on the home
 * page, so a change takes the owner back there.
 */
export function PreviewBeacon({ theme }: { theme: string }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  useEffect(() => {
    if (window.parent === window) return;
    const rest = new URLSearchParams(params);
    rest.delete(PREVIEW_PARAM);
    const qs = rest.toString();
    window.parent.postMessage({ type: PREVIEW_MESSAGE, theme, path: qs ? `${pathname}?${qs}` : pathname }, "*");
  }, [theme, pathname, params]);
  useEffect(() => {
    if (window.parent === window) return;
    const onMessage = (e: MessageEvent) => {
      if (e.source !== window.parent) return;
      const data = e.data as { type?: unknown; shots?: unknown; look?: unknown } | null;
      if (data?.type !== PREVIEW_MEDIA_MESSAGE) return;
      void pickMedia(data);
      if (data.look && pathname !== "/") router.push(previewHref("/", theme));
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [theme, pathname, router]);
  return null;
}

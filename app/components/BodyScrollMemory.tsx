"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect } from "react";
import { bodyPageCommitted, rememberBodyScroll } from "@/lib/page-scroll";

/**
 * Back and Forward put the page where the shopper left it in Telegram's
 * in-app browser on iOS, where <body> scrolls and the browser's own restore
 * does not reach (lib/page-scroll). Everywhere else it does nothing.
 */
export function BodyScrollMemory() {
  const pathname = usePathname();
  useEffect(() => rememberBodyScroll(), []);
  useLayoutEffect(() => {
    bodyPageCommitted(pathname);
  }, [pathname]);
  return null;
}

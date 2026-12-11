"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { isMenu } from "./menu";
import { useStoreInfo } from "./use-store-info";

/**
 * The cart and the orders page do not exist on a kitchen's menu (lib/menu):
 * someone who lands on one is sent to the menu. True while that is under way,
 * so the page can draw nothing instead of an empty cart.
 */
export function useMenuRedirect(): boolean {
  const info = useStoreInfo();
  const router = useRouter();
  const menu = isMenu(info);
  useEffect(() => {
    if (menu) router.replace("/");
  }, [menu, router]);
  return menu;
}

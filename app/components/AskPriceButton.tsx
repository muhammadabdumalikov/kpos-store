"use client";

import { useTranslations } from "@/hooks/useTranslations";
import type { OptionChoice } from "@/lib/product-options";
import type { StoreInfo } from "@/lib/store-api";
import { askPriceHref } from "@/lib/store-contacts";
import { PRIMARY_PILL_LG } from "./AddControl";
import { ChatIcon } from "./icons/ShopIcons";

/**
 * "Narxini soʼrash" in the add button's place, for a product with no price:
 * the seller's Telegram with the question already typed (the product, the
 * picked choices, a link to this page), or their Instagram DM, or a call.
 * Nothing when the shop gave no way to reach it. The order does not reach
 * the shop's orders; the seller answers in the chat.
 */
export function AskPriceButton({
  info,
  name,
  choices,
}: {
  info: StoreInfo | null;
  name: string;
  choices: OptionChoice[] | undefined;
}) {
  const { t } = useTranslations();
  const question = (link?: string) => {
    const values = (choices ?? []).map((c) => c.value).filter(Boolean);
    const text = t("product.askPriceMessage")
      .replace("{name}", name)
      .replace("{options}", values.length ? ` (${values.join(", ")})` : "");
    return link ? `${text}\n${link}` : text;
  };
  const href = askPriceHref(info, question());
  if (!href) return null;
  const web = href.startsWith("https:");
  return (
    <a
      href={href}
      target={web ? "_blank" : undefined}
      rel={web ? "noopener noreferrer" : undefined}
      // The page's address goes with the question, read on the tap: the
      // server render has no window. Origin and path only, since inside
      // Telegram the hash carries the shopper's sign-in data.
      onClick={(e) => {
        const withLink = askPriceHref(info, question(`${window.location.origin}${window.location.pathname}`));
        if (withLink) e.currentTarget.href = withLink;
      }}
      className={PRIMARY_PILL_LG}
    >
      <ChatIcon className="h-5 w-5" strokeWidth={2} />
      {t("product.askPrice")}
    </a>
  );
}

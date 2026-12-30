"use client";

import Link from "@/app/components/ShopLink";
import { useTelegram } from "@/context/TelegramContext";
import { useTranslations } from "@/hooks/useTranslations";
import { BackButton, useBackFallback } from "./BackButton";
import { StatePanel, pillSecondary } from "./StatePanel";
import { SearchIcon } from "./icons/ShopIcons";

/** An address that leads nowhere: say so, and offer the home page and the catalogue. */
export function PageNotFound({ menu = false }: { /** A kitchen: the home page is all there is. */ menu?: boolean }) {
  const { t } = useTranslations();
  const { isTelegram } = useTelegram();
  useBackFallback("/");

  return (
    <>
      {!isTelegram && !menu && (
        <>
          <div className="flex h-[60px] items-center md:h-16 lg:hidden">
            <BackButton fallback="/" variant="round" />
          </div>
          <div className="hidden pt-5 lg:block">
            <BackButton fallback="/" variant="link" />
          </div>
        </>
      )}
      <div className={`lg:mx-auto lg:mt-6 lg:max-w-[640px] ${isTelegram ? "pt-4" : ""}`}>
        <StatePanel
          icon={<SearchIcon className="h-7 w-7" />}
          titleAs="h1"
          title={t("common.pageMissing")}
          body={t("common.pageMissingHint")}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link href="/" className={pillSecondary}>
                {t("cart.backHome")}
              </Link>
              {!menu && (
                <Link href="/catalog" className={pillSecondary}>
                  {t("product.toCatalog")}
                </Link>
              )}
            </div>
          }
        />
      </div>
    </>
  );
}

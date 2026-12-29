"use client";

import Link from "@/app/components/ShopLink";
import { useSohaLook } from "@/context/StoreThemeContext";
import { useTranslations } from "@/hooks/useTranslations";
import { normalizeFulfillment } from "@/lib/fulfillment";
import type { StoreInfo } from "@/lib/store-api";
import { useStoreInfo } from "@/lib/use-store-info";
import { StoreIcon } from "./icons/DeliveryIcons";
import { PlatformCredit } from "./PlatformCredit";
import { JavonFooter } from "./soha/looks/javon-chrome";
import { JuftFooter } from "./soha/looks/juft-chrome";

/**
 * Desktop footer: only what is real. The shop's name, where to collect an
 * order when the shop offers pickup, and a small platform credit. No contact
 * or social links: the store API does not expose any.
 */
export function DesktopFooter({ store }: { store?: StoreInfo | null }) {
  const { t } = useTranslations();
  const soha = useSohaLook();
  const info = useStoreInfo(store);
  const f = info ? normalizeFulfillment(info) : null;
  const pickup =
    f?.pickupEnabled && (f.pickupBranchName || f.pickupAddress)
      ? [f.pickupBranchName, f.pickupAddress].filter(Boolean).join(", ")
      : null;

  // A theme with a frame of its own (Javon) has its footer on every width.
  if (soha?.bar === "over") return soha.drop ? <JuftFooter store={store} /> : <JavonFooter store={store} />;

  return (
    <footer className="hidden border-t border-gray-900/[0.06] bg-white dark:border-white/[0.06] dark:bg-gray-900 lg:block jurnal:border-gray-200 afisha:border-gray-900">
      <div className="mx-auto flex max-w-7xl items-start justify-between gap-8 px-4 py-8">
        <div className="min-w-0">
          {info?.name && (
            <Link
              href="/"
              className="block max-w-[420px] truncate text-[18px] font-bold text-gray-900 hover:text-gray-700 dark:text-white dark:hover:text-white/80 jurnal:font-head jurnal:text-[22px] jurnal:font-medium jurnal:uppercase jurnal:tracking-[0.22em] afisha:font-head afisha:font-black afisha:uppercase"
            >
              {info.name}
            </Link>
          )}
          {pickup && (
            <p className="mt-2 flex max-w-[520px] items-start gap-2 text-[14px] font-medium text-gray-500 dark:text-gray-400">
              <StoreIcon className="mt-px h-[18px] w-[18px] shrink-0" />
              <span>
                <span className="text-gray-700 dark:text-gray-300">{t("cart.pickupAddressTitle")}:</span>{" "}
                {pickup}
              </span>
            </p>
          )}
        </div>
        <p className="shrink-0 pt-1">
          <PlatformCredit store={store} />
        </p>
      </div>
    </footer>
  );
}

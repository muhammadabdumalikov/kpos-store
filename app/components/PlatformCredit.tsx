"use client";

import { useSohaLook } from "@/context/StoreThemeContext";
import { useTranslations } from "@/hooks/useTranslations";
import { platformCreditUrl } from "@/lib/platform-credit";
import type { StoreInfo } from "@/lib/store-api";
import { useStoreInfo } from "@/lib/use-store-info";

/**
 * The credit's words with our logo standing where the sentence says "KPOS";
 * every language says it once, each in its own place. Read out as the plain
 * sentence, the logo's alt being the word it replaces.
 */
export function CreditWords() {
  const { t } = useTranslations();
  const [before, after] = t("footer.poweredBy").split("KPOS");
  return (
    <span className="inline-flex items-center whitespace-pre align-middle">
      {before}
      {/* eslint-disable-next-line @next/next/no-img-element -- a small fixed SVG, nothing to optimise */}
      <img src="/kpos-logo.svg" alt="KPOS" width={67} height={20} loading="lazy" className="mr-[3px] h-5 w-auto shrink-0" />
      {after}
    </span>
  );
}

/**
 * The small platform credit, as a link: on the desktop it sits in the footer,
 * on the phone — where nearly every shopper is — at the end of the page, above
 * the bottom bar. Quiet on purpose: this is the shop's page, not ours. It
 * opens in a new tab so the shopper's basket stays where it is.
 */
export function PlatformCredit({
  store,
  phone = false,
}: {
  store?: StoreInfo | null;
  /** The phone's end-of-page line (hidden on the desktop, which has the footer). */
  phone?: boolean;
}) {
  const soha = useSohaLook();
  const info = useStoreInfo(store);
  const link = (
    <a
      href={platformCreditUrl(info?.slug)}
      target="_blank"
      rel="noopener noreferrer"
      className={`rounded-full font-medium text-gray-400 underline-offset-4 hover:text-gray-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-400 dark:text-gray-500 dark:hover:text-gray-300 ${
        // A finger needs a taller target than the words themselves.
        phone ? "inline-flex min-h-11 items-center px-3 text-[13px]" : "text-[13px]"
      }`}
    >
      <CreditWords />
    </a>
  );
  if (!phone) return link;
  // A theme with a frame of its own (Javon) says it in its footer, on the phone too.
  if (soha?.bar === "over") return null;
  return <div className="mt-8 flex justify-center lg:hidden">{link}</div>;
}

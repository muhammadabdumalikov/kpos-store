"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import LocaleSwitcher from "@/components/common/LocaleSwitcher";
import { ThemeToggleButton } from "@/components/common/ThemeToggleButton";
import { useTranslations } from "@/hooks/useTranslations";
import { usePrice } from "@/hooks/usePrice";
import { formatPhone } from "@/lib/format";
import { OTHER_SECTION, type MenuDish, type MenuSection } from "@/lib/menu";
import { bodyScroller, onPageScroll, pageScrollY } from "@/lib/page-scroll";
import type { StoreInfo } from "@/lib/store-api";
import { storeContacts } from "@/lib/store-contacts";
import { chipClass } from "../Chip";
import { PhoneIcon, PinIcon } from "../icons/DeliveryIcons";
import { CloseIcon, CloudOffIcon, InstagramIcon, TelegramIcon } from "../icons/ShopIcons";
import { PlatformCredit } from "../PlatformCredit";
import { isLogoOnly } from "../ShopMark";
import { useShopImage } from "../shop-facts";
import { StatePanel, pillSecondary } from "../StatePanel";

/**
 * A kitchen's menu (lib/menu): the page the QR code on the table opens. Read
 * on a phone, top to bottom: the kitchen's name, a row of sections that
 * follows the reader down the page, then every dish with its photo, price and
 * calories. Tapping a dish opens it big, with its description. Nothing here
 * orders anything.
 */
export function MenuView({
  info,
  sections,
  failed,
}: {
  info: StoreInfo | null;
  sections: MenuSection[];
  /** The menu request failed: say so instead of showing an empty menu. */
  failed: boolean;
}) {
  const { t } = useTranslations();
  const router = useRouter();
  const [retrying, startRetry] = useTransition();
  const [open, setOpen] = useState<MenuDish | null>(null);
  // Photos that failed to load: their dishes are drawn as if they had none.
  const [broken, setBroken] = useState<ReadonlySet<string>>(new Set());
  const markBroken = useCallback((id: string) => setBroken((prev) => new Set(prev).add(id)), []);

  const sectionName = (s: MenuSection) => s.name ?? t("menu.other");
  const hasKcal = sections.some((s) => s.dishes.some((d) => d.kcal !== null));
  const { active, barRef, goTo } = useSectionSpy(sections);

  return (
    <div className="mx-auto min-h-screen max-w-6xl pb-10">
      <MenuHeader info={info} />

      {sections.length > 1 && (
        <nav
          ref={barRef}
          aria-label={t("menu.sections")}
          className="sticky top-0 z-20 mt-3 bg-white/95 backdrop-blur-md dark:bg-gray-900/95"
        >
          <SectionChips sections={sections} active={active} onPick={goTo} nameOf={sectionName} />
        </nav>
      )}

      <main className="px-4">
        {failed ? (
          <StatePanel
            className="mt-6"
            icon={<CloudOffIcon className="h-7 w-7" />}
            title={t("home.errorTitle")}
            body={t("home.errorBody")}
            action={
              <button
                type="button"
                onClick={() => startRetry(() => router.refresh())}
                disabled={retrying}
                className={`${pillSecondary} disabled:opacity-60`}
              >
                {retrying ? t("common.loading") : t("common.retry")}
              </button>
            }
          />
        ) : sections.length === 0 ? (
          <StatePanel className="mt-6" icon={<PlateIcon />} title={t("menu.emptyTitle")} body={t("menu.emptyBody")} />
        ) : (
          sections.map((s) => (
            <section key={s.id} id={sectionDomId(s.id)} aria-labelledby={`${sectionDomId(s.id)}-title`} className="pt-7 first:pt-5">
              <h2
                id={`${sectionDomId(s.id)}-title`}
                className="flex items-baseline gap-2 text-[22px] font-extrabold leading-7 tracking-[-0.02em] text-gray-900 dark:text-white"
              >
                <span className="min-w-0 break-words">{sectionName(s)}</span>
                <span className="text-[14px] font-semibold tabular-nums text-gray-400 dark:text-gray-500">{s.dishes.length}</span>
              </h2>
              <ul className="mt-1 grid grid-cols-1 lg:grid-cols-2 lg:gap-x-10">
                {s.dishes.map((d) => (
                  <li key={d.id} className="border-b border-gray-900/[0.07] last:border-b-0 dark:border-white/[0.08] lg:[&:nth-last-child(2):nth-child(odd)]:border-b-0">
                    <DishRow dish={d} photo={broken.has(d.id) ? null : d.image} onOpen={() => setOpen(d)} onBroken={markBroken} />
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}

        {!failed && hasKcal && (
          <p className="mt-8 text-[13px] font-medium leading-[18px] text-gray-400 dark:text-gray-500">{t("menu.kcalNote")}</p>
        )}
        <MenuContacts info={info} />
        <div className="mt-8 flex justify-center">
          <PlatformCredit store={info} />
        </div>
      </main>

      {open && <DishSheet dish={open} photo={broken.has(open.id) ? null : open.image} onClose={() => setOpen(null)} onBroken={markBroken} />}
    </div>
  );
}

const sectionDomId = (id: string) => (id === OTHER_SECTION ? "menu-other" : `menu-${id}`);

/** "~690 kkal" — the tilde says it is an estimate. */
function useKcalLabel() {
  const { t } = useTranslations();
  return (kcal: number) => t("menu.kcal").replace("{n}", String(kcal));
}

function MenuHeader({ info }: { info: StoreInfo | null }) {
  const { t } = useTranslations();
  const logo = useShopImage(info?.logo);
  const cover = useShopImage(info?.cover);
  const name = info?.name?.trim() || t("menu.title");
  const tagline = info?.tagline?.trim() || null;
  // A logo that spells the name stands alone; the name stays for screen readers.
  const logoOnly = isLogoOnly(info) && Boolean(logo.url);

  return (
    <header className="px-4 pt-3">
      <div className="flex items-center gap-3">
        {logo.url && (
          // Plain <img>: shop pictures come from whatever host the shop's storage uses.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logo.url}
            alt=""
            decoding="async"
            onError={logo.onError}
            className={
              logoOnly
                ? "h-12 w-auto max-w-[200px] shrink-0 rounded-lg object-contain"
                : "h-12 w-12 shrink-0 rounded-full bg-white object-cover ring-1 ring-gray-900/[0.06]"
            }
          />
        )}
        <div className="min-w-0 flex-1">
          <h1
            className={
              logoOnly
                ? "sr-only"
                : "line-clamp-2 break-words text-[22px] font-extrabold leading-7 tracking-[-0.02em] text-gray-900 dark:text-white"
            }
          >
            {name}
          </h1>
          <p className="text-[13px] font-semibold uppercase leading-[18px] tracking-[0.08em] text-brand-500 dark:text-brand-400">
            {t("menu.title")}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <ThemeToggleButton />
          <LocaleSwitcher />
        </div>
      </div>
      {tagline && <p className="mt-3 break-words text-[15px] font-medium leading-[22px] text-gray-500 dark:text-gray-400">{tagline}</p>}
      {cover.url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={cover.url}
          alt=""
          decoding="async"
          onError={cover.onError}
          className="mt-4 aspect-[3/1] w-full rounded-[24px] object-cover"
        />
      )}
    </header>
  );
}

/**
 * Which section the reader is in, and how to jump to one. The row of section
 * names sticks to the top; a section counts as "current" once its title has
 * passed under that row.
 */
function useSectionSpy(sections: MenuSection[]) {
  const barRef = useRef<HTMLElement | null>(null);
  const [active, setActive] = useState<string | null>(sections[0]?.id ?? null);
  const ids = sections.map((s) => s.id).join("|");

  useEffect(() => {
    const list = ids ? ids.split("|") : [];
    if (list.length < 2) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const line = (barRef.current?.offsetHeight ?? 0) + 24;
      let current = list[0];
      for (const id of list) {
        const el = document.getElementById(sectionDomId(id));
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      // The end of the page: the last section may be too short to reach the line.
      // Measured on whichever element scrolls (lib/page-scroll).
      const body = bodyScroller();
      const view = body ? body.clientHeight : window.innerHeight;
      const whole = body ? body.scrollHeight : document.documentElement.scrollHeight;
      if (view + pageScrollY() >= whole - 2) current = list[list.length - 1];
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    const stop = onPageScroll(onScroll);
    window.addEventListener("resize", onScroll);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      stop();
      window.removeEventListener("resize", onScroll);
    };
  }, [ids]);

  const goTo = useCallback((id: string) => {
    const el = document.getElementById(sectionDomId(id));
    if (!el) return;
    const bar = barRef.current?.offsetHeight ?? 0;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const top = el.getBoundingClientRect().top + pageScrollY() - bar - 4;
    // <body> in Telegram's iOS browser, the window everywhere else (lib/page-scroll).
    (bodyScroller() ?? window).scrollTo({ top, behavior: calm ? "auto" : "smooth" });
  }, []);

  return { active, barRef, goTo };
}

function SectionChips({
  sections,
  active,
  onPick,
  nameOf,
}: {
  sections: MenuSection[];
  active: string | null;
  onPick: (id: string) => void;
  nameOf: (s: MenuSection) => string;
}) {
  const rowRef = useRef<HTMLDivElement | null>(null);

  // Keep the current section's chip in view. Only the row itself is scrolled:
  // scrollIntoView would also move the page under the reader's finger.
  useEffect(() => {
    const row = rowRef.current;
    const chip = row?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!row || !chip) return;
    const left = chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollTo({ left: Math.max(0, left), behavior: calm ? "auto" : "smooth" });
  }, [active]);

  return (
    <div ref={rowRef} className="no-scrollbar relative flex gap-1 overflow-x-auto px-4 py-2">
      {sections.map((s) => {
        const current = s.id === active;
        return (
          <button
            key={s.id}
            type="button"
            aria-current={current ? "true" : undefined}
            onClick={() => onPick(s.id)}
            className="group flex h-11 max-w-[240px] shrink-0 items-center rounded-full outline-none focus-visible:[&>span]:ring-2 focus-visible:[&>span]:ring-brand-500/60"
          >
            <span className={`${chipClass(current)} min-w-0`}>
              <span className="truncate">{nameOf(s)}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function DishRow({
  dish,
  photo,
  onOpen,
  onBroken,
}: {
  dish: MenuDish;
  photo: string | null;
  onOpen: () => void;
  onBroken: (id: string) => void;
}) {
  const { t } = useTranslations();
  const price = usePrice();
  const kcalLabel = useKcalLabel();

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-haspopup="dialog"
      className="flex w-full items-center gap-3 rounded-[18px] py-3.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand-500/60 motion-safe:active:opacity-70"
    >
      <span className="min-w-0 flex-1">
        {dish.popular && (
          <span className="mb-1 inline-flex h-[22px] items-center rounded-full bg-brand-500/10 px-2 text-[12px] font-bold leading-none text-brand-600 dark:bg-brand-400/15 dark:text-brand-300">
            {t("menu.popular")}
          </span>
        )}
        <span className="line-clamp-2 break-words text-[16px] font-bold leading-[21px] text-gray-900 dark:text-white">{dish.name}</span>
        {/* The dish's description is not here: it is read inside, in the sheet. */}
        <span className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          {dish.price > 0 && (
            <span className="text-[15px] font-extrabold leading-5 tabular-nums text-gray-900 dark:text-white">
              {price.format(dish.price, dish.quantityType)}
            </span>
          )}
          {dish.kcal !== null && (
            <span className="text-[13px] font-semibold leading-5 tabular-nums text-gray-400 dark:text-gray-500">{kcalLabel(dish.kcal)}</span>
          )}
        </span>
      </span>
      {photo && (
        // Plain <img>: shop photos come from whatever host the shop's storage uses.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photo}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => onBroken(dish.id)}
          className="h-[92px] w-[92px] shrink-0 rounded-[18px] bg-gray-900/[0.04] object-cover dark:bg-white/[0.05]"
        />
      )}
    </button>
  );
}

/**
 * One dish, big: a sheet from the bottom on a phone (the thumb closes it), a
 * card in the middle on a wide screen. Esc, the backdrop and the cross close
 * it; the page behind does not scroll meanwhile.
 */
function DishSheet({
  dish,
  photo,
  onClose,
  onBroken,
}: {
  dish: MenuDish;
  photo: string | null;
  onClose: () => void;
  onBroken: (id: string) => void;
}) {
  const { t } = useTranslations();
  const price = usePrice();
  const kcalLabel = useKcalLabel();
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      before?.focus?.();
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center lg:items-center lg:p-6">
      <button type="button" aria-label={t("common.close")} tabIndex={-1} onClick={onClose} className="absolute inset-0 cursor-default bg-gray-950/55" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="menu-dish-title"
        className="relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[28px] bg-white shadow-2xl motion-safe:animate-[menu-sheet_180ms_ease-out] dark:bg-gray-900 lg:max-w-[480px] lg:rounded-[28px]"
      >
        <div className="overflow-y-auto overscroll-contain">
          {photo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photo}
              alt={dish.name}
              decoding="async"
              onError={() => onBroken(dish.id)}
              className="aspect-[4/3] w-full bg-gray-900/[0.04] object-cover dark:bg-white/[0.05]"
            />
          )}
          <div className={`px-5 pb-[calc(20px_+_env(safe-area-inset-bottom))] ${photo ? "pt-4" : "pt-6 pr-16"}`}>
            {dish.popular && (
              <span className="mb-2 inline-flex h-6 items-center rounded-full bg-brand-500/10 px-2.5 text-[12px] font-bold leading-none text-brand-600 dark:bg-brand-400/15 dark:text-brand-300">
                {t("menu.popular")}
              </span>
            )}
            <h2 id="menu-dish-title" className="break-words text-[22px] font-extrabold leading-7 tracking-[-0.02em] text-gray-900 dark:text-white">
              {dish.name}
            </h2>
            {dish.description && (
              <p className="mt-2 whitespace-pre-line break-words text-[15px] font-medium leading-[22px] text-gray-600 dark:text-gray-300">
                {dish.description}
              </p>
            )}
            <dl className="mt-4 flex flex-wrap gap-2 empty:hidden">
              {dish.price > 0 && (
                <div className="flex min-h-[56px] flex-1 flex-col justify-center rounded-[18px] bg-gray-900/[0.04] px-4 py-2 dark:bg-white/[0.06]">
                  <dt className="text-[12px] font-semibold leading-4 text-gray-500 dark:text-gray-400">{t("menu.price")}</dt>
                  <dd className="text-[17px] font-extrabold leading-6 tabular-nums text-gray-900 dark:text-white">
                    {price.format(dish.price, dish.quantityType)}
                  </dd>
                </div>
              )}
              {dish.kcal !== null && (
                <div className="flex min-h-[56px] flex-1 flex-col justify-center rounded-[18px] bg-gray-900/[0.04] px-4 py-2 dark:bg-white/[0.06]">
                  <dt className="text-[12px] font-semibold leading-4 text-gray-500 dark:text-gray-400">{t("menu.energy")}</dt>
                  <dd className="text-[17px] font-extrabold leading-6 tabular-nums text-gray-900 dark:text-white">{kcalLabel(dish.kcal)}</dd>
                </div>
              )}
            </dl>
          </div>
        </div>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label={t("common.close")}
          className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-gray-700 shadow-sm outline-none backdrop-blur focus-visible:ring-2 focus-visible:ring-brand-500/60 dark:bg-gray-800/90 dark:text-gray-200"
        >
          <CloseIcon className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

/** Where the kitchen is and how to reach it; only what it filled in. */
function MenuContacts({ info }: { info: StoreInfo | null }) {
  const { t } = useTranslations();
  if (!info) return null;
  // Only a real address: a branch's name alone ("Asosiy do'kon") says nothing to a guest.
  const address = info.fulfilment?.pickupAddress?.trim() || "";
  const contacts = storeContacts(info);
  const call = contacts.find((c) => c.key === "phone") ?? null;
  const links = contacts.filter((c) => c.key !== "phone");
  const phone = info.contacts?.phone?.trim() ? formatPhone(info.contacts.phone) : null;
  if (!address && !call && links.length === 0) return null;

  const pill =
    "inline-flex h-11 items-center gap-2 rounded-full bg-gray-900/[0.05] px-4 text-[14px] font-bold text-gray-900 outline-none transition-colors hover:bg-gray-900/[0.08] focus-visible:ring-2 focus-visible:ring-brand-500/60 dark:bg-white/[0.07] dark:text-white dark:hover:bg-white/[0.11]";

  return (
    <section aria-label={t("menu.contacts")} className="mt-8 rounded-[24px] bg-gray-900/[0.035] p-5 dark:bg-white/[0.04]">
      {address && (
        <p className="flex items-start gap-2.5 text-[15px] font-semibold leading-[22px] text-gray-900 dark:text-white">
          <span className="mt-0.5 shrink-0 text-gray-400 dark:text-gray-500">
            <PinIcon className="h-5 w-5" />
          </span>
          <span className="min-w-0 break-words">{address}</span>
        </p>
      )}
      {(call || links.length > 0) && (
        <ul className={`flex flex-wrap gap-2 ${address ? "mt-4" : ""}`}>
          {call && phone && (
            <li>
              <a href={call.href} className={`${pill} tabular-nums`}>
                <PhoneIcon className="h-[18px] w-[18px]" />
                {phone}
              </a>
            </li>
          )}
          {links.map((c) => (
            <li key={c.key}>
              <a href={c.href} target="_blank" rel="noopener noreferrer" className={pill}>
                {c.key === "instagram" ? <InstagramIcon className="h-5 w-5" /> : <TelegramIcon className="h-5 w-5" />}
                {c.key === "instagram" ? "Instagram" : "Telegram"}
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** A covered plate, for the empty menu. */
function PlateIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7" aria-hidden>
      <path d="M3 17h18" />
      <path d="M5 17a7 7 0 0 1 14 0" />
      <path d="M12 7V5.5" />
      <path d="M4 20h16" />
    </svg>
  );
}

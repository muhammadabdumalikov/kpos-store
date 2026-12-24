"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import LocaleSwitcher from "@/components/common/LocaleSwitcher";
import { ThemeToggleButton } from "@/components/common/ThemeToggleButton";
import { useCategoryNames } from "@/hooks/useCategoryNames";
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
import { CoverImg, useShopCover, useShopImage } from "../shop-facts";
import { StatePanel, pillSecondary } from "../StatePanel";
import { WholeCoverPhoto } from "../WholeCover";

/**
 * A kitchen's menu (lib/menu): the page the QR code on the table opens. Read
 * on a phone, top to bottom: the kitchen's cover, logo, name and how to reach
 * it, a row of sections that follows the reader down the page, then every
 * dish as a photo card with its price and calories (rows instead when the
 * kitchen has few photos, see photoMenu). Tapping a dish opens it big, with
 * its description. Nothing here orders anything.
 */
export function MenuView({
  info,
  sections: givenSections,
  failed,
}: {
  info: StoreInfo | null;
  sections: MenuSection[];
  /** The menu request failed: say so instead of showing an empty menu. */
  failed: boolean;
}) {
  const { t } = useTranslations();
  const sections = useCategoryNames(givenSections);
  const router = useRouter();
  const [retrying, startRetry] = useTransition();
  const [open, setOpen] = useState<MenuDish | null>(null);
  // Photos that failed to load: their dishes are drawn as if they had none.
  const [broken, setBroken] = useState<ReadonlySet<string>>(new Set());
  const markBroken = useCallback((id: string) => setBroken((prev) => new Set(prev).add(id)), []);

  const sectionName = (s: MenuSection) => s.name ?? t("menu.other");
  const hasKcal = sections.some((s) => s.dishes.some((d) => d.kcal !== null));
  const cards = photoMenu(sections);
  const { active, barRef, goTo } = useSectionSpy(sections);

  return (
    <div className="mx-auto min-h-screen max-w-6xl pb-10">
      <MenuHeader info={info} />

      {sections.length > 1 && (
        <nav
          ref={barRef}
          aria-label={t("menu.sections")}
          className="sticky top-0 z-20 mt-2 bg-white/95 backdrop-blur-md dark:bg-gray-900/95"
        >
          <SectionChips sections={sections} active={active} onPick={goTo} nameOf={sectionName} pictures={cards} />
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
              {cards ? (
                <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-5 lg:gap-y-7">
                  {s.dishes.map((d) => (
                    <li key={d.id} className="min-w-0">
                      <DishCard dish={d} photo={broken.has(d.id) ? null : d.image} onOpen={() => setOpen(d)} onBroken={markBroken} />
                    </li>
                  ))}
                </ul>
              ) : (
                <ul className="mt-1 grid grid-cols-1 lg:grid-cols-2 lg:gap-x-10">
                  {s.dishes.map((d) => (
                    <li key={d.id} className="border-b border-gray-900/[0.07] last:border-b-0 dark:border-white/[0.08] lg:[&:nth-last-child(2):nth-child(odd)]:border-b-0">
                      <DishRow dish={d} photo={broken.has(d.id) ? null : d.image} onOpen={() => setOpen(d)} onBroken={markBroken} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))
        )}

        {!failed && hasKcal && (
          <p className="mt-8 text-[13px] font-medium leading-[18px] text-gray-400 dark:text-gray-500">{t("menu.kcalNote")}</p>
        )}
        <div className="mt-8 flex justify-center">
          <PlatformCredit store={info} />
        </div>
      </main>

      {open && <DishSheet dish={open} photo={broken.has(open.id) ? null : open.image} onClose={() => setOpen(null)} onBroken={markBroken} />}
    </div>
  );
}

const sectionDomId = (id: string) => (id === OTHER_SECTION ? "menu-other" : `menu-${id}`);

/**
 * Photo cards or rows. Cards are mostly photo, so a menu where fewer than
 * half the dishes have one would be a wall of empty tiles: that menu is read
 * as rows. Counted over the whole menu, from what the kitchen uploaded (not
 * from what loaded), so the page never changes shape while it is being read.
 */
function photoMenu(sections: MenuSection[]): boolean {
  let all = 0;
  let withPhoto = 0;
  for (const s of sections) {
    for (const d of s.dishes) {
      all += 1;
      if (d.image) withPhoto += 1;
    }
  }
  return all > 0 && withPhoto * 2 >= all;
}

/** "~690 kkal" — the tilde says it is an estimate. */
function useKcalLabel() {
  const { t } = useTranslations();
  return (kcal: number) => t("menu.kcal").replace("{n}", String(kcal));
}

/**
 * The kitchen's face, as real menus open: its cover across the top, the logo
 * overlapping it, then the name, one line about it, the address and how to
 * reach it. Only what the kitchen filled in is shown; with neither a cover
 * nor a logo there is no band, just the name.
 */
function MenuHeader({ info }: { info: StoreInfo | null }) {
  const { t } = useTranslations();
  const logo = useShopImage(info?.logo);
  const cover = useShopCover(info);
  // A cover with words of its own: all of it, and nothing lies over its foot.
  const whole = info?.coverWhole && cover.url ? info : null;
  const lift = whole ? "mt-4" : "-mt-9 lg:-mt-12";
  const name = info?.name?.trim() || t("menu.title");
  const tagline = info?.tagline?.trim() || null;
  // A logo that spells the name stands alone; the name stays for screen readers.
  const logoOnly = isLogoOnly(info) && Boolean(logo.url);
  // A kitchen with no logo yet still gets a face: its initial on the brand colour.
  const initial = [...name][0]?.toLocaleUpperCase() ?? "";

  // Only a real address: a branch's name alone ("Asosiy do'kon") says nothing to a guest.
  const address = info?.fulfilment?.pickupAddress?.trim() || "";
  const contacts = storeContacts(info);
  const call = contacts.find((c) => c.key === "phone") ?? null;
  const links = contacts.filter((c) => c.key !== "phone");
  const phone = info?.contacts?.phone?.trim() ? formatPhone(info.contacts.phone) : null;

  const pill =
    "inline-flex h-11 items-center gap-2 rounded-full bg-gray-900/[0.05] px-4 text-[14px] font-bold text-gray-900 outline-none transition-colors hover:bg-gray-900/[0.08] focus-visible:ring-2 focus-visible:ring-brand-500/60 dark:bg-white/[0.07] dark:text-white dark:hover:bg-white/[0.11]";

  return (
    <header className="relative">
      {/* The band is always there: the cover when the kitchen has one, else its brand colour. */}
      {whole ? (
        <div className="lg:mx-4 lg:mt-4">
          <WholeCoverPhoto info={whole} cover={cover} className="lg:rounded-[28px]" />
        </div>
      ) : (
        <div
          className={`relative overflow-hidden bg-gradient-to-br from-brand-500/30 to-brand-500/[0.08] dark:from-brand-400/30 dark:to-brand-400/[0.08] lg:mx-4 lg:mt-4 lg:rounded-[28px] ${
            cover.url ? "h-[176px] sm:h-[220px] lg:h-[280px]" : "h-[104px] lg:h-[140px]"
          }`}
        >
          {cover.url && (
            <CoverImg cover={cover} alt="" className="h-full w-full object-cover" />
          )}
        </div>
      )}
      {/* Over the picture, so on a plate of their own. */}
      <div className="absolute right-3 top-3 z-10 flex items-center gap-0.5 rounded-full bg-white/90 p-0.5 shadow-sm backdrop-blur dark:bg-gray-900/85 lg:right-7 lg:top-7">
        <ThemeToggleButton />
        <LocaleSwitcher />
      </div>

      <div className={`relative bg-white px-4 dark:bg-gray-900 ${whole ? "" : "-mt-6 rounded-t-[28px] lg:mt-0 lg:rounded-none"}`}>
        {logo.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logo.url}
            alt=""
            decoding="async"
            onError={logo.onError}
            className={
              logoOnly
                ? `relative ${lift} h-[72px] w-auto max-w-[220px] rounded-[20px] bg-white object-contain p-2 shadow-sm ring-4 ring-white dark:ring-gray-900`
                : `relative ${lift} h-[84px] w-[84px] rounded-full bg-white object-cover shadow-sm ring-4 ring-white dark:ring-gray-900 lg:h-24 lg:w-24`
            }
          />
        ) : (
          <div
            aria-hidden
            className={`relative ${lift} flex h-[84px] w-[84px] items-center justify-center rounded-full bg-brand-500 text-[34px] font-extrabold leading-none text-white shadow-sm ring-4 ring-white dark:ring-gray-900 lg:h-24 lg:w-24 lg:text-[38px]`}
          >
            {initial}
          </div>
        )}

        <div className="mt-3 lg:mt-4">
          <div className="min-w-0 flex-1">
            <h1
              className={
                logoOnly
                  ? "sr-only"
                  : "break-words text-[26px] font-extrabold leading-8 tracking-[-0.02em] text-gray-900 dark:text-white lg:text-[32px] lg:leading-10"
              }
            >
              {name}
            </h1>
            {tagline && (
              <p className={`${logoOnly ? "" : "mt-1.5"} break-words text-[15px] font-medium leading-[22px] text-gray-500 dark:text-gray-400`}>
                {tagline}
              </p>
            )}
          </div>
        </div>

        {(address || call || links.length > 0) && (
          <section aria-label={t("menu.contacts")} className="mt-3">
            {address && (
              <p className="flex items-start gap-2 text-[14px] font-medium leading-5 text-gray-600 dark:text-gray-300">
                <span className="shrink-0 text-gray-400 dark:text-gray-500">
                  <PinIcon className="h-5 w-5" />
                </span>
                <span className="min-w-0 break-words">{address}</span>
              </p>
            )}
            {(call || links.length > 0) && (
              <ul className={`flex flex-wrap gap-2 ${address ? "mt-3" : ""}`}>
                {call && phone && (
                  <li>
                    <a href={call.href} className={`${pill} tabular-nums`}>
                      <PhoneIcon className="h-[18px] w-[18px]" />
                      {phone}
                    </a>
                  </li>
                )}
                {/* Round marks, so the phone and both networks fit one row on a phone. */}
                {links.map((c) => (
                  <li key={c.key}>
                    <a
                      href={c.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={c.key === "instagram" ? "Instagram" : "Telegram"}
                      className={`${pill} w-11 justify-center !px-0`}
                    >
                      {c.key === "instagram" ? <InstagramIcon className="h-5 w-5" /> : <TelegramIcon className="h-5 w-5" />}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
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
  pictures,
}: {
  sections: MenuSection[];
  active: string | null;
  onPick: (id: string) => void;
  nameOf: (s: MenuSection) => string;
  /** A photo menu (photoMenu): each chip leads with its section's picture. */
  pictures: boolean;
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
            <span className={`${chipClass(current)} min-w-0 ${pictures ? "!h-10 gap-2 !pl-1" : ""}`}>
              {pictures && <ChipPicture src={s.image} />}
              <span className="truncate">{nameOf(s)}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * The round picture a section's chip leads with: the section's own or its
 * first photographed dish (lib/menu). A section with none, or whose picture
 * failed to load, gets the plate, so the chips stay one shape.
 */
function ChipPicture({ src }: { src: string | null }) {
  const picture = useShopImage(src);
  return picture.url ? (
    // Plain <img>: shop photos come from whatever host the shop's storage uses.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={picture.url} alt="" loading="lazy" decoding="async" onError={picture.onError} className="h-8 w-8 shrink-0 rounded-full bg-white object-cover" />
  ) : (
    <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-gray-400 dark:bg-gray-800 dark:text-gray-400">
      <PlateIcon className="h-[18px] w-[18px]" />
    </span>
  );
}

/**
 * One dish as a card: the photo is most of it, as on real food sites, then
 * the name, the price and the calories. No description here: it is read
 * inside, in the sheet.
 */
function DishCard({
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
      className="group flex h-full w-full min-w-0 flex-col rounded-[22px] text-left outline-none focus-visible:ring-2 focus-visible:ring-brand-500/60 focus-visible:ring-offset-4 focus-visible:ring-offset-white motion-safe:active:opacity-70 dark:focus-visible:ring-offset-gray-900"
    >
      <span className="relative block aspect-square w-full overflow-hidden rounded-[20px] bg-gray-900/[0.04] dark:bg-white/[0.05]">
        {photo ? (
          // Plain <img>: shop photos come from whatever host the shop's storage uses.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photo}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => onBroken(dish.id)}
            className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.03]"
          />
        ) : (
          <span aria-hidden className="flex h-full w-full items-center justify-center text-gray-900/25 dark:text-white/25">
            <PlateIcon className="h-12 w-12" />
          </span>
        )}
        {dish.popular && (
          <span className="absolute left-2 top-2 inline-flex h-6 items-center rounded-full bg-white/95 px-2.5 text-[12px] font-bold leading-none text-gray-900 shadow-sm">
            {t("menu.popular")}
          </span>
        )}
      </span>
      <span className="mt-2.5 line-clamp-2 break-words px-0.5 text-[15px] font-bold leading-5 text-gray-900 dark:text-white">{dish.name}</span>
      <span className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 px-0.5">
        {dish.price > 0 && (
          <span className="text-[15px] font-extrabold leading-5 tabular-nums text-gray-900 dark:text-white">
            {price.format(dish.price, dish.quantityType)}
          </span>
        )}
        {dish.kcal !== null && (
          <span className="text-[13px] font-semibold leading-5 tabular-nums text-gray-400 dark:text-gray-500">{kcalLabel(dish.kcal)}</span>
        )}
      </span>
    </button>
  );
}

/** One dish as a row: for a menu with few photos (photoMenu). */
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
      {photo ? (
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
      ) : (
        // No photo (or a broken one): the same tile with a plate, so every row
        // keeps its shape and the names stay in one column.
        <span
          aria-hidden
          className="flex h-[92px] w-[92px] shrink-0 items-center justify-center rounded-[18px] bg-gray-900/[0.04] text-gray-900/25 dark:bg-white/[0.05] dark:text-white/25"
        >
          <PlateIcon className="h-9 w-9" />
        </span>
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
  const footed = dish.price > 0 || dish.kcal !== null;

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
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photo}
              alt={dish.name}
              decoding="async"
              onError={() => onBroken(dish.id)}
              className="aspect-[5/4] w-full bg-gray-900/[0.04] object-cover dark:bg-white/[0.05]"
            />
          ) : (
            // No photo: a low band with the plate, not an empty hole.
            <div className="flex aspect-[5/2] w-full items-center justify-center bg-gray-900/[0.04] text-gray-900/25 dark:bg-white/[0.05] dark:text-white/25">
              <PlateIcon className="h-14 w-14" />
              <span className="sr-only">{t("product.noPhoto")}</span>
            </div>
          )}
          <div className={`px-5 pt-4 ${footed ? "pb-5" : "pb-[calc(20px_+_env(safe-area-inset-bottom))]"}`}>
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
          </div>
        </div>
        {footed && (
          // The price stays in view under a long description, where an order
          // button sits on a shop's page.
          <dl className="flex shrink-0 items-center justify-between gap-3 border-t border-gray-900/[0.07] px-5 pb-[calc(16px_+_env(safe-area-inset-bottom))] pt-4 dark:border-white/[0.08]">
            {dish.price > 0 && (
              <div className="min-w-0">
                <dt className="sr-only">{t("menu.price")}</dt>
                <dd className="text-[22px] font-extrabold leading-7 tabular-nums tracking-[-0.01em] text-gray-900 dark:text-white">
                  {price.format(dish.price, dish.quantityType)}
                </dd>
              </div>
            )}
            {dish.kcal !== null && (
              <div className="ml-auto shrink-0">
                <dt className="sr-only">{t("menu.energy")}</dt>
                <dd className="inline-flex h-9 items-center rounded-full bg-gray-900/[0.05] px-3.5 text-[14px] font-bold tabular-nums text-gray-700 dark:bg-white/[0.07] dark:text-gray-200">
                  {kcalLabel(dish.kcal)}
                </dd>
              </div>
            )}
          </dl>
        )}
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

/** A covered plate: the empty menu, and a dish with no photo. */
function PlateIcon({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M3 17h18" />
      <path d="M5 17a7 7 0 0 1 14 0" />
      <path d="M12 7V5.5" />
      <path d="M4 20h16" />
    </svg>
  );
}

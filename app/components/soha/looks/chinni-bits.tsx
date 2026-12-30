"use client";

import Link from "@/app/components/ShopLink";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import type { StoreBanner, StoreInfo } from "@/lib/store-api";
import { ArrowRightIcon, CloseIcon } from "../../icons/ShopIcons";
import { useReveal } from "../motion";
import { focus } from "../parts";

// What Chinni's blocks are put together from.

/** A title whose second half leans, as the sample sets it; one word stays upright. */
export function Title({ children }: { children: string }) {
  const words = children.trim().split(/\s+/);
  if (words.length < 2) return children;
  const at = Math.floor(words.length / 2);
  return (
    <>
      {words.slice(0, at).join(" ")} <em>{words.slice(at).join(" ")}</em>
    </>
  );
}

/** A pill whose words roll up under the pointer. An address off the site opens apart. */
export function Go({ href, tone = "dark", aria, children }: { href: string; tone?: "dark" | "light"; aria?: string; children: string }) {
  const className = `chinni-go ${focus}`;
  const words = (
    <span className="chinni-roll" data-text={children}>
      <span>{children}</span>
    </span>
  );
  return /^https?:/.test(href) ? (
    <a href={href} target="_blank" rel="noopener noreferrer" data-tone={tone} className={className}>
      {words}
    </a>
  ) : (
    <Link href={href} aria-label={aria} data-tone={tone} className={className}>
      {words}
    </Link>
  );
}

/** The theme's sample cover stands on the page: the owner's preview of a shop with neither a cover nor a banner (lib/theme-samples). */
export const isSampleCover = (info: Pick<StoreInfo, "cover" | "samples"> | null | undefined) =>
  !!info?.samples && !!info.cover?.startsWith("/theme-media/chinni/");

export function bannerHref({ link: { type, value } }: StoreBanner): string | null {
  if (!value) return null;
  if (type === "url") return /^https?:/.test(value) ? value : null;
  if (type === "product") return `/products/${encodeURIComponent(value)}`;
  return type === "category" ? `/catalog?category=${encodeURIComponent(value)}` : null;
}

/** The pair of round arrows; the arrow runs through its ring under the pointer. */
export function Arrows({ onPrev, onNext, bare = false, atStart, atEnd, children }: { onPrev: () => void; onNext: () => void; bare?: boolean; atStart?: boolean; atEnd?: boolean; children?: ReactNode }) {
  const { t } = useTranslations();
  const arrow = (dir: "prev" | "next", onClick: () => void, off?: boolean) => (
    <button type="button" data-dir={dir} onClick={onClick} aria-disabled={off || undefined} aria-label={t(dir === "prev" ? "home.outfitPrev" : "home.outfitNext")} className={`chinni-arrow ${focus}`}>
      <span aria-hidden>
        <ArrowRightIcon className="h-5 w-5" strokeWidth={1.3} />
        <ArrowRightIcon className="h-5 w-5" strokeWidth={1.3} />
      </span>
    </button>
  );
  return (
    <div className="chinni-arrows" data-bare={bare || undefined}>
      {arrow("prev", onPrev, atStart)}
      {children}
      {arrow("next", onNext, atEnd)}
    </div>
  );
}

/** A block that rises into place the first time it is reached. */
// Colour names a shop writes in its choices, in the three languages of the storefront.
const DYES: [string, string][] = [
  ["oq белый white", "#fff"], ["qora чёрный черный black", "#1c1c1c"], ["qizil красный red", "#d93030"], ["olov apelsin оранжевый orange", "#ef7622"],
  ["sariq жёлтый желтый yellow", "#f2c744"], ["yashil зелёный зеленый green", "#46714a"], ["koʻk синий blue", "#1d3f9e"], ["havorang голубой", "#a5c8f5"],
  ["siyohrang binafsha фиолетовый purple violet", "#9a7cc4"], ["nofarmon сиреневый лавандовый lavender", "#d5c6e6"], ["pushti розовый pink", "#efc0ba"], ["jigarrang коричневый brown", "#7a4b2a"],
  ["krem кремовый cream", "#efe9da"], ["bej бежевый beige", "#dcc9a8"], ["kulrang серый grey gray", "#9a9a9a"], ["oltin oltinrang золотой gold", "#cfa85a"], ["kumush kumushrang серебристый silver", "#c9ccd1"], ["yalpiz мятный mint", "#b3d3c3"],
];
const DYE_OF = new Map(DYES.flatMap(([names, dye]) => names.split(" ").map((n) => [n, dye] as const)));

/** The dye of every value, or null when even one is not a plain colour name. */
export function dyesOf(values: string[]): string[] | null {
  const dyes = values.map((v) => DYE_OF.get(v.trim().toLowerCase().replace(/['`ʼ‘’]/g, "ʻ")));
  return values.length > 0 && dyes.every((d) => d !== undefined) ? (dyes as string[]) : null;
}

export function Rise({ as: Tag = "div", className = "", children, ...rest }: { as?: "div" | "section"; className?: string; children: ReactNode; "aria-labelledby"?: string }) {
  const ref = useReveal<HTMLDivElement>();
  return (
    <Tag ref={ref} className={`chinni-rise ${className}`} {...rest}>
      {children}
    </Tag>
  );
}

/** A row that slides under the finger, with a line under it that says how far. */
export function useRow() {
  const ref = useRef<HTMLUListElement>(null);
  const [pos, setPos] = useState({ start: 0, size: 1 });
  const read = useCallback(() => {
    const el = ref.current;
    if (!el || el.scrollWidth === 0) return;
    setPos({ start: el.scrollLeft / el.scrollWidth, size: Math.min(1, el.clientWidth / el.scrollWidth) });
  }, []);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const seen = new ResizeObserver(read);
    seen.observe(el);
    return () => seen.disconnect();
  }, [read]);
  const by = (dir: 1 | -1) => {
    const el = ref.current;
    const card = el?.firstElementChild;
    if (el && card) el.scrollBy({ left: dir * (card.getBoundingClientRect().width + 10), behavior: "smooth" });
  };
  const fits = pos.size > 0.995;
  return { ref, onScroll: read, by, fits, atStart: pos.start < 0.005, atEnd: pos.start + pos.size > 0.995, pos };
}

export function RowLine({ pos, fits }: { pos: { start: number; size: number }; fits: boolean }) {
  if (fits) return null;
  return (
    <div className="chinni-line" aria-hidden>
      <span style={{ width: `${pos.size * 100}%`, left: `${pos.start * 100}%` }} />
    </div>
  );
}

/** The menu (from the left), the search (from the top) and the cart (from the right), over a dimmed page. */
export function Panel({ side, open, onClose, title, children }: { side: "left" | "top" | "right"; open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const { t } = useTranslations();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // The browser puts the focus on the close button: in the search it belongs in the field.
      dialog.querySelector<HTMLInputElement>('input[type="search"]')?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      data-side={side}
      className="chinni-panel"
      aria-label={title}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {open && (
        <div className="chinni-panel-in">
          <button type="button" onClick={onClose} aria-label={t("common.close")} className={`chinni-tool chinni-panel-x ${focus}`}>
            <CloseIcon className="h-6 w-6" strokeWidth={1.6} />
          </button>
          {children}
        </div>
      )}
    </dialog>
  );
}

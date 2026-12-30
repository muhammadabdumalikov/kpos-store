"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import { CloseIcon } from "../../icons/ShopIcons";
import { focus } from "../parts";

/** How long a panel takes to leave (app/soha/lavha.css). */
const LEAVE = 250;

/**
 * Lavha's one dialog, in its three places: the menu from the left, the cart
 * from the right, a product in the middle. A <dialog>, so the keyboard stays
 * inside it and Escape closes it.
 */
export function LavhaDialog({
  open,
  onClose,
  label,
  place,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  place: "left" | "right" | "middle";
  /** Shown large at the top; the label alone is for a screen reader. */
  title?: string;
  children: ReactNode;
}) {
  const { t } = useTranslations();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open) {
      delete el.dataset.leaving;
      if (!el.open) el.showModal();
      return;
    }
    if (!el.open) return;
    el.dataset.leaving = "";
    const done = setTimeout(() => {
      el.close();
      delete el.dataset.leaving;
    }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : LEAVE);
    return () => clearTimeout(done);
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={`lv-dialog lv-dialog-${place}`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`lv-dialog-head ${title ? "lv-dialog-titled" : ""}`}>
        {title && <h2>{title}</h2>}
        <button type="button" onClick={onClose} aria-label={t("common.close")} className={`lv-icon ${focus}`}>
          <CloseIcon className="h-[22px] w-[22px]" strokeWidth={1.6} />
        </button>
      </div>
      {children}
    </dialog>
  );
}

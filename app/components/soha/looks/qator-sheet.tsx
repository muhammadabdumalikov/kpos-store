"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import { CloseIcon } from "../../icons/ShopIcons";
import { focus } from "../parts";

/**
 * A panel that slides over the page from one side: Qator's menu (left), its
 * quick view (right, from below on a phone) and its search (top). What it
 * holds stays drawn while it slides away. Motion: app/soha/qator.css; Juft's
 * panels, which fade in at the side, are painted in app/soha/juft.css.
 */
export function QatorSheet({ open, onClose, label, from, head, children }: { open: boolean; onClose: () => void; label: string; from: "left" | "right" | "top" | "all"; head?: ReactNode; children: ReactNode }) {
  const { t } = useTranslations();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // The dialog gave the focus to its first button; a search starts in its field.
      dialog.querySelector<HTMLInputElement>('input[type="search"]')?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="qator-sheet"
      data-from={from}
      aria-label={label}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="qator-sheet-in">
        <div className="qator-sheet-head">
          <button type="button" onClick={onClose} aria-label={t("common.close")} className={`qator-icon ${focus}`}>
            <CloseIcon className="h-6 w-6" strokeWidth={1.1} />
          </button>
          {head}
        </div>
        {children}
      </div>
    </dialog>
  );
}

"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { CheckLineIcon, ChevronDownIcon } from "../../icons/ShopIcons";
import { focus } from "../parts";

// One sheet at a time.
let shutOther: (() => void) | null = null;

/** A pill that opens a white sheet under it: with a mouse by resting on it, else by a press. */
export function Drop({ label, title, menu = false, end = false, marked = false, onOpen, children }: { label: string; title: string; menu?: boolean; end?: boolean; marked?: boolean; onOpen?: () => void; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  // A mouse resting on the pill opens the sheet; it goes with the mouse unless something was pressed.
  const hovered = useRef(false);

  useEffect(() => {
    if (!open) return;
    const shut = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", shut);
    if (menu && !hovered.current) box.current?.querySelector<HTMLElement>('[role="menuitemradio"][aria-checked="true"]')?.focus({ preventScroll: true });
    return () => document.removeEventListener("pointerdown", shut);
  }, [open, menu]);

  const show = () => {
    onOpen?.();
    shutOther?.();
    shutOther = () => setOpen(false);
    setOpen(true);
  };
  const shut = () => {
    setOpen(false);
    button.current?.focus({ preventScroll: true });
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape" && open) shut();
    if (!menu || !open || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
    e.preventDefault();
    const items = [...(box.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? [])];
    const at = items.indexOf(document.activeElement as HTMLElement);
    items[(at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
  };

  return (
    <div
      ref={box}
      className="chinni-pick"
      data-end={end || undefined}
      data-marked={marked || undefined}
      onKeyDown={onKey}
      onPointerEnter={(e) => {
        if (e.pointerType !== "mouse" || open) return;
        hovered.current = true;
        show();
      }}
      onPointerLeave={(e) => {
        // Not while a handle is being dragged.
        if (e.pointerType !== "mouse" || !hovered.current || e.buttons) return;
        hovered.current = false;
        setOpen(false);
      }}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        aria-haspopup={menu ? "menu" : undefined}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={menu ? `${title}: ${label}` : undefined}
        onClick={() => {
          const kept = hovered.current && open;
          hovered.current = false;
          if (kept || !open) show();
          else setOpen(false);
        }}
        className={focus}
      >
        <span className="truncate">{label}</span>
        <ChevronDownIcon className="h-3.5 w-3.5" strokeWidth={2.4} />
      </button>
      {open && (
        <div id={id} role={menu ? "menu" : "group"} aria-label={title} className="chinni-pick-list" onPointerDown={() => (hovered.current = false)} onClick={(e) => menu && (e.target as Element).closest("button") && shut()}>
          {children}
        </div>
      )}
    </div>
  );
}

/** One line to pick from a short list. */
export function Pick({ label, title, value, options, onPick, end = false }: { label: string; title: string; value: string; options: { id: string; name: string }[]; onPick: (id: string) => void; end?: boolean }) {
  return (
    <Drop label={label} title={title} menu end={end}>
      {options.map((o) => (
        <button key={o.id || "all"} type="button" role="menuitemradio" aria-checked={o.id === value} onClick={() => o.id !== value && onPick(o.id)}>
          <i aria-hidden>{o.id === value && <CheckLineIcon className="h-3 w-3" strokeWidth={3} />}</i>
          <span className="min-w-0 break-words">{o.name}</span>
        </button>
      ))}
    </Drop>
  );
}

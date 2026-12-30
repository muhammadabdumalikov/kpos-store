"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { usePreviewTheme } from "@/context/StoreThemeContext";
import { useTranslations } from "@/hooks/useTranslations";
import { CloseIcon } from "../../icons/ShopIcons";
import { focus } from "../parts";

// Shabnam in four colour schemes, to try with one press (the Eurus demo's
// "Store colors"). Only in the owner's theme preview: a shopper never gets the
// button. The scheme the owner saved in the dashboard is on <html> from the
// server (app/layout, lib/shabnam-scheme) and is where the picker starts. A
// choice made here only tries colours on: it lives in this browser tab, until
// the owner saves another scheme.
// Paint: app/soha/shabnam-ranglar.css. "zaytun" is shabnam.css itself.

const KEY = "shabnam-scheme:preview";
const FIRST = "zaytun";

// The saved scheme, as the server wrote it on <html>: read once, before the
// picker paints over it. A new page load reads it again.
let saved: string | null = null;

const SCHEMES = [
  { key: FIRST, dot: "#606b57", ground: "#e4e8e0", ink: "#282928", tones: ["#ffffff", "#f3f6ef", "#141514", "#606b57"], name: { uz: "Zaytun va oq", ru: "Оливковый и белый", en: "Olive and white" } },
  { key: "kok", dot: "#25447c", ground: "#d3dae5", ink: "#1a2333", tones: ["#f5f5f3", "#e1e5ea", "#121314", "#25447c"], name: { uz: "Toʻq koʻk", ru: "Тёмно-синий", en: "Deep blue" } },
  { key: "krem", dot: "#e8dcd0", ground: "#dacfc4", ink: "#000000", tones: ["#ffffff", "#f3eeea", "#000000", "#e8dcd0"], name: { uz: "Krem", ru: "Кремовый", en: "Cream" } },
  { key: "laym", dot: "#dfff4f", ground: "#f7ffd5", ink: "#000000", tones: ["#ffffff", "#f5f5f5", "#000000", "#dfff4f"], name: { uz: "Qora va laym", ru: "Чёрный и лайм", en: "Black and lime" } },
] as const;

const WORDS = {
  uz: { open: "Doʻkon ranglari", title: "Shabnam 4 rangda", text: "Butun doʻkon ranglarini bir bosishda almashtiring.", note: "Bu yerda rangni sinab koʻrasiz. Doʻkoningizga saqlash uchun uni admin sozlamalarida tanlang." },
  ru: { open: "Цвета магазина", title: "Shabnam в 4 цветах", text: "Меняйте цвета всего магазина одним нажатием.", note: "Здесь можно примерить цвет. Чтобы сохранить его в магазине, выберите его в настройках админки." },
  en: { open: "Store colours", title: "Shabnam in 4 colours", text: "Change the whole shop’s colours with one press.", note: "Here you try a colour on. To keep it for your shop, choose it in the dashboard settings." },
};

const known = (key: string | null | undefined) => SCHEMES.find((s) => s.key === key)?.key ?? null;

function paint(key: string) {
  if (key === FIRST) document.documentElement.removeAttribute("data-scheme");
  else document.documentElement.setAttribute("data-scheme", key);
}

function Picker() {
  const { t, locale } = useTranslations();
  const words = WORDS[locale] ?? WORDS.uz;
  const box = useRef<HTMLDialogElement>(null);
  const [now, setNow] = useState<string>(FIRST);

  // Before the paint: another page of the preview, or a reload, opens in the chosen scheme.
  useLayoutEffect(() => {
    saved ??= known(document.documentElement.getAttribute("data-scheme")) ?? FIRST;
    let key: string = saved;
    try {
      // "saved>tried": what was tried counts while the saved scheme is still the same.
      const [base, tried] = (window.sessionStorage.getItem(KEY) ?? "").split(">");
      if (base === saved) key = known(tried) ?? saved;
    } catch {
      // No storage in this frame: the scheme lasts until the page is loaded again.
    }
    paint(key);
    setNow(key);
  }, []);

  const pick = (key: string) => {
    paint(key);
    setNow(key);
    try {
      window.sessionStorage.setItem(KEY, `${saved ?? FIRST}>${key}`);
    } catch {
      // As above.
    }
  };

  return (
    <>
      <button type="button" className={`shabnam-tones ${focus}`} aria-haspopup="dialog" onClick={() => box.current?.showModal()}>
        <span aria-hidden>
          {SCHEMES.map((s) => (
            <i key={s.key} style={{ background: s.dot }} />
          ))}
        </span>
        <b>{words.open}</b>
      </button>
      <dialog
        ref={box}
        className="shabnam-tones-box"
        aria-label={words.title}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <div className="shabnam-tones-in">
          <h2>{words.title}</h2>
          <p>{words.text}</p>
          <button type="button" className={`shabnam-tones-shut ${focus}`} aria-label={t("common.close")} onClick={() => box.current?.close()}>
            <CloseIcon className="h-5 w-5" strokeWidth={1.5} />
          </button>
          <div className="shabnam-tones-grid">
            {SCHEMES.map((s) => (
              <button key={s.key} type="button" aria-pressed={now === s.key} onClick={() => pick(s.key)} style={{ background: s.ground, color: s.ink }} className={focus}>
                <b aria-hidden>Aa</b>
                <span aria-hidden>
                  {s.tones.map((c) => (
                    <i key={c} style={{ background: c }} />
                  ))}
                </span>
                {s.name[locale] ?? s.name.uz}
              </button>
            ))}
          </div>
        </div>
        <p>{words.note}</p>
      </dialog>
    </>
  );
}

/** The picker in Shabnam's preview; nothing anywhere else. */
export function ShabnamColours() {
  return usePreviewTheme() === "shabnam" ? <Picker /> : null;
}

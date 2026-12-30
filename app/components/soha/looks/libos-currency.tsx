"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { chooseCurrency, tryRate, useMoneyView, type Currency } from "@/hooks/useLibosCurrency";
import { useTranslations } from "@/hooks/useTranslations";
import { formatAmount } from "@/lib/format";
import { ChevronDownIcon } from "../../icons/ShopIcons";
import { focus } from "../parts";

// Libos's choice of currency, where Blum has it: beside the language in the
// bar, in the phone's menu and in the footer. Two currencies, no countries.
// What it may promise is in hooks/useLibosCurrency.

const WORDS = {
  uz: {
    choose: "Valyutani tanlash",
    UZS: "Soʼm",
    USD: "AQSH dollari",
    rate: "Sinov kursi: 1 dollar necha soʼm?",
    hint: "Faqat shu koʼrib chiqishda. Xaridorlarga koʼrinmaydi.",
    apply: "Qoʼllash",
    bad: "1 000 dan 1 000 000 gacha son yozing.",
    note: "Dollardagi narxlar taxminiy: 1 USD = {rate} soʼm. Savat va buyurtma soʼmda hisoblanadi.",
    trial: "Sinov kursi (haqiqiy emas): 1 USD = {rate} soʼm. Savat va buyurtma soʼmda hisoblanadi.",
  },
  ru: {
    choose: "Выбрать валюту",
    UZS: "Сум",
    USD: "Доллар США",
    rate: "Пробный курс: сколько сумов в 1 долларе?",
    hint: "Только в этом просмотре. Покупатели его не видят.",
    apply: "Применить",
    bad: "Введите число от 1 000 до 1 000 000.",
    note: "Цены в долларах примерные: 1 USD = {rate} сум. Корзина и заказ считаются в сумах.",
    trial: "Пробный курс (не настоящий): 1 USD = {rate} сум. Корзина и заказ считаются в сумах.",
  },
  en: {
    choose: "Select currency",
    UZS: "Uzbek soʼm",
    USD: "US dollar",
    rate: "Trial rate: how many soʼm in 1 dollar?",
    hint: "Only in this preview. Shoppers do not see it.",
    apply: "Apply",
    bad: "Enter a number from 1,000 to 1,000,000.",
    note: "Dollar prices are approximate: 1 USD = {rate} UZS. The cart and the order are in UZS.",
    trial: "Trial rate (not a real one): 1 USD = {rate} UZS. The cart and the order are in UZS.",
  },
};

const CODES: Currency[] = ["UZS", "USD"];

function useWords() {
  const { locale } = useTranslations();
  return WORDS[locale] ?? WORDS.uz;
}

/** The two currencies; in a preview without the shop's rate, the rate to try. */
function Choices({ onDone, className }: { onDone?: () => void; className?: string }) {
  const w = useWords();
  const { code, rate, trial, preview } = useMoneyView();
  const [asking, setAsking] = useState(false);
  const [bad, setBad] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (asking) field.current?.focus();
  }, [asking]);
  const own = rate !== null && !trial;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const ok = tryRate(field.current?.value ?? "");
    setBad(!ok);
    if (ok) onDone?.();
  };
  return (
    <>
      <div role="group" aria-label={w.choose} className={className}>
        {CODES.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={code === c}
            className={focus}
            onClick={() => {
              if (c === "USD" && !rate) return setAsking(true);
              chooseCurrency(c);
              onDone?.();
            }}
          >
            {c} · {w[c]}
          </button>
        ))}
      </div>
      {preview && !own && (asking || trial) && (
        <form className="libos-rate" onSubmit={submit} noValidate>
          <label>
            {w.rate}
            <input ref={field} name="rate" inputMode="decimal" autoComplete="off" defaultValue={rate ?? ""} aria-invalid={bad || undefined} aria-describedby="libos-rate-hint" />
          </label>
          <small id="libos-rate-hint" role={bad ? "alert" : undefined}>
            {bad ? w.bad : w.hint}
          </small>
          <button type="submit" className={focus}>
            {w.apply}
          </button>
        </form>
      )}
    </>
  );
}

/** The button with its list, beside the language. Nothing where there is nothing to choose. */
export function CurrencyMenu({ up = false }: { up?: boolean }) {
  const w = useWords();
  const { code, rate, preview } = useMoneyView();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const press = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", press);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", press);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  if (!rate && !preview) return null;
  return (
    <div ref={box} className="libos-lang" data-up={up || undefined}>
      <button ref={button} type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={`${w.choose}: ${code}`} className={`libos-langbtn ${focus}`}>
        {code}
        <ChevronDownIcon className="h-3.5 w-3.5" strokeWidth={1.6} />
      </button>
      {open && (
        <div className="libos-langlist">
          <Choices
            onDone={() => {
              setOpen(false);
              button.current?.focus();
            }}
          />
        </div>
      )}
    </div>
  );
}

/** The same in the phone's menu, laid open. */
export function CurrencyRow() {
  const { rate, preview } = useMoneyView();
  if (!rate && !preview) return null;
  return (
    <div className="libos-menu-money">
      <Choices className="libos-menu-langs" />
    </div>
  );
}

/** While dollars are shown, on every page: the rate, and that the order is in soʼm. */
export function CurrencyNote() {
  const w = useWords();
  const { code, rate, trial } = useMoneyView();
  if (code !== "USD" || !rate) return null;
  const figure = Number.isInteger(rate) ? formatAmount(rate) : `${formatAmount(Math.floor(rate))}.${rate.toFixed(2).split(".")[1]}`;
  return (
    <p className="libos-money-note" role="status">
      {(trial ? w.trial : w.note).replace("{rate}", figure)}
    </p>
  );
}

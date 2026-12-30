"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import { isEmail, subscribe } from "@/lib/libos-signup";
import type { StoreInfo } from "@/lib/store-api";
import { getStoreSlugClient } from "@/lib/store-slug";
import { sectionOf } from "@/lib/theme-sections";
import { ArrowRightIcon } from "../../icons/ShopIcons";
import { focus } from "../parts";

// The newsletter field in Shabnam's footer. "Done" is said only after the
// shop's server has taken the address. A live shop gets the form only while its
// API says it keeps them (`canSubscribe: true` in /store/info, with POST /store/subscribe); the
// owner's preview shows a sample that sends nothing and says so.

export type Newsletter = { title?: string; text?: string };

export function letterOf(info: StoreInfo | null): (Newsletter & { sample?: boolean }) | null {
  const letter = sectionOf<Newsletter>(info, "newsletter");
  if (!letter) return null;
  const ready = (info as { canSubscribe?: boolean } | null)?.canSubscribe === true;
  if (letter.sample || ready) return letter;
  // The owner's own words, not sendable yet: they see them in the preview only.
  return info?.samples ? { ...letter, sample: true } : null;
}

const WORDS = {
  uz: { title: "Yangiliklarga obuna", email: "Email", send: "Obuna boʻlish", bad: "Email manzilni toʻgʻri yozing", failed: "Yuborilmadi. Birozdan keyin qayta urinib koʻring", done: "Rahmat, manzilingiz qabul qilindi", sample: "Namuna: manzil hech qayerga yuborilmadi", note: "Namuna: xaridorga koʻrinmaydi" },
  ru: { title: "Подписка на новости", email: "Email", send: "Подписаться", bad: "Проверьте адрес почты", failed: "Не отправлено. Попробуйте чуть позже", done: "Спасибо, адрес принят", sample: "Образец: адрес никуда не отправлен", note: "Образец: покупатели его не видят" },
  en: { title: "Subscribe to our news", email: "Email", send: "Subscribe", bad: "Check the email address", failed: "Not sent. Please try again a little later", done: "Thank you, your address is saved", sample: "Sample: the address was not sent anywhere", note: "Sample: shoppers do not see it" },
};
type State = "idle" | "bad" | "sending" | "done" | "failed" | "sample";
const never = () => () => {};

export function Letter({ letter }: { letter: Newsletter & { sample?: boolean } }) {
  const words = WORDS[useTranslations().locale];
  // Pressed before the page has come alive, the form would reload it: the button waits.
  const ready = useSyncExternalStore(never, () => true, () => false);
  const [email, setEmail] = useState("");
  const [state, setState] = useState<State>("idle");
  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (state === "sending") return;
    const address = email.trim();
    if (!isEmail(address)) return setState("bad");
    if (letter.sample) return setState("sample");
    setState("sending");
    try {
      await subscribe(address, getStoreSlugClient());
      setState("done");
    } catch {
      setState("failed");
    }
  };
  const said = state === "idle" || state === "sending" ? "" : words[state];
  return (
    <div className="shabnam-letter">
      <h2>{letter.title || words.title}</h2>
      {state !== "done" && (
        <form noValidate onSubmit={send}>
          <input
            type="email"
            autoComplete="email"
            autoCapitalize="off"
            spellCheck={false}
            maxLength={254}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (state !== "sending") setState("idle");
            }}
            readOnly={state === "sending"}
            placeholder={words.email}
            aria-label={words.email}
            aria-invalid={state === "bad" || undefined}
            aria-describedby="shabnam-letter-said"
          />
          <button type="submit" disabled={!ready} aria-disabled={state === "sending" || undefined} aria-label={words.send} className={focus}>
            <ArrowRightIcon className="h-5 w-5" />
          </button>
        </form>
      )}
      <p id="shabnam-letter-said" role="status" className="shabnam-letter-said">
        {said}
      </p>
      {letter.text && <p>{letter.text}</p>}
      {letter.sample && <small className="shabnam-sample">{words.note}</small>}
    </div>
  );
}

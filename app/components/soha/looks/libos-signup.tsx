"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */

import { useState, useSyncExternalStore, type FormEvent } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import { isEmail, signupOf, subscribe } from "@/lib/libos-signup";
import { placeOf } from "@/lib/sample-place";
import type { StoreInfo } from "@/lib/store-api";
import { getStoreSlugClient } from "@/lib/store-slug";
import { useReveal } from "../motion";
import { focus } from "../parts";

// The picture with the first-order offer and one field, after Blum's: on the
// home page, and darker under the catalogue. The shop's own offer
// (lib/libos-signup), else in the owner's preview a sample that says it is one
// and sends nothing. "Done" is said only after the shop's server has taken the
// address.

const never = () => () => {};

type State = "idle" | "bad" | "sending" | "done" | "failed" | "sample";

export default function LibosSignup({ info, at = "home" }: { info: StoreInfo | null; at?: "home" | "catalog" }) {
  const { t } = useTranslations();
  const box = useReveal<HTMLElement>();
  // Pressed before the page has come alive, the form would reload it: the button waits.
  const ready = useSyncExternalStore(never, () => true, () => false);
  const [email, setEmail] = useState("");
  const [state, setState] = useState<State>("idle");
  const [code, setCode] = useState<string | null>(null);

  const offer = signupOf(info);
  if (!offer) return null;

  const dark = at === "catalog";
  // The sample's catalogue has a picture of its own.
  const image = dark && offer.trial === "sample" ? placeOf(info, "signupCatalog", offer.image ?? null) : (offer.image ?? null);
  const title = offer.title?.trim() || (offer.percent ? t("signup.title").replace("{percent}", String(offer.percent)) : t("signup.titleNews"));
  const text = offer.text?.trim() || t("signup.text");

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (state === "sending") return;
    const address = email.trim();
    if (!isEmail(address)) return setState("bad");
    if (offer.trial) return setState("sample");
    setState("sending");
    try {
      setCode(await subscribe(address, getStoreSlugClient()));
      setState("done");
    } catch {
      setState("failed");
    }
  };

  const said = {
    idle: "",
    sending: "",
    bad: t("signup.bad"),
    failed: t("signup.failed"),
    sample: t("signup.sample"),
    done: code ? `${t("signup.done")} ${t("signup.code").replace("{code}", code)}` : t("signup.done"),
  }[state];

  return (
    <section ref={box} aria-labelledby="home-signup" className="libos-signup libos-full" data-dark={dark || undefined}>
      {image && (
        <div className="libos-signup-photo">
          <img src={image} alt="" loading="lazy" decoding="async" />
        </div>
      )}
      <div className="libos-signup-in">
        <h2 id="home-signup" className="libos-h2">
          {title}
        </h2>
        <p>{text}</p>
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
              placeholder={t("signup.email")}
              aria-label={t("signup.email")}
              aria-invalid={state === "bad" || undefined}
              aria-describedby="home-signup-said"
            />
            <button type="submit" disabled={!ready} aria-disabled={state === "sending" || undefined} className={`libos-btn ${focus}`} data-kind={dark ? "white" : "black"}>
              <span>{state === "sending" ? t("common.sending") : t("signup.button")}</span>
            </button>
          </form>
        )}
        <p id="home-signup-said" role="status" className="libos-signup-said">
          {said}
        </p>
      </div>
      {offer.trial && <small>{t(offer.trial === "off" ? "signup.noteOff" : "signup.note")}</small>}
    </section>
  );
}

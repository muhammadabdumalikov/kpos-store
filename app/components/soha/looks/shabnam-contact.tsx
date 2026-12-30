"use client";
/* eslint-disable @next/next/no-img-element -- shop pictures come from whatever host the shop's storage uses */

import { useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { useTranslations } from "@/hooks/useTranslations";
import { formatPhone } from "@/lib/format";
import { isEmail } from "@/lib/libos-signup";
import { CONTACT_LABEL, contactSection, formOf, MESSAGE_LIMITS, pickupPlace, sendMessage } from "@/lib/shabnam-contact";
import type { StoreInfo } from "@/lib/store-api";
import { sellerChatHref, storeContacts } from "@/lib/store-contacts";
import { getStoreSlugClient } from "@/lib/store-slug";
import { PhoneIcon, StoreIcon } from "../../icons/DeliveryIcons";
import { InstagramIcon, TelegramIcon } from "../../icons/ShopIcons";
import { useShopImage } from "../../shop-facts";
import { focus } from "../parts";

// Shabnam's contact page: a tall picture beside the words, the form and the
// shop's own contacts. When there is a form is told in lib/shabnam-contact.
// Paint: app/soha/shabnam-contact.css.

const WORDS = {
  uz: {
    title: "Savolingiz bormi? Bizga yozing",
    name: "Ism",
    email: "Email",
    phone: "Telefon raqami",
    message: "Xabar",
    send: "Yuborish",
    sending: "Yuborilmoqda…",
    badEmail: "Email manzilni toʻgʻri yozing",
    noMessage: "Xabaringizni yozing",
    failed: "Yuborilmadi. Yozganlaringiz joyida, birozdan keyin qayta urinib koʻring",
    done: "Rahmat, xabaringiz qabul qilindi",
    sample: "Namuna: xabar hech qayerga yuborilmadi",
    note: "Namuna: bu forma xaridorga koʻrinmaydi",
    address: "Manzil",
  },
  ru: {
    title: "Есть вопрос? Напишите нам",
    name: "Имя",
    email: "Email",
    phone: "Номер телефона",
    message: "Сообщение",
    send: "Отправить",
    sending: "Отправляем…",
    badEmail: "Проверьте адрес почты",
    noMessage: "Напишите сообщение",
    failed: "Не отправлено. Текст сохранён в форме, попробуйте чуть позже",
    done: "Спасибо, сообщение принято",
    sample: "Образец: сообщение никуда не отправлено",
    note: "Образец: покупатели эту форму не видят",
    address: "Адрес",
  },
  en: {
    title: "Questions? Write to us",
    name: "Name",
    email: "Email",
    phone: "Phone number",
    message: "Message",
    send: "Send",
    sending: "Sending…",
    badEmail: "Check the email address",
    noMessage: "Write your message",
    failed: "Not sent. Your text is still here, please try again a little later",
    done: "Thank you, your message is received",
    sample: "Sample: the message was not sent anywhere",
    note: "Sample: shoppers do not see this form",
    address: "Address",
  },
};

type State = "idle" | "badEmail" | "noMessage" | "sending" | "done" | "failed" | "sample";
const never = () => () => {};
const EMPTY = { name: "", email: "", phone: "", message: "" };
type Key = keyof typeof EMPTY;

function ContactForm({ sample }: { sample: boolean }) {
  const words = WORDS[useTranslations().locale];
  // Pressed before the page has come alive, the form would reload it: the button waits.
  const ready = useSyncExternalStore(never, () => true, () => false);
  const [value, setValue] = useState(EMPTY);
  const [state, setState] = useState<State>("idle");

  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (state === "sending") return;
    const form = e.currentTarget;
    const refuse = (why: State, field: Key) => {
      setState(why);
      (form.elements.namedItem(field) as HTMLElement | null)?.focus();
    };
    const email = value.email.trim();
    const message = value.message.trim();
    if (!isEmail(email)) return refuse("badEmail", "email");
    if (!message) return refuse("noMessage", "message");
    if (sample) return setState("sample");
    setState("sending");
    try {
      const name = value.name.trim();
      const phone = value.phone.trim();
      await sendMessage({ email, message, ...(name && { name }), ...(phone && { phone }) }, getStoreSlugClient());
      setValue(EMPTY);
      setState("done");
    } catch {
      setState("failed");
    }
  };

  const field = (key: Key, wrong: State | null, more: React.InputHTMLAttributes<HTMLInputElement> | null) => {
    const shared = {
      id: `shabnam-contact-${key}`,
      name: key,
      maxLength: MESSAGE_LIMITS[key],
      value: value[key],
      placeholder: " ",
      readOnly: state === "sending",
      required: wrong !== null,
      "aria-invalid": (wrong !== null && state === wrong) || undefined,
      "aria-describedby": wrong !== null && state === wrong ? "shabnam-contact-said" : undefined,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setValue((v) => ({ ...v, [key]: e.target.value }));
        if (state !== "sending") setState("idle");
      },
    };
    return (
      <div className="shabnam-contact-field">
        {more ? <input {...shared} {...more} /> : <textarea {...shared} rows={4} />}
        <label htmlFor={shared.id}>
          {words[key]}
          {wrong !== null && <span aria-hidden> *</span>}
        </label>
      </div>
    );
  };

  const said = state === "idle" || state === "sending" ? "" : words[state];
  return (
    <form noValidate onSubmit={send} className="shabnam-contact-form">
      {field("name", null, { type: "text", autoComplete: "name" })}
      {field("email", "badEmail", { type: "email", autoComplete: "email", autoCapitalize: "off", spellCheck: false })}
      {field("phone", null, { type: "tel", autoComplete: "tel" })}
      {field("message", "noMessage", null)}
      <button type="submit" disabled={!ready} aria-disabled={state === "sending" || undefined} className={`shabnam-btn shabnam-btn--full ${focus}`}>
        {state === "sending" ? words.sending : words.send}
      </button>
      <p id="shabnam-contact-said" role="status" data-state={state}>
        {said}
      </p>
      {sample && <small>{words.note}</small>}
    </form>
  );
}

function Way({ icon, label, value, href }: { icon: ReactNode; label: string; value: string; href?: string }) {
  const inside = (
    <>
      {icon}
      <span>
        <small>{label}</small>
        {value}
      </span>
    </>
  );
  if (!href) return <div>{inside}</div>;
  return (
    <a href={href} className={focus} {...(href.startsWith("tel:") ? {} : { target: "_blank", rel: "noopener noreferrer" })}>
      {inside}
    </a>
  );
}

export function ShabnamContact({ info }: { info: StoreInfo }) {
  const { t, locale } = useTranslations();
  const words = WORDS[locale];
  const section = contactSection(info);
  const own = useShopImage(section?.picture);
  const cover = useShopImage(info.cover);
  const picture = own.url ? own : cover;
  const form = formOf(info);
  const chat = sellerChatHref(info);
  const place = pickupPlace(info);
  const contacts = storeContacts(info);
  const name = (key: "telegram" | "instagram") => `@${info.contacts?.[key]?.trim().replace(/^@/, "")}`;

  return (
    <section className="shabnam-contact" data-side={section?.side === "right" ? "right" : undefined} data-bare={!picture.url || undefined}>
      {picture.url && (
        <div className="shabnam-contact-photo">
          <img src={picture.url} alt="" fetchPriority="high" onError={picture.onError} />
        </div>
      )}
      <div className="shabnam-contact-body">
        <h1>{section?.title || (form || chat ? words.title : CONTACT_LABEL[locale])}</h1>
        {section?.text && <p className="shabnam-contact-text">{section.text}</p>}
        {form ? (
          <ContactForm sample={form === "sample"} />
        ) : (
          chat && (
            <a href={chat} target="_blank" rel="noopener noreferrer" className={`shabnam-btn shabnam-btn--full ${focus}`}>
              {t("product.askSeller")}
            </a>
          )
        )}
        {(contacts.length > 0 || place) && (
          <ul aria-label={t("home.contactsAria")} className="shabnam-contact-ways">
            {contacts.map((c) => (
              <li key={c.key}>
                {c.key === "phone" ? (
                  <Way icon={<PhoneIcon className="h-5 w-5" />} label={t("home.call")} value={formatPhone(info.contacts?.phone ?? "")} href={c.href} />
                ) : c.key === "telegram" ? (
                  <Way icon={<TelegramIcon className="h-5 w-5" />} label="Telegram" value={name("telegram")} href={c.href} />
                ) : (
                  <Way icon={<InstagramIcon className="h-5 w-5" />} label="Instagram" value={name("instagram")} href={c.href} />
                )}
              </li>
            ))}
            {place && (
              <li>
                <Way icon={<StoreIcon className="h-5 w-5" />} label={words.address} value={place} />
              </li>
            )}
          </ul>
        )}
      </div>
    </section>
  );
}

import { apiBase, type StoreInfo } from "./store-api";
import { sectionOf } from "./theme-sections";

// The sign-up banner of Libos (looks/libos-signup.tsx): what it says (section
// "signup"), and where an address goes. A live shop shows no banner until its
// API says it keeps addresses (the owner has switched that on); the owner's
// preview shows it as a sample that sends nothing:
//   GET  /store/info                       canSubscribe: true
//   POST /store/subscribe?store=<slug>     { email } -> 2xx { code?: string }

export type ShopSignup = {
  /** Off the first order, 1 to 99; absent: news only, no discount is promised. */
  percent?: number;
  /** The shop's own words in place of the theme's. */
  title?: string;
  text?: string;
  /** Wide picture behind the words; without one the banner is black. */
  image?: string;
};

/** `trial`: it can't take an address. "sample": the theme's own offer; "off": the shop's, with no place to send it yet. */
export type Signup = ShopSignup & { trial: "sample" | "off" | null };

export function signupOf(info: StoreInfo | null | undefined): Signup | null {
  const s = sectionOf<ShopSignup>(info, "signup");
  if (!s) return null;
  const works = (info as { canSubscribe?: boolean }).canSubscribe === true;
  if (!s.sample && !works && !info?.samples) return null;
  const n = s.percent;
  return { ...s, percent: typeof n === "number" && n >= 1 && n <= 99 ? n : undefined, trial: s.sample ? "sample" : works ? null : "off" };
}

export const isEmail = (s: string) => s.length <= 254 && /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(s);

/** Resolves only when the shop's server has taken the address; the code, if it gave one. */
export async function subscribe(email: string, slug: string | null): Promise<string | null> {
  const res = await fetch(`${apiBase()}/store/subscribe${slug ? `?store=${encodeURIComponent(slug)}` : ""}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Subscribe failed: ${res.status}`);
  const body = (await res.json().catch(() => null)) as { code?: unknown } | null;
  return typeof body?.code === "string" && body.code ? body.code : null;
}

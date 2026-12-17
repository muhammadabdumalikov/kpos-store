// A shop's own UI: pages the shop has built itself (with its agent, on our
// template kpos-store-starter) and that open at its usual address in place of
// ours. Its code runs in the shopper's browser and talks to the store API, the
// same one our pages use; here it is only handed out.
//
// Whatever goes wrong on the way (no such version, a file missing, the backend
// not answering) ends in null, and the shop opens in our standard look.

import type { NextRequest } from "next/server";
import { slugFromHost } from "../store-slug";
import { apiBase, type StoreInfo } from "../store-api";
import { PREVIEW_PARAM, previewThemeKey } from "../theme-preview";
import { ownUiFile, typeOf } from "./files";
import { ownUiPage, splitPage } from "./page";
import { contentPolicy } from "./policy";
import { remember } from "./remember";

/** Null: no such shop. */
const shopInfo = remember<StoreInfo | null>(
  async (slug) => {
    const res = await fetch(`${apiBase()}/store/info?store=${encodeURIComponent(slug)}`);
    if (res.status >= 400 && res.status < 500) return null;
    if (!res.ok) throw new Error(`store info: ${res.status}`);
    return res.json();
  },
  // A switch to or from the own UI is seen within a minute or so; the shop
  // whose first visitor of the hour this is waits for the truth.
  { fresh: 30_000, stale: 5 * 60_000, wait: 1_500, max: 5_000 },
);

async function readPage(key: string) {
  const [slug, version] = key.split("/");
  const file = await ownUiFile(slug, version, "index.html");
  return file && splitPage(new TextDecoder().decode(file));
}
/** A version never changes; that there is none may. */
const fresh = (page: unknown) => (page ? Infinity : 60_000);
const pages = remember(readPage, { fresh, stale: Infinity, wait: 5_000, max: 500 });
/** Apart from the live ones: anybody can ask for any id here. */
const previewPages = remember(readPage, { fresh, stale: 60_000, wait: 5_000, max: 50 });

/** Ours for every shop, whatever its UI brings. */
const OURS = new Set(["/robots.txt", "/sitemap.xml"]);

// "Ko'rish" in the dashboard: `?preview_ui=<version>` shows a version to this
// browser alone for an hour, before shoppers get it; `?preview_ui=off` ends it.
// A version's id is known only to those who may see it.
const PREVIEW_UI = "preview_ui";
const PREVIEW_COOKIE = "kpos_preview_ui";
const PREVIEW_SECONDS = 3600;
const VERSION = /^[\w-]{1,64}$/;

const common = { "Content-Security-Policy": contentPolicy, "X-Content-Type-Options": "nosniff" };

/** The answer from the shop's own UI, or null for our own pages. */
export async function ownUi(request: NextRequest): Promise<Response | null> {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const host = request.headers.get("host")?.trim().toLowerCase() ?? "";
  const slug = slugFromHost(host);
  const url = request.nextUrl;
  if (!slug || OURS.has(url.pathname)) return null;
  // The owner trying one of our themes on (lib/theme-preview), and a tab that
  // still shows our pages and is moving between them.
  if (previewThemeKey(url.searchParams.get(PREVIEW_PARAM)) || request.headers.has("rsc")) return null;

  const local = /\.(localhost|test)$/.test(host.split(":")[0]);
  const origin = `${local ? "http" : "https"}://${host}`;
  const asked = url.searchParams.get(PREVIEW_UI);
  if (asked !== null) {
    const on = VERSION.test(asked) && asked !== "off";
    const back = new URL(url.pathname + url.search, origin);
    back.searchParams.delete(PREVIEW_UI);
    return new Response(null, {
      status: 302,
      headers: {
        Location: back.href,
        "Set-Cookie": `${PREVIEW_COOKIE}=${on ? asked : ""}; Path=/; Max-Age=${on ? PREVIEW_SECONDS : 0}; HttpOnly; SameSite=Lax`,
        "Cache-Control": "no-store",
      },
    });
  }

  try {
    const info = await shopInfo(slug);
    if (!info) return null;
    // Also before a file: a UI that cannot open as a page is not used at all.
    let version = request.cookies.get(PREVIEW_COOKIE)?.value;
    let parts = version && VERSION.test(version) ? await previewPages(`${slug}/${version}`).catch(() => null) : null;
    const preview = !!parts;
    if (!parts) {
      version = info.ui ?? undefined;
      parts = version && VERSION.test(version) ? await pages(`${slug}/${version}`) : null;
    }
    if (!parts || !version) return null;

    const name = url.pathname.slice(url.pathname.lastIndexOf("/") + 1);
    if (name.includes(".")) {
      const path = decodeURIComponent(url.pathname.slice(1));
      const file = path === "index.html" || path.split("/").includes("..") ? null : await ownUiFile(slug, version, path);
      if (!file) return null;
      // Vite puts a hash of the content into these names.
      const forever = /^assets\/.+-[\w-]{8}\.\w+$/.test(path);
      return new Response(file, {
        headers: {
          ...common,
          "Content-Type": typeOf(path),
          "Cache-Control": forever ? "public, max-age=31536000, immutable" : preview ? "no-store" : "public, max-age=300",
        },
      });
    }
    const { html, status } = await ownUiPage(parts, slug, info, new URL(url), origin, preview);
    return new Response(html, {
      status,
      headers: { ...common, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-cache" },
    });
  } catch (e) {
    console.error(`own UI of ${slug}: ${(e as Error).message}`);
    return null;
  }
}

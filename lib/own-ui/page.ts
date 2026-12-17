// The own UI's one page, index.html, with what must be in it before any
// script runs: the shop it is for, and the title, description and picture that
// Telegram, Instagram and search engines read, which never run scripts.

import uz from "../../i18n/messages/uz.json";
import { jsonLd, productJsonLd, productWords, shopWords } from "../page-meta";
import { getStoreCategories, getStoreProduct, apiBase, type StoreInfo } from "../store-api";
import { BOOT } from "./boot";
import { remember } from "./remember";

const READ = { fresh: 60_000, stale: 10 * 60_000, wait: 1_500, max: 2_000 };
const split = (key: string) => [key.slice(0, key.indexOf("/")), key.slice(key.indexOf("/") + 1)];
const product = remember((key) => getStoreProduct(split(key)[1], split(key)[0]), READ);
const categories = remember((slug) => getStoreCategories(slug), READ);

type Head = {
  title: string;
  shareTitle: string;
  description: string;
  image: string | null;
  canonical: string | null;
  /** Kept out of search: the shopper's own pages. */
  hidden?: boolean;
  data?: unknown;
  status: number;
};

const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

async function headOf(slug: string, info: StoreInfo, url: URL, origin: string): Promise<Head> {
  const shop = shopWords(info);
  const plain: Head = { title: shop.name, shareTitle: shop.name, description: shop.description, image: shop.image, canonical: null, status: 200 };
  const path = url.pathname.replace(/\/+$/, "") || "/";
  if (path === "/") return { ...plain, canonical: "/" };

  if (path === "/catalog") {
    if (url.searchParams.get("q")?.trim()) return { ...plain, title: `${uz.nav.catalog} · ${shop.name}`, hidden: true };
    const id = url.searchParams.get("category");
    const name = id ? (await categories(slug).catch(() => [])).find((c) => c.id === id)?.name : undefined;
    return {
      ...plain,
      title: `${name ?? uz.nav.catalog} · ${shop.name}`,
      canonical: name ? `/catalog?category=${encodeURIComponent(id!)}` : "/catalog",
    };
  }

  if (path.startsWith("/products/")) {
    const id = path.slice("/products/".length);
    const found = ID.test(id) ? await product(`${slug}/${id.toLowerCase()}`).catch(() => undefined) : null;
    if (found === undefined) return plain; // not read in time: the page itself still can
    if (found === null) return { ...plain, hidden: true, status: 404 };
    const words = productWords(found, info.name);
    const category = (await categories(slug).catch(() => [])).find((c) => c.id === found.categoryId)?.name ?? null;
    return {
      ...words,
      title: `${found.name} · ${shop.name}`,
      data: productJsonLd(found, origin, info.name, category),
      status: 200,
    };
  }
  return { ...plain, hidden: /^\/(cart|checkout|orders?|tg)(\/|$)/.test(path) };
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * The tags of the shop's own index.html that ours replace. Null when it has
 * no <head> to write into: such a page is not served.
 */
export function splitPage(html: string): [before: string, after: string] | null {
  const head = /<head(\s[^>]*)?>/i.exec(html);
  if (!head) return null;
  const end = head.index + head[0].length;
  const rest = html
    .slice(end)
    .replace(/<title[^>]*>[^<]*<\/title>/i, "")
    .replace(/<meta\s[^>]*>/gi, (tag) => (/\s(?:name|property)\s*=\s*["']?(?:description|robots|og:|twitter:)/i.test(tag) ? "" : tag))
    .replace(/<link\s[^>]*>/gi, (tag) => (/\srel\s*=\s*["']?canonical/i.test(tag) ? "" : tag));
  return [html.slice(0, end), rest];
}

/** Above a version its owner is trying out. It scrolls away, so that it hides nothing of the page. */
const PREVIEW_BAR =
  '<div style="position:relative;z-index:2147483647;display:flex;gap:12px;justify-content:center;padding:9px 16px;background:#0459e5;color:#fff;font:500 13px/1.4 system-ui,sans-serif">' +
  "Ko'rib chiqish: buyurtma yuborilmaydi" +
  '<a href="/?preview_ui=off" style="color:#fff;text-decoration:underline">Chiqish</a></div>';

/** The page for this address, ready to send. `preview`: see PREVIEW_UI in ./index. */
export async function ownUiPage(
  parts: [string, string],
  slug: string,
  info: StoreInfo,
  url: URL,
  origin: string,
  preview: boolean,
): Promise<{ html: string; status: number }> {
  const h = await headOf(slug, info, url, origin);
  const site = shopWords(info).name;
  const meta = (name: string, value: string | null, attr = "property") => (value ? `<meta ${attr}="${name}" content="${esc(value)}">` : "");
  const tags = [
    // First of all: some links are read only by their first kilobytes.
    '<meta charset="utf-8">',
    `<title>${esc(h.title)}</title>`,
    meta("description", h.description, "name"),
    h.hidden || preview ? meta("robots", "noindex", "name") : "",
    h.canonical ? `<link rel="canonical" href="${esc(origin + h.canonical)}">` : "",
    meta("og:type", "website"),
    meta("og:site_name", site),
    meta("og:title", h.shareTitle),
    meta("og:description", h.description),
    meta("og:locale", "uz_UZ"),
    meta("og:image", h.image),
    meta("twitter:card", h.image && (h.data || info.cover) ? "summary_large_image" : "summary", "name"),
    h.data ? `<script type="application/ld+json">${jsonLd(h.data)}</script>` : "",
    `<script type="application/json" id="kpos-shop">${jsonLd({ slug, api: apiBase(), ...(preview && { preview }) })}</script>`,
    `<script>${BOOT}</script>`,
  ];
  const rest = preview ? parts[1].replace(/<body(\s[^>]*)?>/i, (tag) => tag + PREVIEW_BAR) : parts[1];
  return { html: parts[0] + tags.filter(Boolean).join("\n") + rest, status: h.status };
}

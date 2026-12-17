import { imageHosts } from "../image-hosts";
import { apiBase } from "../store-api";
import { BOOT_HASH } from "./boot";

/**
 * What a shop's own UI may load: its own files and the shop's pictures, and it
 * talks to the store API only. The same list is in the template
 * (kpos-store-starter, scripts/shop.mjs), whose check serves the site with it.
 *
 * It keeps code from outside away and stops data from being sent out behind
 * the shopper's back. It cannot stop a page from leading the shopper to
 * another address. No service workers: one would go on showing this UI after
 * the shop has switched it off.
 */
export const contentPolicy = [
  "default-src 'self'",
  `script-src 'self' https://telegram.org ${BOOT_HASH}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  `img-src 'self' data: blob: ${imageHosts.map((h) => `https://${h}`).join(" ")}`,
  `media-src 'self' blob: ${imageHosts.map((h) => `https://${h}`).join(" ")}`,
  `connect-src 'self' ${new URL(apiBase()).origin}`,
  "frame-src https://www.youtube.com https://www.youtube-nocookie.com https://www.google.com https://maps.google.com https://yandex.uz https://yandex.com",
  "worker-src blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
].join("; ");

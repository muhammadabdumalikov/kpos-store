// The files of a shop's own UI. A version never changes once it is uploaded,
// so a file is read from the backend once and then given from memory.

import { apiBase } from "../store-api";

const KEEP_BYTES = 64 * 1024 * 1024;
/** Bigger files (a video) are passed on and not kept. */
const KEEP_FILE = 4 * 1024 * 1024;
const TIMEOUT_MS = 5_000;

const kept = new Map<string, Uint8Array<ArrayBuffer>>();
let bytes = 0;

/**
 * One file, or null when the shop has no such file; throws when the backend
 * does not answer. For `assets/…` the backend also looks in the versions
 * before this one: a page opened before an upload still asks for its old ones.
 */
export async function ownUiFile(slug: string, version: string, path: string): Promise<Uint8Array<ArrayBuffer> | null> {
  const key = `${slug}/${version}/${path}`;
  const hit = kept.get(key);
  if (hit) {
    kept.delete(key);
    kept.set(key, hit);
    return hit;
  }
  const url = `${apiBase()}/store/ui/${version}/${path.split("/").map(encodeURIComponent).join("/")}?store=${encodeURIComponent(slug)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`own UI file: ${res.status}`);
  const file = new Uint8Array(await res.arrayBuffer());
  if (file.length <= KEEP_FILE) {
    kept.set(key, file);
    bytes += file.length;
    for (const [old, data] of kept) {
      if (bytes <= KEEP_BYTES) break;
      kept.delete(old);
      bytes -= data.length;
    }
  }
  return file;
}

// The type is ours to say, by the file's name; with "nosniff" a browser takes
// nothing else for a page or a script.
const TYPES: Record<string, string> = {
  html: "text/html; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  mjs: "text/javascript; charset=utf-8",
  css: "text/css; charset=utf-8",
  json: "application/json; charset=utf-8",
  webmanifest: "application/manifest+json",
  txt: "text/plain; charset=utf-8",
  svg: "image/svg+xml",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  avif: "image/avif",
  gif: "image/gif",
  ico: "image/x-icon",
  woff2: "font/woff2",
  woff: "font/woff",
  ttf: "font/ttf",
  otf: "font/otf",
  mp4: "video/mp4",
  webm: "video/webm",
  mp3: "audio/mpeg",
  wasm: "application/wasm",
};
export const typeOf = (path: string) => TYPES[path.slice(path.lastIndexOf(".") + 1).toLowerCase()] ?? "application/octet-stream";

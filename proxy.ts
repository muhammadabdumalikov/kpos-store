import { NextResponse, type NextRequest } from "next/server";
import { ownUi } from "./lib/own-ui";
import { PREVIEW_HEADER, PREVIEW_PARAM, previewThemeKey } from "./lib/theme-preview";

/**
 * A shop with a UI of its own (lib/own-ui) is answered from it; every other
 * request goes on to our pages.
 *
 * Theme preview (lib/theme-preview): a root layout cannot read the query
 * string, so `?preview_theme=<key>` is handed to it, and to the page, as a
 * request header. The header is always rewritten here — a visitor cannot send
 * their own.
 */
export async function proxy(request: NextRequest) {
  const own = await ownUi(request);
  if (own) return own;

  const headers = new Headers(request.headers);
  const key = previewThemeKey(request.nextUrl.searchParams.get(PREVIEW_PARAM));
  if (key) headers.set(PREVIEW_HEADER, key);
  else headers.delete(PREVIEW_HEADER);
  return NextResponse.next({ request: { headers } });
}

// Everything but Next's own files. Pictures and icons too: a shop's own UI
// brings its own.
export const config = { matcher: "/((?!_next/).*)" };

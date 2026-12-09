// What scrolls the page: the window, except in Telegram's in-app browser on
// iOS, where it is <body>.
//
// That browser (the one a link in a chat opens, not the mini app) puts its web
// view below its own top bar and lets the page draw outside the view. Once the
// bar shrinks to a pill on scroll, the page shows above our sticky header, and
// the bottom bars jump as the view grows. No strip painted from the page can
// cover that area (tried: a fixed one, one inside the header, a shadow), and a
// page that scrolls inside the view is clipped to it. So there the document
// stays still and <body> scrolls (globals.css, `[data-tg-browser]`): nothing
// is drawn above the header, and Telegram's bars never collapse.
//
// Code that reads or moves the page's scroll goes through the helpers below,
// so it works on both. Telegram's source for the behaviour:
// submodules/BrowserUI/Sources/BrowserWebContent.swift (updateLayout).

/** On <html> when <body> is the page's scroller. Set by BODY_SCROLL_SCRIPT. */
export const BODY_SCROLL_ATTR = "data-tg-browser";

/**
 * Runs in <head> before the first paint, so the page never switches scroller
 * in front of the shopper. Telegram's iOS browser is told apart by the proxy
 * object it injects into every page: its user agent is Safari's. The mini app
 * has the same object and is left alone: it is known by its launch parameters,
 * in the address or (after a reload) where Telegram's SDK keeps them.
 */
export const BODY_SCROLL_SCRIPT = `(function(){try{var w=window;if(!w.TelegramWebviewProxy||!(w.webkit&&w.webkit.messageHandlers&&w.webkit.messageHandlers.performAction))return;var s="";try{s=sessionStorage.getItem("__telegram__initParams")||""}catch(e){}if(/tgWebApp/.test(location.hash)||/tgWebApp/.test(s))return;document.documentElement.setAttribute("${BODY_SCROLL_ATTR}","")}catch(e){}})();`;

/** <body> when it is the page's scroller, null when the window scrolls. */
export function bodyScroller(): HTMLElement | null {
  if (typeof document === "undefined") return null;
  return document.documentElement.hasAttribute(BODY_SCROLL_ATTR) ? document.body : null;
}

/** How far the page is scrolled down. */
export function pageScrollY(): number {
  const body = bodyScroller();
  return body ? body.scrollTop : window.scrollY;
}

/** Scroll the page to `top`, at once. */
export function scrollPageTo(top: number): void {
  const body = bodyScroller();
  if (body) body.scrollTop = top;
  else window.scrollTo(0, top);
}

/** Listen to the page's scroll; returns the function that stops listening. */
export function onPageScroll(listener: () => void): () => void {
  const target: HTMLElement | Window = bodyScroller() ?? window;
  target.addEventListener("scroll", listener, { passive: true });
  return () => target.removeEventListener("scroll", listener);
}

// ── Back and Forward when <body> scrolls ───────────────────────────────────
// A browser puts the window back where it was on Back; it does not do that
// for an element. So each address remembers how far <body> was scrolled, and
// a history step puts it back once that page is in the document again.

const tops = new Map<string, number>();
let pending: { url: string; top: number; frames: number; held: number } | null = null;
let committedPath: string | null = null;
let attempt: (() => boolean) | null = null;

/** How long a restore waits for the page to be drawn and tall enough. */
const RESTORE_FRAMES = 45;
/** Frames the position is held after it lands, against late layout shifts. */
const HOLD_FRAMES = 3;

function here(): string {
  return location.pathname + location.search;
}

/**
 * Start remembering <body>'s scroll per address and restoring it on history
 * steps. Does nothing where the window scrolls. Returns the cleanup.
 */
export function rememberBodyScroll(): () => void {
  const body = bodyScroller();
  if (!body) return () => {};
  let frame = 0;

  const onScroll = () => {
    // While a restore is pending the scroll is not the shopper's own: the old
    // page is still shrinking away, or the position is being put back.
    if (!pending) tops.set(here(), body.scrollTop);
  };

  // True once the restore is over (landed and held, or given up).
  attempt = () => {
    const p = pending;
    if (!p) return true;
    if (here() !== p.url || ++p.frames > RESTORE_FRAMES) {
      pending = null;
      return true;
    }
    // Next handles popstate before it draws the page: not on the old one.
    if (committedPath !== location.pathname) return false;
    if (body.scrollHeight - body.clientHeight < p.top - 1) return false;
    if (Math.abs(body.scrollTop - p.top) > 1) body.scrollTop = p.top;
    if (++p.held < HOLD_FRAMES) return false;
    pending = null;
    return true;
  };

  const step = () => {
    frame = 0;
    if (attempt && !attempt()) frame = requestAnimationFrame(step);
  };

  const onPop = () => {
    pending = { url: here(), top: tops.get(here()) ?? 0, frames: 0, held: 0 };
    if (!frame) frame = requestAnimationFrame(step);
  };

  // The shopper's finger wins over a restore still in progress.
  const onTouch = () => {
    pending = null;
  };

  body.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("popstate", onPop);
  window.addEventListener("pointerdown", onTouch, { capture: true, passive: true });
  return () => {
    body.removeEventListener("scroll", onScroll);
    window.removeEventListener("popstate", onPop);
    window.removeEventListener("pointerdown", onTouch, { capture: true });
    if (frame) cancelAnimationFrame(frame);
    pending = null;
    attempt = null;
  };
}

/**
 * The page for `pathname` is in the document (call from a layout effect). A
 * pending restore lands here, before the paint, so the page is never seen at
 * the wrong position first.
 */
export function bodyPageCommitted(pathname: string): void {
  committedPath = pathname;
  attempt?.();
}

import { sectionOf } from "./theme-sections";

// Shabnam's colour schemes besides its own olive and white (app/soha/shabnam-ranglar.css).
// The owner saves one in the dashboard, section "colours", field "scheme".

export const SHABNAM_SCHEMES = ["kok", "krem", "laym"] as const;

/** The saved scheme, for `data-scheme` on <html>; null (olive) when none is saved or the key is unknown. */
export function shabnamScheme(sections: Record<string, object> | null | undefined): string | null {
  const key = sectionOf<{ scheme?: unknown }>({ sections }, "colours")?.scheme;
  return SHABNAM_SCHEMES.find((s) => s === key) ?? null;
}
